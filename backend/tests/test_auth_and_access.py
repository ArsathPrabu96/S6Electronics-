from fastapi.testclient import TestClient

from app.main import app
from tests.conftest import ADMIN, H


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"


def test_unsafe_request_without_csrf_header_is_rejected():
    with TestClient(app) as c:  # no X-Requested-With header
        r = c.post("/api/v1/auth/login", json=ADMIN)
        assert r.status_code == 403


def test_register_login_me_logout(client):
    r = client.post("/api/v1/auth/register", json={"name": "Asha", "email": "asha@example.com", "phone": "9123456780", "password": "goodpass123"})
    assert r.status_code == 201
    assert "password" not in r.text and "hash" not in r.text
    assert client.get("/api/v1/auth/me").json()["email"] == "asha@example.com"
    client.post("/api/v1/auth/logout")
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.post("/api/v1/auth/login", json={"email": "asha@example.com", "password": "wrongpass1"}).status_code == 401
    assert client.post("/api/v1/auth/login", json={"email": "ASHA@example.com", "password": "goodpass123"}).status_code == 200


def test_duplicate_email_and_weak_password(client):
    body = {"name": "Ravi", "email": "ravi@example.com", "phone": "9123456780", "password": "goodpass123"}
    assert client.post("/api/v1/auth/register", json=body).status_code == 201
    assert client.post("/api/v1/auth/register", json=body).status_code == 409
    weak = {**body, "email": "ravi2@example.com", "password": "short"}
    assert client.post("/api/v1/auth/register", json=weak).status_code == 422


def test_session_cookie_is_httponly(client):
    r = client.post("/api/v1/auth/login", json=ADMIN)
    cookie = r.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie


def test_admin_routes_need_admin_role(client, customer, admin):
    assert TestClient(app, headers=H).get("/api/v1/admin/overview").status_code == 401
    assert customer.get("/api/v1/admin/overview").status_code == 403
    assert customer.post("/api/v1/admin/coupons", json={"code": "HACK", "type": "flat", "value": 100}).status_code == 403
    assert admin.get("/api/v1/admin/overview").status_code == 200


def test_admin_settings_never_return_secrets(admin):
    body = admin.get("/api/v1/admin/settings").text
    assert "test_key_secret" not in body and "test_webhook_secret" not in body
    assert admin.get("/api/v1/admin/settings").json()["payment"]["secret_configured"] is True


def test_change_password_invalidates_other_sessions(customer):
    with TestClient(app, base_url="http://testserver", headers=H) as other:
        other.cookies.update(customer.cookies)
        assert other.get("/api/v1/auth/me").status_code == 200
        r = customer.post("/api/v1/auth/change-password", json={"current_password": "buyerpass123", "new_password": "newpass4567"})
        assert r.status_code == 200
        other.cookies.clear()
        other.cookies.set("syn6_session", "stale")
        assert other.get("/api/v1/auth/me").status_code == 401
