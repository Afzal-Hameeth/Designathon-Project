import logging

from fastapi import APIRouter, Depends, HTTPException, Query

from config import settings
from database.models import UserAccount
from database.neo4j_client import ServiceUnavailable
from routers.auth_dependencies import current_user
from routers.dependencies import get_assistant_service_dep
from schemas.assistant import AskIn, AskOut
from services.assistant.assistant_service import AssistantService
from utils.llm import LLMError
from utils.rate_limit import SlidingWindowLimiter

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/assistant", tags=["assistant"], dependencies=[Depends(current_user)])

questions = SlidingWindowLimiter(settings.assistant_per_minute, 60)


@router.post("/ask", response_model=AskOut)
async def ask(
    request: AskIn,
    user: UserAccount = Depends(current_user),
    service: AssistantService = Depends(get_assistant_service_dep),
):
    if not questions.allow(str(user.id)):
        raise HTTPException(status_code=429, detail="You are asking too quickly. Wait a moment and try again.")
    try:
        return await service.ask(request.question, user.name)
    except ServiceUnavailable as error:
        logger.warning("Assistant could not reach Neo4j: %s", error)
        raise HTTPException(status_code=503, detail="The policy store is not reachable right now.") from error
    except LLMError as error:
        logger.warning("Assistant LLM call failed: %s", error)
        raise HTTPException(status_code=503, detail="The assistant could not answer right now. Try again shortly.") from error


@router.get("/history", response_model=list[AskOut])
async def history(
    limit: int = Query(50, ge=1, le=500),
    user: UserAccount = Depends(current_user),
    service: AssistantService = Depends(get_assistant_service_dep),
):
    # People only see their own questions; what colleagues asked the assistant is not shared.
    return await service.history(limit, user.name)
