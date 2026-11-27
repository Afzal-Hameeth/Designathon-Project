from fastapi import APIRouter, HTTPException
from neo4j.exceptions import ServiceUnavailable

from schemas.action_api import ActionOut, ActionUpdateIn
from services.action_plans import action_service
from services.action_plans.action_service import ActionNotFoundError, InvalidActionUpdateError

router = APIRouter(prefix="/api/actions", tags=["actions"])


@router.get("", response_model=list[ActionOut])
async def list_actions():
    return await action_service.list_actions()


@router.get("/{code}", response_model=ActionOut)
async def get_action(code: str):
    try:
        return await action_service.get_action(code)
    except ActionNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.patch("/{code}", response_model=ActionOut)
async def update_action(code: str, update: ActionUpdateIn):
    try:
        return await action_service.update(code, update)
    except ActionNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except InvalidActionUpdateError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except ServiceUnavailable as error:
        raise HTTPException(status_code=503, detail=f"Neo4j is not reachable: {error}") from error
