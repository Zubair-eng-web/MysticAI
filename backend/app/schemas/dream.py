from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class DreamRequest(BaseModel):
    title: str
    description: str
    dream_date: date
    emotions: str | None = None
    category: Literal["", "recurring", "lucid", "nightmare", "other"] = ""
    language: Literal["en", "ur", "roman-ur", "sd"] = "en"

    @field_validator("title")
    @classmethod
    def title_ok(cls, v: str) -> str:
        v = " ".join(v.split())
        if not 2 <= len(v) <= 120:
            raise ValueError("Title must be 2 to 120 characters")
        return v

    @field_validator("description")
    @classmethod
    def description_ok(cls, v: str) -> str:
        v = v.strip()
        if not 20 <= len(v) <= 5000:
            raise ValueError("Description must be 20 to 5000 characters")
        return v

    @field_validator("emotions")
    @classmethod
    def emotions_ok(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = " ".join(v.split())
        if len(v) > 200:
            raise ValueError("Emotions must be at most 200 characters")
        return v or None

    @field_validator("dream_date")
    @classmethod
    def date_ok(cls, v: date) -> date:
        if v < date(1900, 1, 1) or v > date.today():
            raise ValueError("Dream date must be between 1900 and today")
        return v


class DreamSymbol(BaseModel):
    symbol: str
    meaning: str


class DreamFlow(BaseModel):
    beginning: str = ""
    middle: str = ""
    ending: str = ""


class ThemeDetail(BaseModel):
    theme: str
    why: str = ""


class EmotionLink(BaseModel):
    emotion: str
    event: str = ""


class DreamInterpretation(BaseModel):
    # Original fields (old saved dreams only have these).
    summary: str
    themes: list[str] = []
    symbols: list[DreamSymbol] = []
    emotions_reflection: str = ""
    reflection_questions: list[str] = []
    safety_note: str = ""
    disclaimer: str = ""
    # Added in Phase 10C-1. All optional so old data still loads.
    detailed_interpretation: str = ""
    dream_flow: DreamFlow = Field(default_factory=DreamFlow)
    significant_moments: list[str] = []
    theme_details: list[ThemeDetail] = []
    symbol_relationships: str = ""
    emotion_links: list[EmotionLink] = []
    ending_analysis: str = ""
    interpretation_note: str = ""
    # Added in Phase 13D (optional, old saved dreams do not have them).
    contrasts: list[str] = []
    unresolved_details: list[str] = []


class DreamOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    dream_date: date
    category: str
    language: str
    interpretation: DreamInterpretation
    created_at: datetime