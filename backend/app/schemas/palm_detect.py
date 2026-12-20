from typing import Literal

from pydantic import BaseModel

from app.schemas.palm import PalmFeatures, PalmResult


class Point(BaseModel):
    x: float
    y: float


class Box(BaseModel):
    x: float
    y: float
    w: float
    h: float


class Orientation(BaseModel):
    direction: str
    angle_deg: float


class HandInfo(BaseModel):
    box: Box
    palm_box: Box
    palm_polygon: list[Point]
    landmarks: list[Point]
    orientation: Orientation
    confidence: float | None = None


class ImageSize(BaseModel):
    width: int
    height: int


class DetectQuality(BaseModel):
    brightness: float
    sharpness: float
    issues: list[str] = []


class LineDetection(BaseModel):
    key: str
    title: str
    status: Literal["clear", "faint", "unclear", "unavailable"]
    confidence: float | None = None
    polyline: list[Point] = []
    color: str
    note: str = ""


class LegendItem(BaseModel):
    key: str
    label: str
    color: str


class PalmDetectOut(BaseModel):
    mode: str
    hand_detected: bool
    hands_found: int
    analysis_ready: bool
    guidance: str = ""
    image: ImageSize
    hand: HandInfo | None = None
    quality: DetectQuality
    features: PalmFeatures | None = None
    lines: list[LineDetection] = []
    observations: list[str] = []
    interpretation: PalmResult | None = None
    annotated_image: str | None = None
    saved_reading_id: str | None = None
    legend: list[LegendItem] = []
    disclaimer: str