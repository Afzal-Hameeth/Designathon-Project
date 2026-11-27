"""Runs the circular ingestion, gap-analysis and action-planning stages, recording status and progress events."""

import asyncio
import logging
from collections.abc import Awaitable, Callable
from pathlib import Path

from config import settings
from database.models import Circular, CircularStatus
from repositories import audit_repository, circular_repository, event_repository, obligation_repository
from schemas.circular_api import EventOut
from services.action_plans.plan_service import ActionPlanService
from services.circulars.applicability import ApplicabilityMatcher
from services.circulars.chunker import Batch, build_batches, build_chunks, chunk_index_by_ref
from services.circulars.consolidator import ObligationConsolidator
from services.circulars.exporter import export_circular
from services.circulars.extractor import ObligationExtractor
from services.circulars.layout import read_layout
from services.circulars.structurer import DocumentStructurer
from services.circulars.summariser import ChangeSummariser
from services.gap_analysis.gap_service import GapAnalyser
from utils.embedding_model import EmbeddingModel
from utils.llm import GeminiLLM

logger = logging.getLogger(__name__)

EventPublisher = Callable[[int, dict], None]
TERMINAL_STAGES = {CircularStatus.PLANNED.value, CircularStatus.FAILED.value}

EXTRACTION_PROGRESS_START = 0.22
EXTRACTION_PROGRESS_END = 0.5
ANALYSIS_PROGRESS_START = 0.62
PLANNING_PROGRESS = 0.92


