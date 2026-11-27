from fastapi import APIRouter, Depends, HTTPException, Query
from neo4j.exceptions import ServiceUnavailable

from routers.dependencies import get_assistant_service_dep
from schemas.assistant import AskIn, AskOut
from services.assistant.assistant_service import AssistantService
from utils.llm import LLMError

router = APIRouter(prefix="/api/assistant", tags=["assistant"])


@router.post("/ask", response_model=AskOut)
async def ask(request: AskIn, service: AssistantService = Depends(get_assistant_service_dep)):
    try:
        return await service.ask(request.question, request.asked_by)
    except ServiceUnavailable as error:
        raise HTTPException(status_code=503, detail=f"Neo4j is not reachable: {error}") from error
    except LLMError as error:
        raise HTTPException(status_code=503, detail=f"The assistant could not answer right now: {error}") from error


@router.get("/history", response_model=list[AskOut])
async def history(
    limit: int = Query(50, ge=1, le=500),
    asked_by: str | None = Query(None, description="Only questions asked by this person"),
    service: AssistantService = Depends(get_assistant_service_dep),
):
    return await service.history(limit, asked_by)
