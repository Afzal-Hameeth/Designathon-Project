"""Schemas for the policy Q&A assistant: the LLM's structured answer and the API request and response."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Verdict = Literal["allowed", "not_allowed", "conditional", "unclear"]


class AnswerCitation(BaseModel):
    node_id: str = Field(description="id of the context node the quote is taken from, exactly as shown")
    quote: str = Field(description="Verbatim quote of at most about 40 words copied from one property of that node")


class AssistantAnswer(BaseModel):
    answer: str = Field(description="Plain-language answer of 2-5 sentences, based only on the company context")
    verdict: Verdict
    citations: list[AnswerCitation] = Field(description="The context passages the answer relies on")
    follow_up: str | None = Field(description="Who to contact or what to do next, naming the owner when one is shown")


class AskIn(BaseModel):
    question: str = Field(min_length=3, max_length=2000)
    asked_by: str | None = Field(None, description="Name of the employee asking")


class CitationOut(BaseModel):
    node_id: str
    node_label: str
    title: str | None
    quote: str


class SourceOut(BaseModel):
    label: str
    id: str
    title: str | None
    score: float | None
    method: str


class AskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    question: str
    answer: str
    verdict: Verdict
    grounded: bool
    citations: list[CitationOut]
    sources: list[SourceOut]
    follow_up: str | None
    validation_notes: list[str]
    asked_by: str | None
    created_at: datetime
