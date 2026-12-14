import hashlib
import hmac
import json

from app.core.security import hmac_sha256_hex
from app.services import razorpay
from tests.conftest import ADDRESS

KEY_SECRET = "test_key_secret"
WEBHOOK_SECRET = "test_webhook_secret"


def sign(order_id: str, payment_id: str) -> str:
    return hmac.new(KEY_SECRET.encode(), f"{order_id}|{payment_id}".encode(), hashlib.sha256).hexdigest()


def first_in_stock(client, n=1):
    items = client.get("/api/v1/products?in_stock=true&page_size=50").json()["items"]
    return [p for p in items if p["stock_qty"] >= 5][:n]


# ---------- signatures ----------
def test_payment_signature_matches_razorpay_formula():
    sig = sign("order_A", "pay_B")
    assert razorpay.verify_payment_signature("order_A", "pay_B", sig)
    assert not razorpay.verify_payment_signature("order_A", "pay_C", sig)
    assert not razorpay.verify_payment_signature("order_A", "pay_B", "0" * 64)


def test_webhook_signature():
    body = b'{"event":"payment.captured"}'
    good = hmac_sha256_hex(WEBHOOK_SECRET, body)
    assert razorpay.verify_webhook_signature(body, good)
    assert not razorpay.verify_webhook_signature(body + b" ", good)
    assert not razorpay.verify_webhook_signature(body, "")


# ---------- pricing ----------
def test_quote_is_computed_on_server(client):
    p = first_in_stock(client)[0]
    q = client.post("/api/v1/checkout/quote", json={"lines": [{"slug": p["slug"], "qty": 2}]}).json()
    assert q["subtotal"] == round(p["price"] * 2, 2)
    expected_ship = 0 if q["subtotal"] >= 999 else 59
    assert q["shipping"] == expected_ship
    assert q["total"] == round(q["subtotal"] + expected_ship, 2)


