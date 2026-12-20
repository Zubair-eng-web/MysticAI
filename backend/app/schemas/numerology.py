from datetime import date

from pydantic import BaseModel, field_validator

from app.services.numerology import split_name


class NumerologyRequest(BaseModel):
    full_name: str
    birth_date: date
    target_year: int | None = None

    @field_validator("full_name")
    @classmethod
    def name_ok(cls, v: str) -> str:
        v = " ".join(v.split())
        if len(v) < 2 or len(v) > 100:
            raise ValueError("Name must be 2 to 100 characters")
        split_name(v)
        return v

    @field_validator("birth_date")
    @classmethod
    def birth_ok(cls, v: date) -> date:
        if v < date(1900, 1, 1) or v > date.today():
            raise ValueError("Birth date must be between 1900 and today")
        return v

    @field_validator("target_year")
    @classmethod
    def year_ok(cls, v: int | None) -> int | None:
        if v is not None and not 1900 <= v <= 2200:
            raise ValueError("Year must be between 1900 and 2200")
        return v


class NumberInsight(BaseModel):
    number: int
    is_master: bool
    title: str
    keywords: list[str]
    summary: str


class NumerologyResponse(BaseModel):
    life_path: NumberInsight
    destiny: NumberInsight
    soul_urge: NumberInsight
    personality: NumberInsight
    birthday: NumberInsight
    personal_year: NumberInsight
    target_year: int
    disclaimer: str