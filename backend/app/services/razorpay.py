"""Razorpay Orders API + signature verification.

Docs: https://razorpay.com/docs/payments/server-integration/
The key secret never leaves the server. Signatures are compared in constant time.
"""
import httpx

from app.core.config import get_settings
from app.core.security import hmac_sha256_hex, safe_equals

API = "https://api.razorpay.com/v1"


class RazorpayError(Exception):
    pass


def create_order(amount_paise: int, receipt: str, notes: dict) -> dict:
    s = get_settings()
    if not s.razorpay_enabled:
        raise RazorpayError("Online payment isn't configured yet. Add Razorpay test keys to backend/.env.")
    try:
        r = httpx.post(
            f"{API}/orders",
            auth=(s.razorpay_key_id, s.razorpay_key_secret),
            json={"amount": amount_paise, "currency": "INR", "receipt": receipt, "notes": notes},
            timeout=15,
        )
    except httpx.HTTPError as e:
        raise RazorpayError("Couldn't reach Razorpay. Try again in a moment.") from e
    if r.status_code >= 400:
        detail = r.json().get("error", {}).get("description", "Razorpay rejected the request.") if r.content else "Razorpay error."
        raise RazorpayError(detail)
    return r.json()


def verify_payment_signature(order_id: str, payment_id: str, signature: str) -> bool:
    secret = get_settings().razorpay_key_secret
    if not secret:
        return False
    expected = hmac_sha256_hex(secret, f"{order_id}|{payment_id}".encode())
    return safe_equals(expected, signature)


def verify_webhook_signature(body: bytes, signature: str) -> bool:
    secret = get_settings().razorpay_webhook_secret
    if not secret or not signature:
        return False
    return safe_equals(hmac_sha256_hex(secret, body), signature)
