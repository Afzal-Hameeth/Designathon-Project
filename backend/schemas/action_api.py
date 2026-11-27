"""Request and response models for the cross-circular action items endpoints."""

from datetime import date

from pydantic import BaseModel, Field

from database.models import ActionStatus
from schemas.action_plan_api import ActionItemOut
from schemas.finding_api import CircularBriefOut


class ActionOut(ActionItemOut):
    circular: CircularBriefOut


class ActionUpdateIn(BaseModel):
    status: ActionStatus | None = None
    owner_id: str | None = Field(None, description="Id of a responsible owner (see GET /api/owners)")
    due_date: date | None = None
    title: str | None = None
    description: str | None = None
    comment: str | None = Field(None, description="Optional note recorded in the audit trail")
