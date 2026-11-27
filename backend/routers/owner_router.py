from fastapi import APIRouter, HTTPException
from neo4j.exceptions import ServiceUnavailable

from repositories import owner_repository
from schemas.owner_api import OwnerOut

router = APIRouter(prefix="/api/owners", tags=["owners"])


@router.get("", response_model=list[OwnerOut])
async def list_owners():
    try:
        return await owner_repository.list_owners()
    except ServiceUnavailable as error:
        raise HTTPException(status_code=503, detail=f"Neo4j is not reachable: {error}") from error
