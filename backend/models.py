from sqlalchemy import Column, Integer, String, DateTime, Text
from sqlalchemy.dialects.mysql import JSON as MySQLJSON
from sqlalchemy.dialects.postgresql import JSONB as PostgresJSONB
from sqlalchemy.types import JSON as GenericJSON
from sqlalchemy.sql import func

from database import Base


def _json_column():
    try:
        # Prefer Postgres JSONB if available via DATABASE_URL, else MySQL JSON, else generic JSON
        return PostgresJSONB
    except Exception:
        try:
            return MySQLJSON
        except Exception:
            return GenericJSON


JSONType = _json_column()


class Quiz(Base):
    __tablename__ = "quizzes"

    id = Column(Integer, primary_key=True, index=True)
    url = Column(String(1024), nullable=False, index=True)
    title = Column(String(512), nullable=False)
    summary = Column(Text, nullable=False)
    quiz_json = Column(JSONType, nullable=False)
    raw_html = Column(Text, nullable=True)  # Store scraped raw HTML for reference
    date_generated = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

