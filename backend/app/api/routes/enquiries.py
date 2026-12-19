from fastapi import APIRouter, BackgroundTasks, Depends, Request, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.rate_limit import client_ip, rate_limit
from app.core.security import hash_ip
from app.db.session import get_db
from app.schemas.enquiry import EnquiryCreate, EnquiryCreated
from app.services import enquiry_service
from app.services.notifier import notify_new_enquiry

router = APIRouter(prefix="/enquiries", tags=["enquiries"])

THANKS = "Thanks! The team will get back to you within one working day."


@router.post(
    "",
    response_model=EnquiryCreated,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("enquiries"))],
)
def create_enquiry(
    data: EnquiryCreate,
    request: Request,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> EnquiryCreated:
    """Contact form and assistant quote requests."""
    if data.website:
        # Honeypot filled in: almost certainly a bot. Pretend it worked, store nothing.
        return EnquiryCreated(id="0", message=THANKS)
    enquiry = enquiry_service.create_enquiry(
        db,
        data,
        ip_hash=hash_ip(client_ip(request), settings.ip_hash_salt.get_secret_value()),
        user_agent=request.headers.get("user-agent"),
    )
    background.add_task(notify_new_enquiry, enquiry)
    return EnquiryCreated(id=enquiry.id, message=THANKS)
