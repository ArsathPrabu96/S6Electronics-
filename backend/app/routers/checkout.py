"""Checkout + Razorpay.

Flow:
1. POST /checkout/quote     -> server-priced totals for the cart (display only)
2. POST /checkout/orders    -> re-prices, creates order (pending_payment) + Razorpay order
3. Razorpay Checkout runs in the browser
4. POST /checkout/verify    -> HMAC signature check; only then is the order marked paid
5. POST /payments/razorpay/webhook -> same, from Razorpay's servers (backup path)
"""
import json
import logging
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.ratelimit import rate_limit
from app.db import get_db
from app.deps import optional_user
from app.models import Address, Order, OrderItem, Payment, User
from app.schemas import CheckoutIn, QuoteIn, TrackIn, VerifyPaymentIn
from app.serializers import order_out
from app.services import razorpay
from app.services.orders import add_history, mark_order_paid, new_order_number
from app.services.pricing import build_quote

router = APIRouter(tags=["checkout"])
log = logging.getLogger("syn6.checkout")


@router.post("/checkout/quote")
def quote(data: QuoteIn, db: Session = Depends(get_db)):
    q = build_quote(db, [(l.slug, l.qty) for l in data.lines], data.coupon_code)
    return q.as_dict()


@router.post("/checkout/orders", status_code=201, dependencies=[Depends(rate_limit("checkout", 15, 600))])
def create_order(data: CheckoutIn, db: Session = Depends(get_db), user: User | None = Depends(optional_user)):
    q = build_quote(db, [(l.slug, l.qty) for l in data.lines], data.coupon_code, strict=True)

    order = Order(
        order_number=new_order_number(),
        user_id=user.id if user else None,
        email=data.email.lower(),
        phone=data.phone,
        subtotal=q.subtotal,
        discount=q.coupon_discount,
        coupon_code=q.coupon.code if q.coupon else None,
        shipping_fee=q.shipping,
        gst_amount=q.gst_included,
        total=q.total,
        shipping_address=data.address.model_dump(),
    )
    for l in q.lines:
        order.items.append(
            OrderItem(
                product_id=l.product.id,
                product_slug=l.product.slug,
                product_name=l.product.name,
                sku=l.product.sku,
                unit_price=l.product.price,
                quantity=l.qty,
                line_total=l.line_total,
            )
        )
    add_history(order, "pending_payment", "Order created, awaiting payment")
    db.add(order)

    if user and data.save_address:
        exists = db.scalar(select(Address).where(Address.user_id == user.id, Address.line1 == data.address.line1, Address.pincode == data.address.pincode))
        if not exists:
            db.add(Address(user_id=user.id, **data.address.model_dump()))
    db.flush()

    amount_paise = int(q.total * 100)
    try:
        rp = razorpay.create_order(amount_paise, order.order_number, {"order_number": order.order_number})
    except razorpay.RazorpayError as e:
        db.rollback()
        raise HTTPException(503, str(e)) from e

    db.add(Payment(order_id=order.id, provider_order_id=rp["id"], amount_paise=amount_paise))
    db.commit()
    return {
        "order_number": order.order_number,
        "total": float(q.total),
        "razorpay": {
            "key_id": get_settings().razorpay_key_id,
            "order_id": rp["id"],
            "amount": amount_paise,
            "currency": "INR",
            "name": "SYN6 Electronics",
            "prefill": {"name": data.address.full_name, "email": order.email, "contact": order.phone},
        },
    }


@router.post("/checkout/verify", dependencies=[Depends(rate_limit("verify", 30, 600))])
def verify(data: VerifyPaymentIn, db: Session = Depends(get_db)):
    payment = db.scalar(select(Payment).where(Payment.provider_order_id == data.razorpay_order_id))
    if not payment:
        raise HTTPException(404, "Payment not found.")
    if not razorpay.verify_payment_signature(data.razorpay_order_id, data.razorpay_payment_id, data.razorpay_signature):
        payment.status = "failed"
        payment.failure_reason = "Signature verification failed"
        db.commit()
        log.warning("Signature mismatch for %s", data.razorpay_order_id)
        raise HTTPException(400, "We couldn't verify this payment. If money was deducted, it will be refunded by your bank, or contact us with your order number.")
    order = mark_order_paid(db, payment, data.razorpay_payment_id)
    db.commit()
    return {"order_number": order.order_number, "status": order.status, "payment_status": order.payment_status}


