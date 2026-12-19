from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.api.deps import knowledge_base
from app.core.config import Settings, get_settings
from app.core.rate_limit import rate_limit
from app.schemas.chat import ChatRequest
from app.services.assistant import answer_stream
from app.services.knowledge import KnowledgeBase

router = APIRouter(prefix="/chat", tags=["assistant"])


@router.post("", dependencies=[Depends(rate_limit("chat"))])
async def chat(
    body: ChatRequest,
    settings: Settings = Depends(get_settings),
    kb: KnowledgeBase = Depends(knowledge_base),
) -> StreamingResponse:
    """Stream the assistant's reply as Server-Sent Events."""
    return StreamingResponse(
        answer_stream(settings, kb, body.messages),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
