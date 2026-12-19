"""Admin API for reading and managing enquiries. Needs `Authorization: Bearer <ADMIN_TOKEN>`."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.db.session import get_db
from app.schemas.enquiry import EnquiryOut, EnquiryPage, EnquiryStats, EnquiryUpdate
from app.services import enquiry_service

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/enquiries", response_model=EnquiryPage)
def list_enquiries(
    status_: Literal["new", "contacted", "won", "lost", "spam"] | None = Query(default=None, alias="status"),
    service: Literal["tech", "media", "events", "combo"] | None = None,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> EnquiryPage:
    total, items = enquiry_service.list_enquiries(db, status=status_, service=service, limit=limit, offset=offset)
    return EnquiryPage(total=total, items=[EnquiryOut.model_validate(i) for i in items])


@router.get("/enquiries/{enquiry_id}", response_model=EnquiryOut)
def get_enquiry(enquiry_id: str, db: Session = Depends(get_db)) -> EnquiryOut:
    enquiry = enquiry_service.get_enquiry(db, enquiry_id)
    if not enquiry:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Enquiry not found.")
    return EnquiryOut.model_validate(enquiry)


@router.patch("/enquiries/{enquiry_id}", response_model=EnquiryOut)
def update_enquiry(enquiry_id: str, data: EnquiryUpdate, db: Session = Depends(get_db)) -> EnquiryOut:
    enquiry = enquiry_service.get_enquiry(db, enquiry_id)
    if not enquiry:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Enquiry not found.")
    return EnquiryOut.model_validate(enquiry_service.update_enquiry(db, enquiry, data))


@router.get("/stats", response_model=EnquiryStats)
def get_stats(db: Session = Depends(get_db)) -> EnquiryStats:
    return EnquiryStats(**enquiry_service.stats(db))
