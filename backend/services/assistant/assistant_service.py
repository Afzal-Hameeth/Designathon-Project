"""Answers employee questions from approved policy and keeps a record of every exchange.

Each exchange stores the rendered context and its hash next to the answer, so what an employee was told can be
checked later against exactly the policy text it was based on.
"""

from prompts.assistant import PROMPT_VERSION
from repositories import assistant_repository
from schemas.assistant import AskOut
from services.assistant.answerer import PolicyAnswerer
from services.assistant.policy_search import PolicySearch
from services.gap_analysis.context import context_hash, render_evidence
from utils.embedding_model import EmbeddingModel
from utils.llm import GeminiLLM


class AssistantService:
    def __init__(self, llm: GeminiLLM, embedder: EmbeddingModel):
        self.llm = llm
        self.search = PolicySearch(embedder)
        self.answerer = PolicyAnswerer(llm)

    async def ask(self, question: str, asked_by: str | None = None) -> AskOut:
        question = question.strip()
        context = await self.search.search(question)
        rendered = render_evidence(context.nodes)
        answer = await self.answerer.answer(question, context, rendered)
        exchange = await assistant_repository.add(
            question=question,
            answer=answer.answer,
            verdict=answer.verdict,
            grounded=answer.grounded,
            citations=answer.citations,
            sources=[
                {"label": node.label, "id": node.id, "title": node.title, "score": node.score, "method": node.method}
                for node in context.nodes
            ],
            follow_up=answer.follow_up,
            validation_notes=answer.validation_notes,
            context_snapshot=rendered,
            context_hash=context_hash(rendered),
            model=self.llm.model,
            prompt_version=PROMPT_VERSION,
            asked_by=asked_by,
        )
        return AskOut.model_validate(exchange)

    async def history(self, limit: int, asked_by: str | None = None) -> list[AskOut]:
        return [AskOut.model_validate(exchange) for exchange in await assistant_repository.list_recent(limit, asked_by)]
