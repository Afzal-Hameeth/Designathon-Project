"""Asks Gemini to answer a question from the retrieved company context and verifies its citations.

A citation is kept only when it names a node from the context and its quote matches one of that node's
properties (nearly verbatim for passages of three or more words, exactly for shorter values). An answer left
without any verified citation is marked ungrounded, and any verdict other than `unclear` is withdrawn.
"""

from dataclasses import dataclass, field

from prompts.assistant import SYSTEM_INSTRUCTION, build_assistant_prompt
from schemas.assistant import AssistantAnswer
from services.assistant.policy_search import PolicyContext
from services.text_match import normalise, quote_in
from utils.llm import GeminiLLM

MIN_QUOTE_WORDS = 3


@dataclass
class VerifiedAnswer:
    answer: str
    verdict: str
    grounded: bool
    citations: list[dict]
    follow_up: str | None
    validation_notes: list[str] = field(default_factory=list)


def _quote_matches(quote: str, snapshot: dict) -> bool:
    values = [str(value) for value in snapshot.values() if isinstance(value, (str, int, float))]
    if len(quote.split()) >= MIN_QUOTE_WORDS:
        return any(quote_in(quote, value) for value in values)
    return any(normalise(quote) == normalise(value) for value in values)


def verify(answer: AssistantAnswer, context: PolicyContext) -> VerifiedAnswer:
    notes: list[str] = []
    citations: list[dict] = []
    for citation in answer.citations:
        node = context.get(citation.node_id.strip())
        if node is None:
            notes.append(f"Dropped a citation of {citation.node_id}: not in the retrieved context")
        elif not _quote_matches(citation.quote, node.snapshot):
            notes.append(f"Dropped a citation of {node.id}: the quote does not match the node")
        elif not any(existing["node_id"] == node.id and existing["quote"] == citation.quote for existing in citations):
            citations.append({"node_id": node.id, "node_label": node.label, "title": node.title, "quote": citation.quote})

    grounded = bool(citations)
    verdict = answer.verdict
    if not grounded and verdict != "unclear":
        notes.append(f"Verdict {verdict} withdrawn: no citation could be verified against the approved policies")
        verdict = "unclear"
    return VerifiedAnswer(answer.answer, verdict, grounded, citations, answer.follow_up, notes)


class PolicyAnswerer:
    def __init__(self, llm: GeminiLLM):
        self.llm = llm

    async def answer(self, question: str, context: PolicyContext, rendered: str) -> VerifiedAnswer:
        answer = await self.llm.generate_json(build_assistant_prompt(question, rendered), AssistantAnswer, SYSTEM_INSTRUCTION)
        return verify(answer, context)
