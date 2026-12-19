from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import get_db

router = APIRouter(tags=["health"])


@router.get("/health")
def health(settings: Settings = Depends(get_settings), db: Session = Depends(get_db)) -> dict:
    """Liveness and basic readiness: is the API up and can it reach the database?"""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "version": settings.version, "assistant": settings.assistant_mode}
