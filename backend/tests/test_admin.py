from tests.conftest import ADMIN, VALID_ENQUIRY


def test_admin_requires_token(client):
    assert client.get("/api/admin/enquiries").status_code == 401
    assert client.get("/api/admin/enquiries", headers={"Authorization": "Bearer wrong"}).status_code == 401


def test_admin_disabled_without_token(client, monkeypatch):
    from app.core.config import get_settings

    monkeypatch.setenv("ADMIN_TOKEN", "")
    get_settings.cache_clear()
    assert client.get("/api/admin/enquiries", headers=ADMIN).status_code == 503


def test_update_filter_and_stats(client):
    first = client.post("/api/enquiries", json=VALID_ENQUIRY).json()["id"]
    client.post("/api/enquiries", json={**VALID_ENQUIRY, "service": "tech", "package": ""})

    res = client.patch(f"/api/admin/enquiries/{first}", json={"status": "contacted", "notes": "Called on Monday"}, headers=ADMIN)
    assert res.status_code == 200
    assert res.json()["status"] == "contacted"

    tech = client.get("/api/admin/enquiries?service=tech", headers=ADMIN).json()
    assert tech["total"] == 1

    stats = client.get("/api/admin/stats", headers=ADMIN).json()
    assert stats["total"] == 2
    assert stats["by_status"] == {"contacted": 1, "new": 1}
    assert stats["last_7_days"] == 2

    assert client.get("/api/admin/enquiries/missing", headers=ADMIN).status_code == 404