@router.post("/checkout/payment-failed")
def payment_failed(data: dict, db: Session = Depends(get_db)):
    """Records a failure reported by Razorpay Checkout so the customer can retry. Never marks anything paid."""
    oid = str(data.get("razorpay_order_id", ""))[:64]
    payment = db.scalar(select(Payment).where(Payment.provider_order_id == oid))
    if payment and payment.status == "created":
        payment.failure_reason = str(data.get("reason", "Payment failed"))[:300]
        db.commit()
    return {"ok": True}


@router.post("/checkout/orders/{order_number}/retry", dependencies=[Depends(rate_limit("checkout", 15, 600))])
def retry_payment(order_number: str, db: Session = Depends(get_db), user: User | None = Depends(optional_user)):
    """New Razorpay order for an unpaid order (e.g. the payment window was closed)."""
    order = db.scalar(select(Order).where(Order.order_number == order_number))
    if not order or (order.user_id and (not user or user.id != order.user_id)):
        raise HTTPException(404, "Order not found.")
    if order.payment_status == "paid":
        raise HTTPException(409, "This order is already paid.")
    created = order.created_at.replace(tzinfo=order.created_at.tzinfo or timezone.utc)
    if order.status != "pending_payment" or datetime.now(timezone.utc) - created > timedelta(hours=24):
        raise HTTPException(409, "This order can no longer be paid. Place a new order.")
    amount = int(order.total * 100)
    try:
        rp = razorpay.create_order(amount, order.order_number, {"order_number": order.order_number})
    except razorpay.RazorpayError as e:
        raise HTTPException(503, str(e)) from e
    db.add(Payment(order_id=order.id, provider_order_id=rp["id"], amount_paise=amount))
    db.commit()
    a = order.shipping_address
    return {
        "order_number": order.order_number,
        "total": float(order.total),
        "razorpay": {
            "key_id": get_settings().razorpay_key_id,
            "order_id": rp["id"],
            "amount": amount,
            "currency": "INR",
            "name": "SYN6 Electronics",
            "prefill": {"name": a.get("full_name", ""), "email": order.email, "contact": order.phone},
        },
    }


@router.post("/payments/razorpay/webhook", include_in_schema=False)
async def webhook(request: Request, db: Session = Depends(get_db)):
    body = await request.body()
    if not razorpay.verify_webhook_signature(body, request.headers.get("X-Razorpay-Signature", "")):
        raise HTTPException(400, "Invalid signature.")
    event = json.loads(body)
    if event.get("event") in ("payment.captured", "order.paid"):
        ent = event["payload"]["payment"]["entity"]
        payment = db.scalar(select(Payment).where(Payment.provider_order_id == ent.get("order_id")))
        if payment and ent.get("amount") == payment.amount_paise:
            mark_order_paid(db, payment, ent["id"], ent.get("method"))
            db.commit()
    elif event.get("event") == "payment.failed":
        ent = event["payload"]["payment"]["entity"]
        payment = db.scalar(select(Payment).where(Payment.provider_order_id == ent.get("order_id")))
        if payment and payment.status == "created":
            payment.failure_reason = (ent.get("error_description") or "Payment failed")[:300]
            db.commit()
    return {"ok": True}


@router.post("/orders/lookup", dependencies=[Depends(rate_limit("lookup", 20, 600))])
def order_lookup(data: TrackIn, db: Session = Depends(get_db)):
    """Confirmation page + guest tracking: needs the order number AND the email used (sent in the body, not the URL)."""
    o = db.scalar(select(Order).where(Order.order_number == data.order_number.strip().upper()))
    if not o or o.email != data.email.lower():
        raise HTTPException(404, "We couldn't find an order with that number and email.")
    return order_out(o)
