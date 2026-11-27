"""Application-facing operations on circulars: registering uploads and scheduling processing."""

from dataclasses import dataclass

from database.models import Circular
from repositories import circular_repository, gap_repository, obligation_repository
from services.circulars.pipeline import CircularPipeline
from services.circulars.storage import compute_source_hash, save_source_file
from services.task_registry import TaskRegistry


class CircularBusyError(RuntimeError):
    pass


class NothingToAnalyseError(RuntimeError):
    pass


@dataclass
class Registration:
    circular: Circular
    duplicate: bool


class CircularService:
    def __init__(self, pipeline: CircularPipeline, tasks: TaskRegistry):
        self.pipeline = pipeline
        self.tasks = tasks

    def is_processing(self, circular_id: int) -> bool:
        return self.tasks.is_running(circular_id)

    async def register(self, data: bytes, file_name: str, force: bool = False) -> Registration:
        """Stores the file and creates the Circular row. An identical file is reused unless force is set."""
        source_hash = compute_source_hash(data)
        path = save_source_file(data, source_hash, file_name)
        existing = await circular_repository.get_by_hash(source_hash)
        if existing is None:
            return Registration(await circular_repository.create(source_hash, file_name, str(path)), duplicate=False)
        if not force:
            return Registration(existing, duplicate=True)
        if self.is_processing(existing.id):
            raise CircularBusyError(f"Circular {existing.id} is already being processed")
        existing.file_path = str(path)
        await existing.save(update_fields=["file_path", "updated_at"])
        await circular_repository.reset_results(existing)
        return Registration(existing, duplicate=False)

    async def submit(self, data: bytes, file_name: str, force: bool = False) -> Registration:
        registration = await self.register(data, file_name, force)
        if not registration.duplicate:
            self.tasks.start(registration.circular.id, self.pipeline.run(registration.circular.id))
        return registration

    async def reprocess(self, circular: Circular) -> None:
        if self.is_processing(circular.id):
            raise CircularBusyError(f"Circular {circular.id} is already being processed")
        await circular_repository.reset_results(circular)
        self.tasks.start(circular.id, self.pipeline.run(circular.id))

    async def analyse_gaps(self, circular: Circular) -> None:
        """Re-runs gap analysis on the stored obligations without re-extracting them."""
        if self.is_processing(circular.id):
            raise CircularBusyError(f"Circular {circular.id} is already being processed")
        if not await obligation_repository.list_for_circular(circular.id):
            raise NothingToAnalyseError(f"Circular {circular.id} has no extracted obligations; reprocess it first")
        self.tasks.start(circular.id, self.pipeline.run_gap_analysis(circular.id))

    async def draft_action_plan(self, circular: Circular) -> None:
        """Re-drafts the action plan from the stored gap assessments."""
        if self.is_processing(circular.id):
            raise CircularBusyError(f"Circular {circular.id} is already being processed")
        if not (await gap_repository.summary(circular.id))["assessed"]:
            raise NothingToAnalyseError(f"Circular {circular.id} has no gap assessments; run gap analysis first")
        self.tasks.start(circular.id, self.pipeline.run_action_plan(circular.id))
