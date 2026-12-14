"""Test setup: a throwaway SQLite database, fake Razorpay keys and no network.

Environment variables are set before the app is imported so they override backend/.env.
"""
import os
import tempfile
from pathlib import Path

import pytest

_tmp = Path(tempfile.mkdtemp(prefix="syn6-test-"))
os.environ.update(
    {
        "APP_ENV": "development",
        "DATABASE_URL": f"sqlite:///{(_tmp / 'test.db').as_posix()}",
        "JWT_SECRET": "test-secret-" + "x" * 40,
        "ADMIN_EMAIL": "admin@example.com",
        "ADMIN_PASSWORD": "AdminPass123",
        "RAZORPAY_KEY_ID": "rzp_test_dummykey",
        "RAZORPAY_KEY_SECRET": "test_key_secret",
        "RAZORPAY_WEBHOOK_SECRET": "test_webhook_secret",
    }
)

from fastapi.testclient import TestClient  # noqa: E402

from app import seed  # noqa: E402
from app.core.config import get_settings  # noqa: E402
from app.core.ratelimit import reset_limits  # noqa: E402
from app.db import Base, engine  # noqa: E402
from app.main import app  # noqa: E402

H = {"X-Requested-With": "syn6"}
ADMIN = {"email": "admin@example.com", "password": "AdminPass123"}
ADDRESS = {
    "label": "Home",
    "full_name": "Test Buyer",
    "phone": "9876543210",
    "line1": "12 MG Road",
    "line2": "",
    "city": "Chennai",
    "state": "Tamil Nadu",
    "pincode": "600001",
}


@pytest.fixture(scope="session", autouse=True)
def _database():
    assert get_settings().database_url.startswith("sqlite:///") and "syn6-test-" in get_settings().database_url
    Base.metadata.create_all(engine)
    seed.run()
    yield
    engine.dispose()


@pytest.fixture(autouse=True)
def _limits():
    reset_limits()


@pytest.fixture
def client():
    with TestClient(app, base_url="http://testserver", headers=H) as c:
        yield c


@pytest.fixture
def admin(client):
    r = client.post("/api/v1/auth/login", json=ADMIN)
    assert r.status_code == 200, r.text
    return client


_n = 0


@pytest.fixture
def customer():
    global _n
    _n += 1
    with TestClient(app, base_url="http://testserver", headers=H) as c:
        r = c.post(
            "/api/v1/auth/register",
            json={"name": "Test Buyer", "email": f"buyer{_n}@example.com", "phone": "9876543210", "password": "buyerpass123"},
        )
        assert r.status_code == 201, r.text
        yield c


@pytest.fixture
def fake_razorpay(monkeypatch):
    """Replace the outbound Razorpay Orders API call; signature checks stay real."""
    from app.services import razorpay

    created = []

    def create_order(amount_paise, receipt, notes):
        oid = f"order_test{len(created) + 1:06d}{abs(hash(receipt)) % 10000:04d}"
        created.append({"id": oid, "amount": amount_paise})
        return {"id": oid, "amount": amount_paise, "currency": "INR"}

    monkeypatch.setattr(razorpay, "create_order", create_order)
    return created