class CircularPipeline:
    def __init__(self, llm: GeminiLLM, embedder: EmbeddingModel, publish: EventPublisher | None = None):
        self.publish = publish
        self.structurer = DocumentStructurer(llm)
        self.extractor = ObligationExtractor(llm, settings.extraction_concurrency)
        self.consolidator = ObligationConsolidator(embedder, settings.duplicate_similarity)
        self.applicability = ApplicabilityMatcher(llm, embedder, settings.applicability_vector_threshold)
        self.gap_analyser = GapAnalyser(llm, embedder)
        self.summariser = ChangeSummariser(llm)
        self.action_plans = ActionPlanService(llm)

    async def _emit(self, circular: Circular, stage: CircularStatus, message: str, progress: float | None) -> None:
        event = await event_repository.add(circular.id, stage.value, message, progress)
        logger.info("Circular %s [%s] %s", circular.id, stage.value, message)
        if self.publish:
            self.publish(circular.id, {"circular_id": circular.id, **EventOut.model_validate(event).model_dump(mode="json")})

    async def _audit(self, circular: Circular, action: str, detail: str) -> None:
        target = " · ".join(part for part in (circular.issuer, circular.circular_no or circular.file_name) if part)
        await audit_repository.add(audit_repository.SYSTEM_ACTOR, action, target, detail, circular.id)

    async def _enter(self, circular: Circular, stage: CircularStatus, message: str, progress: float) -> None:
        await circular_repository.set_status(circular, stage)
        await self._emit(circular, stage, message, progress)

    async def _export(self, circular: Circular) -> None:
        try:
            path = await export_circular(circular.id)
        except Exception as error:
            logger.exception("JSON export of circular %s failed", circular.id)
            await self._emit(circular, circular.status, f"Could not write the JSON export: {error}", None)
            return
        logger.info("Circular %s exported to %s", circular.id, path)

    async def run(self, circular_id: int) -> None:
        """Full processing: extraction followed by gap analysis."""
        await self._guarded(circular_id, self._run_all)

    async def run_gap_analysis(self, circular_id: int) -> None:
        """Re-runs gap analysis and action planning on the obligations already stored for the circular."""
        await self._guarded(circular_id, self._run_gap_analysis)

    async def run_action_plan(self, circular_id: int) -> None:
        """Re-drafts only the action plan from the stored gap assessments."""
        await self._guarded(circular_id, self._run_action_plan)

    async def _guarded(self, circular_id: int, stages: Callable[[Circular], Awaitable[None]]) -> None:
        circular = await circular_repository.get(circular_id)
        if circular is None:
            raise LookupError(f"Circular {circular_id} not found")
        try:
            await stages(circular)
        except asyncio.CancelledError:
            await circular_repository.set_status(circular, CircularStatus.FAILED, "Processing was cancelled")
            raise
        except Exception as error:
            logger.exception("Circular %s failed", circular.id)
            await circular_repository.set_status(circular, CircularStatus.FAILED, str(error))
            await self._audit(circular, "Processing failed", str(error))
            await self._emit(circular, CircularStatus.FAILED, f"Processing failed: {error}", None)

    async def _run_all(self, circular: Circular) -> None:
        await self._run_extraction(circular)
        await self._run_gap_analysis(circular)

    async def _run_extraction(self, circular: Circular) -> None:
        await self._enter(circular, CircularStatus.PARSING, "Reading the PDF layout", 0.05)
        layout = await asyncio.to_thread(read_layout, Path(circular.file_path))
        footnotes = sum(1 for line in layout.lines if line.role == "footnote")
        await self._emit(
            circular, CircularStatus.PARSING,
            f"Read {len(layout.body_lines)} body lines and {footnotes} footnote lines from {layout.page_count} pages", 0.1,
        )

        await self._enter(circular, CircularStatus.STRUCTURING, "Identifying metadata and sections", 0.12)
        document = await self.structurer.structure(layout)
        await circular_repository.save_metadata(circular, document.metadata, layout.page_count)
        chunks = build_chunks(document.sections)
        batches = build_batches(chunks, settings.chunks_per_batch)
        clauses_by_ref = await circular_repository.replace_clauses(circular, document.sections, chunk_index_by_ref(chunks))
        message = f"Found {len(document.sections)} sections, grouped into {len(chunks)} chunks and {len(batches)} batches"
        if document.repairs:
            message += f" ({len(document.repairs)} structure repairs applied)"
        await self._emit(circular, CircularStatus.STRUCTURING, message, 0.2)

        await self._enter(circular, CircularStatus.EXTRACTING, f"Extracting obligations from {len(batches)} batches", EXTRACTION_PROGRESS_START)

        async def on_batch_done(batch: Batch, done: int, found: int) -> None:
            progress = EXTRACTION_PROGRESS_START + (EXTRACTION_PROGRESS_END - EXTRACTION_PROGRESS_START) * done / len(batches)
            await self._emit(
                circular, CircularStatus.EXTRACTING,
                f"Batch {batch.index + 1} (sections {', '.join(chunk.refs[0] for chunk in batch.chunks)}) found {found} obligations; "
                f"{done}/{len(batches)} batches done",
                round(progress, 3),
            )

        extraction = await self.extractor.extract(document, batches, on_batch_done)
        if batches and len(extraction.failed_batches) == len(batches):
            raise RuntimeError(f"All extraction batches failed: {extraction.failed_batches[0][1]}")
        if extraction.failed_batches:
            await self._emit(
                circular, CircularStatus.EXTRACTING,
                f"{len(extraction.failed_batches)} batch(es) failed: {', '.join(str(index + 1) for index, _ in extraction.failed_batches)}",
                EXTRACTION_PROGRESS_END,
            )

        await self._enter(circular, CircularStatus.CONSOLIDATING, f"Consolidating {len(extraction.items)} extracted obligations", 0.52)
        obligations = await self.consolidator.consolidate(circular.id, document, extraction.items)
        await self.applicability.assess(obligations)
        await obligation_repository.replace_for_circular(circular, obligations, clauses_by_ref)

        verified = sum(1 for item in obligations if item.quote_verified)
        applicable = sum(1 for item in obligations if item.applicable)
        await circular_repository.set_status(circular, CircularStatus.EXTRACTED)
        await self._export(circular)
        message = f"{len(obligations)} obligations saved ({verified} citations verified, {applicable} applicable to the organisation)"
        await self._audit(circular, "Extracted obligations", message)
        await self._emit(circular, CircularStatus.EXTRACTED, message, 0.6)

    async def _run_gap_analysis(self, circular: Circular) -> None:
        await self._enter(
            circular, CircularStatus.ANALYSING, "Retrieving company policies, controls and systems for each obligation",
            ANALYSIS_PROGRESS_START,
        )
        summary = await self.gap_analyser.run(circular, self._emit)
        await circular_repository.set_status(circular, CircularStatus.ANALYSED)
        message = (
            f"Gap analysis done for {summary['assessed']}/{summary['obligations']} obligations: {summary['covered']} covered, "
            f"{summary['partially_covered']} partially covered, {summary['not_covered']} not covered"
        )
        await self._audit(circular, "Completed gap analysis", message)
        await self._emit(circular, CircularStatus.ANALYSED, message, 0.89)
        await self._summarise(circular)
        await self._export(circular)
        await self._run_action_plan(circular)

    async def _summarise(self, circular: Circular) -> None:
        """The change summary is informative only, so a failure is reported without failing the circular."""
        try:
            summary = await self.summariser.summarise(circular)
        except Exception as error:
            logger.exception("Change summary of circular %s failed", circular.id)
            await self._emit(circular, CircularStatus.ANALYSED, f"Could not write the plain-language summary: {error}", 0.9)
            return
        await self._emit(circular, CircularStatus.ANALYSED, f"Plain-language summary written: {summary.headline}", 0.9)

    async def _run_action_plan(self, circular: Circular) -> None:
        await circular_repository.set_status(circular, CircularStatus.PLANNING)
        drafted = await self.action_plans.run(circular, self._emit, PLANNING_PROGRESS)
        await circular_repository.set_status(circular, CircularStatus.PLANNED)
        await self._export(circular)
        priorities = ", ".join(
            f"{sum(1 for item in drafted.items if item.priority == level)} {level}"
            for level in ("critical", "high", "medium", "low")
            if any(item.priority == level for item in drafted.items)
        )
        message = (
            f"Action plan drafted: {len(drafted.items)} actions ({priorities}) closing {len(drafted.open_gap_codes)} open gaps"
            if drafted.items else drafted.summary
        )
        await self._audit(circular, "Drafted action plan", message)
        await self._emit(circular, CircularStatus.PLANNED, message, 1.0)