def test_coupon_minimum_and_cap(client):
    items = client.get("/api/v1/products?sort=price_asc&in_stock=true&page_size=50").json()["items"]
    cheap = items[0]
    q = client.post("/api/v1/checkout/quote", json={"lines": [{"slug": cheap["slug"], "qty": 1}], "coupon_code": "SYN6WELCOME"}).json()
    if cheap["price"] < 499:
        assert q["coupon_discount"] == 0 and q["coupon_message"]
    pricey = items[-1]
    qty = max(1, int(3500 // pricey["price"]) + 1)
    qty = min(qty, 50, pricey["stock_qty"]) or 1
    q = client.post("/api/v1/checkout/quote", json={"lines": [{"slug": pricey["slug"], "qty": qty}], "coupon_code": "syn6welcome"}).json()
    if q["subtotal"] >= 499:
        assert q["coupon_discount"] == min(round(q["subtotal"] * 0.10, 2), 300)


def test_unknown_coupon_and_product(client):
    p = first_in_stock(client)[0]
    q = client.post("/api/v1/checkout/quote", json={"lines": [{"slug": p["slug"], "qty": 1}], "coupon_code": "NOPE"}).json()
    assert q["coupon_discount"] == 0
    r = client.post("/api/v1/checkout/quote", json={"lines": [{"slug": "does-not-exist", "qty": 1}]})
    assert r.status_code == 400  # nothing priceable
    q = client.post("/api/v1/checkout/quote", json={"lines": [{"slug": p["slug"], "qty": 1}, {"slug": "does-not-exist", "qty": 1}]}).json()
    assert q["problems"] and q["subtotal"] == p["price"]


def test_out_of_stock_cannot_be_ordered(client, fake_razorpay):
    oos = client.get("/api/v1/products?page_size=60").json()["items"]
    oos = [p for p in oos if p["stock_status"] == "out_of_stock"]
    assert oos, "seed data has an out-of-stock product"
    r = client.post("/api/v1/checkout/orders", json={"lines": [{"slug": oos[0]["slug"], "qty": 1}], "email": "g@example.com", "phone": "9876543210", "address": ADDRESS})
    assert r.status_code in (409, 422)
    assert fake_razorpay == []


# ---------- full flow ----------
def _place(client, slug, qty=1):
    r = client.post(
        "/api/v1/checkout/orders",
        json={"lines": [{"slug": slug, "qty": qty}], "email": "guest@example.com", "phone": "9876543210", "address": ADDRESS},
    )
    assert r.status_code == 201, r.text
    return r.json()


def _stock(admin, product):
    items = admin.get(f"/api/v1/admin/products?q={product['sku']}&page_size=100").json()["items"]
    return next(p for p in items if p["slug"] == product["slug"])["stock_qty"]


def test_checkout_is_not_paid_until_signature_verified(client, admin, fake_razorpay):
    p = first_in_stock(client)[0]
    before = _stock(admin, p)
    order = _place(client, p["slug"], 2)
    rp = order["razorpay"]
    assert rp["amount"] == round(order["total"] * 100)
    assert "secret" not in json.dumps(order).lower()

    lookup = {"order_number": order["order_number"], "email": "guest@example.com"}
    o = client.post("/api/v1/orders/lookup", json=lookup).json()
    assert o["payment_status"] == "pending" and o["status"] == "pending_payment"

    # forged signature is rejected and nothing changes
    bad = client.post("/api/v1/checkout/verify", json={"razorpay_order_id": rp["order_id"], "razorpay_payment_id": "pay_X", "razorpay_signature": "f" * 64})
    assert bad.status_code == 400
    assert client.post("/api/v1/orders/lookup", json=lookup).json()["payment_status"] == "pending"
    assert _stock(admin, p) == before

    # genuine signature marks it paid and takes stock once
    good = {"razorpay_order_id": rp["order_id"], "razorpay_payment_id": "pay_TEST1", "razorpay_signature": sign(rp["order_id"], "pay_TEST1")}
    assert client.post("/api/v1/checkout/verify", json=good).status_code == 200
    assert client.post("/api/v1/checkout/verify", json=good).status_code == 200  # idempotent
    o = client.post("/api/v1/orders/lookup", json=lookup).json()
    assert o["payment_status"] == "paid" and o["status"] == "paid"
    assert _stock(admin, p) == before - 2


def test_order_lookup_needs_matching_email(client, fake_razorpay):
    p = first_in_stock(client)[0]
    order = _place(client, p["slug"])
    r = client.post("/api/v1/orders/lookup", json={"order_number": order["order_number"], "email": "someone-else@example.com"})
    assert r.status_code == 404


def test_webhook_marks_paid_only_with_valid_signature(client, fake_razorpay):
    p = first_in_stock(client)[0]
    order = _place(client, p["slug"])
    rp = order["razorpay"]
    event = {"event": "payment.captured", "payload": {"payment": {"entity": {"id": "pay_WH1", "order_id": rp["order_id"], "amount": rp["amount"], "method": "upi"}}}}
    body = json.dumps(event).encode()
    lookup = {"order_number": order["order_number"], "email": "guest@example.com"}

    r = client.post("/api/v1/payments/razorpay/webhook", content=body, headers={"X-Razorpay-Signature": "bad", "Content-Type": "application/json"})
    assert r.status_code == 400
    assert client.post("/api/v1/orders/lookup", json=lookup).json()["payment_status"] == "pending"

    sig = hmac_sha256_hex(WEBHOOK_SECRET, body)
    r = client.post("/api/v1/payments/razorpay/webhook", content=body, headers={"X-Razorpay-Signature": sig, "Content-Type": "application/json"})
    assert r.status_code == 200
    assert client.post("/api/v1/orders/lookup", json=lookup).json()["payment_status"] == "paid"


def test_webhook_ignores_amount_mismatch(client, fake_razorpay):
    p = first_in_stock(client)[0]
    order = _place(client, p["slug"])
    rp = order["razorpay"]
    event = {"event": "payment.captured", "payload": {"payment": {"entity": {"id": "pay_WH2", "order_id": rp["order_id"], "amount": 100, "method": "upi"}}}}
    body = json.dumps(event).encode()
    client.post("/api/v1/payments/razorpay/webhook", content=body, headers={"X-Razorpay-Signature": hmac_sha256_hex(WEBHOOK_SECRET, body), "Content-Type": "application/json"})
    lookup = {"order_number": order["order_number"], "email": "guest@example.com"}
    assert client.post("/api/v1/orders/lookup", json=lookup).json()["payment_status"] == "pending"


def test_admin_cannot_mark_paid_manually(admin, client, fake_razorpay):
    p = first_in_stock(client)[0]
    order = _place(client, p["slug"])
    r = admin.patch(f"/api/v1/admin/orders/{order['order_number']}/status", json={"status": "paid"})
    assert r.status_code == 409


def test_customer_sees_only_own_orders(customer, fake_razorpay):
    p = first_in_stock(customer)[0]
    r = customer.post("/api/v1/checkout/orders", json={"lines": [{"slug": p["slug"], "qty": 1}], "email": "buyer@example.com", "phone": "9876543210", "address": ADDRESS})
    assert r.status_code == 201
    mine = customer.get("/api/v1/account/orders").json()
    assert [o["order_number"] for o in mine] == [r.json()["order_number"]]
    assert customer.get("/api/v1/account/orders/SYN6-000000-XXXXX").status_code == 404
