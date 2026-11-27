from fastapi import APIRouter, Depends, Query, status

from database.models import UserAccount
from repositories import audit_repository
from routers.auth_dependencies import current_user
from schemas.audit_api import AuditEventIn, AuditEventOut

router = APIRouter(prefix="/api/audit", tags=["audit"], dependencies=[Depends(current_user)])


@router.get("", response_model=list[AuditEventOut])
async def list_audit_events(
    limit: int = Query(500, ge=1, le=5000),
    circular_id: int | None = Query(None, description="Only events for this circular"),
):
    return await audit_repository.list_recent(limit, circular_id)


@router.post("", response_model=AuditEventOut, status_code=status.HTTP_201_CREATED)
async def add_audit_event(event: AuditEventIn, user: UserAccount = Depends(current_user)):
    # The actor is always the signed-in person, so nobody can write entries in someone else's name.
    return await audit_repository.add(user.name, event.action, event.target, event.detail, event.circular_id)
