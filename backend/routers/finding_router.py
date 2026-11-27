from fastapi import APIRouter, HTTPException, Query

from database.models import ReviewStatus
from schemas.finding_api import FindingOut, FindingReviewIn
from services.findings import finding_service
from services.findings.finding_service import FindingConflictError, FindingNotFoundError, InvalidReviewError

router = APIRouter(prefix="/api/findings", tags=["findings"])


@router.get("", response_model=list[FindingOut])
async def list_findings(review_status: ReviewStatus | None = Query(None, description="Only findings with this review status")):
    return await finding_service.list_findings(review_status)


@router.get("/{obligation_id}", response_model=FindingOut)
async def get_finding(obligation_id: int):
    try:
        return await finding_service.get_finding(obligation_id)
    except FindingNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.patch("/{obligation_id}/review", response_model=FindingOut)
async def review_finding(obligation_id: int, review: FindingReviewIn):
    try:
        return await finding_service.review(obligation_id, review)
    except FindingNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except FindingConflictError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except InvalidReviewError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
