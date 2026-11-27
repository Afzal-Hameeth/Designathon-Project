"""Structured-output schemas exchanged with the LLM when drafting an action plan."""

from typing import Literal

from pydantic import BaseModel, Field

ActionType = Literal["policy_update", "control_design", "control_testing", "system_change", "process_change", "training", "reporting"]
Priority = Literal["critical", "high", "medium", "low"]


class ActionItemDraft(BaseModel):
    title: str = Field(description="Imperative title, at most 12 words")
    description: str = Field(description="What exactly must change and where, 2-4 sentences, keeping the regulatory numbers")
    action_type: ActionType
    priority: Priority
    owner_id: str | None = Field(description="Owner id from the owner directory who is accountable for this action")
    obligation_codes: list[str] = Field(description="Codes of the open gaps this action closes")
    section_ids: list[str] = Field(description="PolicySection ids to amend or that this action relies on")
    control_ids: list[str] = Field(description="Control ids to add, redesign or test")
    system_ids: list[str] = Field(description="System ids that must change")
    acceptance_criteria: list[str] = Field(description="Verifiable conditions that show the action is complete")
    compliance_deadline: str | None = Field(
        description="YYYY-MM-DD only when the circular explicitly states a date or period by which entities must comply "
        "with these obligations; otherwise null"
    )


class ActionPlanDraft(BaseModel):
    summary: str = Field(description="3-5 sentence overview of the open gaps and how the plan closes them")
    items: list[ActionItemDraft]
