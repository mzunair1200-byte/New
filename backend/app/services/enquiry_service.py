"""Business logic for enquiries, kept separate from the HTTP layer."""

from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.enquiry import Enquiry
from app.schemas.enquiry import EnquiryCreate, EnquiryUpdate


def create_enquiry(db: Session, data: EnquiryCreate, *, ip_hash: str | None, user_agent: str | None) -> Enquiry:
    enquiry = Enquiry(
        name=data.name,
        email=str(data.email) if data.email else None,
        phone=data.phone,
        service=data.service,
        package=data.package,
        event_date=data.event_date,
        budget=data.budget,
        message=data.message,
        source=data.source,
        ip_hash=ip_hash,
        user_agent=(user_agent or "")[:300] or None,
    )
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)
    return enquiry


def list_enquiries(
    db: Session, *, status: str | None = None, service: str | None = None, limit: int = 50, offset: int = 0
) -> tuple[int, list[Enquiry]]:
    query = select(Enquiry)
    if status:
        query = query.where(Enquiry.status == status)
    if service:
        query = query.where(Enquiry.service == service)
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    rows = db.scalars(query.order_by(Enquiry.created_at.desc()).limit(limit).offset(offset)).all()
    return total, list(rows)


def get_enquiry(db: Session, enquiry_id: str) -> Enquiry | None:
    return db.get(Enquiry, enquiry_id)


def update_enquiry(db: Session, enquiry: Enquiry, data: EnquiryUpdate) -> Enquiry:
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(enquiry, field, value)
    db.commit()
    db.refresh(enquiry)
    return enquiry


def stats(db: Session) -> dict:
    by_status = dict(db.execute(select(Enquiry.status, func.count()).group_by(Enquiry.status)).all())
    by_service = dict(db.execute(select(Enquiry.service, func.count()).group_by(Enquiry.service)).all())
    week_ago = datetime.now(UTC) - timedelta(days=7)
    recent = db.scalar(select(func.count()).where(Enquiry.created_at >= week_ago)) or 0
    return {
        "total": sum(by_status.values()),
        "by_status": by_status,
        "by_service": by_service,
        "last_7_days": recent,
    }
