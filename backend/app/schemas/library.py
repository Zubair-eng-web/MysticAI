from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SourceRequest(BaseModel):
    source_id: str = Field(min_length=1, max_length=36)


class ReportSection(BaseModel):
    heading: str
    paragraphs: list[str] = []
    bullets: list[str] = []


class ReportContent(BaseModel):
    subtitle: str = ""
    sections: list[ReportSection] = []
    disclaimer: str = ""


class ReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    kind: str
    title: str
    content: ReportContent
    created_at: datetime


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    kind: str
    title: str
    body: str
    is_read: bool
    created_at: datetime


class UnreadCount(BaseModel):
    count: int


class HistoryItem(BaseModel):
    kind: str
    id: str
    title: str
    subtitle: str
    created_at: datetime