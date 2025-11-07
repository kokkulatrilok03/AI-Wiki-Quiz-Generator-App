import os
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
import re
import google.generativeai as genai
from pydantic import BaseModel, Field

# We will call Gemini SDK directly to avoid LangChain model type issues


_ENV_PATH = Path(__file__).with_name('.env')
load_dotenv(dotenv_path=_ENV_PATH, override=True, encoding='utf-8-sig')

if not os.getenv('GEMINI_API_KEY') and _ENV_PATH.exists():
    for enc in ['utf-8-sig', 'utf-16', 'utf-16-le', 'utf-16-be', 'cp1252']:
        try:
            content = _ENV_PATH.read_text(encoding=enc)
        except Exception:
            continue
        match = re.search(r"^\s*GEMINI_API_KEY\s*=\s*\"?(.*?)\"?\s*$", content, re.MULTILINE)
        if match and match.group(1).strip():
            os.environ['GEMINI_API_KEY'] = match.group(1).strip()
            break


class QuizQuestion(BaseModel):
    question: str
    options: List[str] = Field(min_length=4, max_length=4)
    answer: str
    explanation: str
    difficulty: str
    section: Optional[str] = None  # Optional section name for grouping


class KeyEntities(BaseModel):
    people: List[str] = Field(default_factory=list)
    organizations: List[str] = Field(default_factory=list)
    locations: List[str] = Field(default_factory=list)


class QuizSchema(BaseModel):
    title: str
    summary: str
    key_entities: Optional[KeyEntities] = Field(default_factory=lambda: KeyEntities())
    related_topics: List[str] = Field(default_factory=list)
    questions: List[QuizQuestion] = Field(min_length=5, max_length=10)
    sections: Optional[List[str]] = Field(default=None)  # List of section names


def list_available_models(api_key: str) -> List[str]:
    genai.configure(api_key=api_key)
    models = [
        m.name for m in genai.list_models()
        if getattr(m, "supported_generation_methods", None)
        and "generateContent" in m.supported_generation_methods
    ]
    # normalize (strip 'models/' prefix)
    return [m.split("/", 1)[-1] for m in models]


def select_best_fast_model(api_key: str) -> str:
    available = list_available_models(api_key)
    preferred_order = [
        # Prefer current fast families if present
        "gemini-2.5-flash",
        "gemini-2.0-flash",
        "gemini-1.5-flash",
        # fallbacks
        "gemini-flash-latest",
        "gemini-pro-latest",
    ]
    for name in preferred_order:
        if any(m.startswith(name) for m in available):
            return next(m for m in available if m.startswith(name))
    # last resort pick the first generative model
    if available:
        return available[0]
    raise RuntimeError("No Gemini models available for content generation")


def get_model_name() -> str:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not set")
    return select_best_fast_model(api_key)


def generate_quiz(article_title: str, article_text: str) -> QuizSchema:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not set")

    genai.configure(api_key=api_key)
    model_name = get_model_name()
    model = genai.GenerativeModel(model_name)

    system_instructions = (
        "You are a precise quiz generator. Generate 5–10 MCQs with exactly 4 options each. "
        "Each item must include question, options, answer, a short explanation (1-2 lines), "
        "and a difficulty (easy, medium, hard). Also propose 3-8 related_topics. "
        "Group questions by sections based on the article structure (e.g., 'Introduction', 'History', 'Features', etc.). "
        "Each question should have a 'section' field indicating which section it belongs to. "
        "Include a 'sections' array listing all unique section names. "
        "Extract key entities from the article: people (names of individuals), organizations (institutions, companies, groups), "
        "and locations (places, cities, countries). Return strictly valid JSON for the schema."
    )

    prompt = (
        f"Title: {article_title}\n\nArticle:\n{article_text[:12000]}\n\n"
        "Output only JSON strictly matching this schema keys: title, summary, key_entities (with people, organizations, locations arrays), "
        "related_topics, sections, questions (array with question, options, answer, explanation, difficulty, section)."
    )

    try:
        resp = model.generate_content([system_instructions, prompt])
        content = resp.text or ""
        result = QuizSchema.model_validate_json(content)
        # ensure answer is one of the options
        for q in result.questions:
            if q.answer not in q.options and q.options:
                q.options = q.options[:3] + [q.answer]
        return result
    except Exception as exc:
        # As a fallback, try to coerce code blocks if any
        try:
            import re as _re
            m = _re.search(r"```(?:json)?\n([\s\S]*?)\n```", content)
            if m:
                return QuizSchema.model_validate_json(m.group(1))
        except Exception:
            pass
        raise RuntimeError(f"LLM generation failed: {exc}")

