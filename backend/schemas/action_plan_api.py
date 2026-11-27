"""Response models for the action-plan endpoints and the per-document JSON export."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class _ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ActionItemOut(_ORMModel):
    code: str
    position: int
    title: str
    description: str
    action_type: str
    priority: str
    owner_id: str | None
    owner: dict | None
    obligation_codes: list[str]
    section_ids: list[str]
    control_ids: list[str]
    system_ids: list[str]
    acceptance_criteria: list[str]
    policy_updates: list[dict] | None
    compliance_deadline: date | None
    due_date: date
    due_date_basis: str
    source: str
    validation_notes: list[str]
    status: str
    review_status: str


class ActionPlanOut(_ORMModel):
    summary: str
    open_gap_codes: list[str]
    model: str
    prompt_version: str
    validation_notes: list[str]
    review_status: str
    generated_at: datetime
    items: list[ActionItemOut]
