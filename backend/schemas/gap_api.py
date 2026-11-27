"""Response models for the gap-analysis endpoints and the per-document JSON export."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from schemas.circular_api import ObligationOut


class _ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class MatchOut(_ORMModel):
    node_label: str
    node_id: str
    title: str | None
    score: float | None
    method: str
    rank: int
    via: str | None
    snapshot: dict
    relationships: list[dict]


class GapAssessmentOut(_ORMModel):
    coverage: str
    rationale: str
    evidence: list[dict]
    missing_requirements: list[str]
    section_ids: list[str]
    control_ids: list[str]
    system_ids: list[str]
    owner_ids: list[str]
    recommended_actions: list[str]
    confidence: str
    validation_notes: list[str]
    context_hash: str
    model: str
    prompt_version: str
    review_status: str
    assessed_at: datetime


class ObligationGapOut(ObligationOut):
    gap_assessment: GapAssessmentOut | None
    matches: list[MatchOut]


class GapSummaryOut(BaseModel):
    obligations: int
    applicable: int
    assessed: int
    covered: int
    partially_covered: int
    not_covered: int
