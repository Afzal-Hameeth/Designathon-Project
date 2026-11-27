from fastapi import APIRouter, Query, status

from repositories import audit_repository
from schemas.audit_api import AuditEventIn, AuditEventOut

router = APIRouter(prefix="/api/audit", tags=["audit"])


@router.get("", response_model=list[AuditEventOut])
async def list_audit_events(
    limit: int = Query(500, ge=1, le=5000),
    circular_id: int | None = Query(None, description="Only events for this circular"),
):
    return await audit_repository.list_recent(limit, circular_id)


@router.post("", response_model=AuditEventOut, status_code=status.HTTP_201_CREATED)
async def add_audit_event(event: AuditEventIn):
    return await audit_repository.add(event.actor, event.action, event.target, event.detail, event.circular_id)
