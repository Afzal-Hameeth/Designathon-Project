"""Request and response models for the audit trail endpoints."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class AuditEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    actor: str
    action: str
    target: str
    detail: str | None
    circular_id: int | None
    created_at: datetime


class AuditEventIn(BaseModel):
    actor: str = Field(min_length=1)
    action: str = Field(min_length=1)
    target: str = Field(min_length=1)
    detail: str | None = None
    circular_id: int | None = None
