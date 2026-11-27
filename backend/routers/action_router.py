import logging

from fastapi import APIRouter, Depends, HTTPException

from database.models import UserAccount
from routers.auth_dependencies import current_user
from schemas.action_api import ActionOut, ActionUpdateIn
from services.action_plans import action_service
from services.action_plans.action_service import ActionNotFoundError, InvalidActionUpdateError

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/actions", tags=["actions"], dependencies=[Depends(current_user)])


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
async def update_action(code: str, update: ActionUpdateIn, user: UserAccount = Depends(current_user)):
    try:
        updated = await action_service.update(code, update, user)
        logger.info(
            "User %s updated action %s: %s", user.id, code, ", ".join(sorted(update.model_dump(exclude_unset=True)))
        )
        return updated
    except ActionNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except InvalidActionUpdateError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
