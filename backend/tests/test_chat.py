import json

import pytest


def events(res) -> list[dict]:
    return [json.loads(line[5:]) for line in res.text.splitlines() if line.startswith("data:")]


def ask(client, text: str, history: list | None = None):
    res = client.post("/api/chat", json={"messages": (history or []) + [{"role": "user", "content": text}]})
    assert res.status_code == 200, res.text
    assert res.headers["content-type"].startswith("text/event-stream")
    evs = events(res)
    meta = evs[0]
    reply = "".join(e["text"] for e in evs if e["type"] == "token")
    assert evs[-1]["type"] == "done"
    return meta, reply


def test_greeting(client):
    meta, reply = ask(client, "Hello")
    assert meta["intent"] == "greeting"
    assert meta["mode"] == "fallback"
    assert "Tech" in reply


def test_grounded_answer_with_quote_offer(client):
    meta, reply = ask(client, "How much is a brand photo package?")
    assert meta["intent"] == "quote"
    assert meta["suggest_quote"] is True
    assert meta["division"] == "media"
    assert "package" in reply.lower()


def test_tech_question(client):
    meta, reply = ask(client, "Can you build an AI chatbot for my business?")
    assert meta["division"] == "tech"
    assert "AI" in reply


def test_off_topic(client):
    meta, reply = ask(client, "Who won the cricket match yesterday?")
    assert meta["intent"] == "off_topic"
    assert "only help" in reply


def test_rejects_bad_payload(client):
    assert client.post("/api/chat", json={"messages": []}).status_code == 422
    bad = {"messages": [{"role": "assistant", "content": "hi"}]}
    assert client.post("/api/chat", json=bad).status_code == 422


def test_chat_rate_limit(client):
    for _ in range(20):
        client.post("/api/chat", json={"messages": [{"role": "user", "content": "hi"}]})
    res = client.post("/api/chat", json={"messages": [{"role": "user", "content": "hi"}]})
    assert res.status_code == 429


@pytest.fixture()
def groq_client(client, monkeypatch):
    """Same client, but with a fake Groq key and a fake streaming LLM."""
    from app.core.config import get_settings
    from app.services import assistant

    monkeypatch.setenv("GROQ_API_KEY", "test-key")
    get_settings.cache_clear()
    seen: dict = {}

    async def fake_stream(settings, messages):
        seen["messages"] = messages
        for chunk in ["Our ", "Brand Content ", "package ", "covers monthly shoots and reels."]:
            yield chunk

    monkeypatch.setattr(assistant, "stream_chat_completion", fake_stream)
    return client, seen


def test_llm_mode_streams_and_grounds(groq_client):
    client, seen = groq_client
    meta, reply = ask(client, "What is included in the Brand Content package?")
    assert meta["mode"] == "ai"
    assert reply == "Our Brand Content package covers monthly shoots and reels."
    system = seen["messages"][0]
    assert system["role"] == "system"
    assert "Answer ONLY from the FACTS" in system["content"]
    assert "Brand Content" in system["content"]


def test_llm_failure_falls_back(groq_client, monkeypatch):
    client, _ = groq_client
    from app.services import assistant
    from app.services.llm import LLMError

    async def broken(settings, messages):
        raise LLMError("down")
        yield  # pragma: no cover

    monkeypatch.setattr(assistant, "stream_chat_completion", broken)
    meta, reply = ask(client, "Tell me about your photography")
    assert meta["mode"] == "ai"
    assert "Photography" in reply
