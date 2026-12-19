"""Minimal streaming client for Groq's OpenAI-compatible chat API.

We call the HTTP API directly with httpx (no SDK), which keeps dependencies
small and makes it easy to point at any OpenAI-compatible provider.
"""

import json
from collections.abc import AsyncIterator

import httpx

from app.core.config import Settings


class LLMError(RuntimeError):
    pass


async def stream_chat_completion(settings: Settings, messages: list[dict]) -> AsyncIterator[str]:
    """Yield text chunks as the model writes them."""
    if settings.groq_api_key is None:
        raise LLMError("No GROQ_API_KEY configured")
    headers = {"Authorization": f"Bearer {settings.groq_api_key.get_secret_value()}"}
    body = {
        "model": settings.groq_model,
        "messages": messages,
        "stream": True,
        "temperature": settings.llm_temperature,
        "max_tokens": settings.llm_max_tokens,
    }
    try:
        async with httpx.AsyncClient(base_url=settings.groq_base_url, timeout=settings.llm_timeout_seconds) as client:
            async with client.stream("POST", "/chat/completions", headers=headers, json=body) as resp:
                if resp.status_code != 200:
                    detail = (await resp.aread()).decode(errors="ignore")[:200]
                    raise LLMError(f"LLM returned {resp.status_code}: {detail}")
                async for line in resp.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    data = line[5:].strip()
                    if data == "[DONE]":
                        break
                    try:
                        delta = json.loads(data)["choices"][0]["delta"].get("content")
                    except (KeyError, IndexError, json.JSONDecodeError):
                        continue
                    if delta:
                        yield delta
    except httpx.HTTPError as exc:
        raise LLMError(str(exc)) from exc
