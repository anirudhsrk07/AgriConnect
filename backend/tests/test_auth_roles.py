from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.main import create_app


def test_protected_routes_reject_missing_bearer_token():
    client = TestClient(create_app())
    assert client.get("/api/v1/profiles/me").status_code == 401
    assert client.get("/api/v1/purchase-requests").status_code == 401
    assert client.get("/api/v1/admin/users").status_code == 401


def test_invalid_bearer_token_rejected(monkeypatch):
    import app.dependencies.auth as auth_mod

    class _BadClient:
        class _Auth:
            @staticmethod
            def get_user(_token):
                raise ValueError("Invalid JWT")

        auth = _Auth()

    monkeypatch.setattr(auth_mod, "create_user_supabase_client", lambda _t: _BadClient())
    client = TestClient(create_app())
    res = client.get("/api/v1/profiles/me", headers={"Authorization": "Bearer tampered.jwt.token"})
    assert res.status_code == 401


def test_role_authorization_blocks_customer_from_farmer_and_admin(app_with_role):
    customer_client = app_with_role("customer")
    assert customer_client.post(
        "/api/v1/products",
        json={"name": "Test Crop", "category": "Vegetables", "district": "Kolar", "price": 20},
    ).status_code == 403
    assert customer_client.get("/api/v1/admin/analytics").status_code == 403


def test_role_authorization_blocks_farmer_from_admin(app_with_role):
    farmer_client = app_with_role("farmer")
    assert farmer_client.get("/api/v1/admin/users").status_code == 403
    assert farmer_client.patch(
        "/api/v1/admin/farmers/farmer-uuid-1/verify",
        json={"verificationStatus": "Verified"},
    ).status_code == 403


def test_profile_update_cannot_escalate_role(app_with_role, demo_store):
    customer_client = app_with_role("customer")
    res = customer_client.patch(
        "/api/v1/profiles/me",
        json={"name": "Ananya Updated", "role": "admin"},
    )
    assert res.status_code == 200
    assert res.json()["role"] == "customer"
    assert demo_store["profiles"][0]["role"] == "customer"
