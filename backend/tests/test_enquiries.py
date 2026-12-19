from tests.conftest import ADMIN, VALID_ENQUIRY


def test_create_enquiry(client):
    res = client.post("/api/enquiries", json=VALID_ENQUIRY)
    assert res.status_code == 201, res.text
    assert res.json()["id"]
    listed = client.get("/api/admin/enquiries", headers=ADMIN).json()
    assert listed["total"] == 1
    item = listed["items"][0]
    assert item["name"] == "Ayesha Khan"
    assert item["phone"] is None  # blank strings become null
    assert item["status"] == "new"


def test_needs_email_or_phone(client):
    res = client.post("/api/enquiries", json={**VALID_ENQUIRY, "email": "", "phone": ""})
    assert res.status_code == 422
    assert "email or a phone" in res.text


def test_phone_only_is_fine(client):
    res = client.post("/api/enquiries", json={**VALID_ENQUIRY, "email": "", "phone": "+92 300 1234567"})
    assert res.status_code == 201


def test_rejects_bad_input(client):
    res = client.post("/api/enquiries", json={**VALID_ENQUIRY, "email": "not-an-email", "service": "plumbing", "message": "hi"})
    assert res.status_code == 422
    fields = {e["loc"][-1] for e in res.json()["detail"]}
    assert {"email", "service", "message"} <= fields
    assert "input" not in res.json()["detail"][0]  # personal data isn't echoed back


def test_honeypot_is_silently_dropped(client):
    res = client.post("/api/enquiries", json={**VALID_ENQUIRY, "website": "http://spam.example"})
    assert res.status_code == 201
    assert client.get("/api/admin/enquiries", headers=ADMIN).json()["total"] == 0


def test_rate_limit(client):
    for _ in range(5):
        assert client.post("/api/enquiries", json=VALID_ENQUIRY).status_code == 201
    res = client.post("/api/enquiries", json=VALID_ENQUIRY)
    assert res.status_code == 429
    assert int(res.headers["retry-after"]) > 0
