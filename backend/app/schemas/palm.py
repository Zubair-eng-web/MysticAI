from datetime import datetime

from pydantic import BaseModel, ConfigDict


class PalmElement(BaseModel):
    key: str
    title: str
    keywords: list[str]
    summary: str


class PalmTrait(BaseModel):
    title: str
    text: str


class PalmFeatures(BaseModel):
    palm_ratio: float
    finger_ratio: float
    hand_size: float


class PalmQuality(BaseModel):
    brightness: float
    sharpness: float


class PalmLine(BaseModel):
    key: str
    title: str
    status: str  # clear | faint | uncertain
    text: str
    extent: float
    ink: float


class PalmResult(BaseModel):
    element: PalmElement
    traits: list[PalmTrait]
    reflection_questions: list[str]
    features: PalmFeatures
    quality: PalmQuality
    lines: list[PalmLine] = []
    image_stored: bool
    disclaimer: str


class PalmOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    hand_side: str
    result: PalmResult
    created_at: datetime