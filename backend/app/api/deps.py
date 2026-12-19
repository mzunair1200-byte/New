"""Shared FastAPI dependencies."""

from fastapi import Depends

from app.core.config import Settings, get_settings
from app.services.knowledge import KnowledgeBase, get_knowledge_base


def knowledge_base(settings: Settings = Depends(get_settings)) -> KnowledgeBase:
    return get_knowledge_base(str(settings.content_path))
