from fastapi import APIRouter, Depends

from repositories import owner_repository
from routers.auth_dependencies import current_user
from schemas.owner_api import OwnerOut

router = APIRouter(prefix="/api/owners", tags=["owners"], dependencies=[Depends(current_user)])


@router.get("", response_model=list[OwnerOut])
async def list_owners():
    return await owner_repository.list_owners()
