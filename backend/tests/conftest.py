import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path, monkeypatch):
    """A fresh app with its own SQLite file, an admin token and no Groq key."""
    monkeypatch.setenv("APP_ENV", "test")
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    monkeypatch.setenv("ADMIN_TOKEN", "test-admin-token")
    monkeypatch.setenv("GROQ_API_KEY", "")
    monkeypatch.setenv("NOTIFY_WEBHOOK_URL", "")

    from app.core.config import get_settings
    from app.core.rate_limit import limiter
    from app.db.session import reset_engine

    get_settings.cache_clear()
    reset_engine()
    limiter.reset()

    from app.main import create_app

    with TestClient(create_app()) as c:
        yield c

    reset_engine()
    get_settings.cache_clear()


ADMIN = {"Authorization": "Bearer test-admin-token"}

VALID_ENQUIRY = {
    "name": "Ayesha Khan",
    "email": "ayesha@example.com",
    "phone": "",
    "service": "events",
    "package": "Event Story",
    "event_date": "2027-03-14",
    "budget": "PKR 150,000 to 500,000",
    "message": "Mehndi function for about 150 guests, need decor and coverage.",
    "source": "contact_form",
    "website": "",
}
