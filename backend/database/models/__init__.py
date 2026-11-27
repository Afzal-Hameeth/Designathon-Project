"""Tortoise ORM models. Each domain has its own module; Tortoise discovers them through __models__."""

from database.models.action_plan import ActionItem, ActionPlan, ActionStatus
from database.models.circular import (
    IN_PROGRESS_STATUSES,
    Circular,
    CircularClause,
    CircularStatus,
    ProcessingEvent,
)
from database.models.gap import Coverage, GapAssessment, ObligationMatch
from database.models.obligation import Obligation, ReviewStatus

__models__ = [
    Circular, CircularClause, ProcessingEvent, Obligation, ObligationMatch, GapAssessment, ActionPlan, ActionItem,
]

__all__ = [
    "IN_PROGRESS_STATUSES",
    "ActionItem",
    "ActionPlan",
    "ActionStatus",
    "Circular",
    "CircularClause",
    "CircularStatus",
    "Coverage",
    "GapAssessment",
    "ObligationMatch",
    "ProcessingEvent",
    "Obligation",
    "ReviewStatus",
]
