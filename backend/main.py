import os
from pathlib import Path
from typing import Any, Dict, List

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from dotenv import load_dotenv, dotenv_values
import re

from database import Base, engine, get_db
from models import Quiz
from scraper import fetch_and_clean_article, fetch_article_title, ScrapeError
from llm_quiz_generator import generate_quiz, list_available_models, select_best_fast_model


# Ensure .env is loaded for this process from the backend directory
_ENV_PATH = Path(__file__).with_name('.env')

def _inject_env_from_file(path: Path) -> None:
    if not path.exists():
        return
    # Try several encodings (Windows Notepad often saves UTF-16 LE)
    encodings = ['utf-8-sig', 'utf-16', 'utf-16-le', 'utf-16-be', 'cp1252']
    for enc in encodings:
        try:
            text = path.read_text(encoding=enc)
        except Exception:
            continue
        match = re.search(r"^\s*GEMINI_API_KEY\s*=\s*\"?(.*?)\"?\s*$", text, re.MULTILINE)
        if match and match.group(1).strip():
            os.environ['GEMINI_API_KEY'] = match.group(1).strip()
            break

# First try standard dotenv load (UTF-8 BOM)
load_dotenv(dotenv_path=_ENV_PATH, override=True, encoding='utf-8-sig')
# If still missing, attempt manual injection from common encodings
if not os.getenv('GEMINI_API_KEY'):
    _inject_env_from_file(_ENV_PATH)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AI Wiki Quiz Generator")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class GenerateQuizRequest(BaseModel):
    url: str


class ValidateUrlRequest(BaseModel):
    url: str


@app.get("/env")
def env_info() -> Dict[str, Any]:
    exists = _ENV_PATH.exists()
    api_key = os.getenv("GEMINI_API_KEY", "")
    masked = None
    if api_key:
        masked = f"{api_key[:6]}...{api_key[-4:]}"
    file_vars = {}
    try:
        file_vars = dotenv_values(dotenv_path=_ENV_PATH, encoding='utf-8-sig')
    except Exception:
        file_vars = {"error": "failed to parse .env"}
    size_bytes = _ENV_PATH.stat().st_size if _ENV_PATH.exists() else 0
    # Provide a short decoded preview with multiple encodings for debugging
    previews = {}
    for enc in ['utf-8-sig', 'utf-16', 'utf-16-le', 'utf-16-be', 'cp1252']:
        try:
            previews[enc] = _ENV_PATH.read_text(encoding=enc)[:80]
        except Exception:
            previews[enc] = None
    return {
        "env_path": str(_ENV_PATH),
        "env_exists": exists,
        "has_key": bool(api_key),
        "key_masked": masked,
        "file_keys": list(file_vars.keys()) if isinstance(file_vars, dict) else file_vars,
        "raw_key_value_len": len(file_vars.get("GEMINI_API_KEY", "")) if isinstance(file_vars, dict) else None,
        "file_size_bytes": size_bytes,
        "decode_previews": previews,
    }

@app.get("/models")
def models() -> Dict[str, Any]:
    # Re-load .env in case the process started before file existed
    try:
        load_dotenv(dotenv_path=_ENV_PATH, override=True, encoding='utf-8-sig')
        if not os.getenv('GEMINI_API_KEY'):
            _inject_env_from_file(_ENV_PATH)
    except Exception:
        pass

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY not configured")

    try:
        available = list_available_models(api_key)
        selected = select_best_fast_model(api_key)
        return {"available": available, "selected": selected}
    except Exception as exc:
        # Surface the error to help diagnose (e.g., invalid key)
        raise HTTPException(status_code=500, detail=f"Model listing failed: {exc}")


@app.post("/validate_url")
def validate_url_endpoint(payload: ValidateUrlRequest, db: Session = Depends(get_db)):
    """Validate URL and return article title preview. Also checks for existing quiz."""
    try:
        title = fetch_article_title(payload.url)
    except ScrapeError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    
    # Check if quiz already exists for this URL (caching)
    existing_quiz = db.query(Quiz).filter(Quiz.url == payload.url).first()
    exists = existing_quiz is not None
    
    return {
        "valid": True,
        "title": title,
        "url": payload.url,
        "exists": exists,
        "existing_id": existing_quiz.id if exists else None
    }


@app.post("/generate_quiz")
def generate_quiz_endpoint(payload: GenerateQuizRequest, db: Session = Depends(get_db)):
    # Check cache first - if quiz exists for this URL, return it
    existing_quiz = db.query(Quiz).filter(Quiz.url == payload.url).first()
    if existing_quiz:
        return {
            "id": existing_quiz.id,
            "url": existing_quiz.url,
            **existing_quiz.quiz_json
        }
    
    try:
        title, text, raw_html = fetch_and_clean_article(payload.url)
    except ScrapeError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    try:
        quiz = generate_quiz(title, text)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"LLM error: {exc}")

    quiz_record = Quiz(
        url=payload.url,
        title=quiz.title,
        summary=quiz.summary,
        quiz_json=quiz.model_dump(),
        raw_html=raw_html,  # Store raw HTML for reference
    )
    db.add(quiz_record)
    db.commit()
    db.refresh(quiz_record)

    return {
        "id": quiz_record.id,
        "url": quiz_record.url,
        **quiz_record.quiz_json
    }


@app.get("/history")
def history(db: Session = Depends(get_db)):
    items: List[Quiz] = db.query(Quiz).order_by(Quiz.id.asc()).all()
    return [
        {
            "id": q.id,
            "url": q.url,
            "title": q.title,
            "date_generated": q.date_generated,
        }
        for q in items
    ]


@app.get("/quiz/{quiz_id}")
def get_quiz(quiz_id: int, db: Session = Depends(get_db)):
    q: Quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return q.quiz_json

