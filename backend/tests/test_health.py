def test_health(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["assistant"] == "fallback"
    assert res.headers["x-content-type-options"] == "nosniff"
    assert "x-request-id" in res.headers
