"""FastAPI dependencies for application services created at startup."""

from fastapi import HTTPException, Request

from database.models import Circular
from repositories import circular_repository
from services.assistant.assistant_service import AssistantService
from services.circulars.circular_service import CircularService
from services.progress_broker import ProgressBroker


def get_circular_service_dep(request: Request) -> CircularService:
    return request.app.state.circular_service


def get_assistant_service_dep(request: Request) -> AssistantService:
    return request.app.state.assistant_service


def get_progress_broker_dep(request: Request) -> ProgressBroker:
    return request.app.state.progress_broker


async def get_circular_or_404(circular_id: int) -> Circular:
    circular = await circular_repository.get(circular_id)
    if circular is None:
        raise HTTPException(status_code=404, detail=f"Circular {circular_id} not found")
    return circular
