from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def test_health_unconfigured_returns_degraded_without_crashing(monkeypatch):
    import app.routes.health as health_mod

    monkeypatch.setattr(
        health_mod,
        "get_settings",
        lambda: Settings(supabase_url="", supabase_anon_key=""),
    )
    client = TestClient(create_app())
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "degraded"
    assert body["supabaseConfigured"] is False
    assert body["databaseReachable"] is False


def test_health_configured_and_cors_headers(fake_client, monkeypatch):
    import app.routes.health as health_mod

    monkeypatch.setattr(
        health_mod,
        "get_settings",
        lambda: Settings(
            supabase_url="https://demo.supabase.co",
            supabase_anon_key="public-anon-placeholder",
            cors_origins="http://localhost:5173,http://127.0.0.1:5173",
        ),
    )
    monkeypatch.setattr(health_mod, "create_anon_supabase_client", lambda *_a, **_kw: fake_client)

    client = TestClient(create_app())
    res = client.get("/api/v1/health", headers={"Origin": "http://localhost:5173"})
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"
    body = res.json()
    assert body["status"] == "ok"
    assert body["databaseReachable"] is True
    assert body["mode"] == "supabase-rls"
