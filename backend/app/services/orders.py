import secrets
from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models import Coupon, Inventory, InventoryMovement, Order, OrderStatusHistory, Payment


def new_order_number() -> str:
    # e.g. SYN6-261214-7K3QX: date + 5 random chars (no ambiguous 0/O/1/I)
    alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
    return f"SYN6-{datetime.now(timezone.utc):%y%m%d}-" + "".join(secrets.choice(alphabet) for _ in range(5))


def add_history(order: Order, status: str, note: str | None = None) -> None:
    order.history.append(OrderStatusHistory(status=status, note=note))


def adjust_stock(db: Session, product_id: int, change: int, reason: str, note: str = "", user_id: int | None = None) -> int:
    """Atomic stock change; returns the new quantity. Raises ValueError if it would go negative."""
    inv = db.scalar(select(Inventory).where(Inventory.product_id == product_id).with_for_update())
    if inv is None:
        inv = Inventory(product_id=product_id, quantity=0)
        db.add(inv)
        db.flush()
    if inv.quantity + change < 0:
        raise ValueError("insufficient stock")
    inv.quantity += change
    db.add(InventoryMovement(product_id=product_id, change=change, quantity_after=inv.quantity, reason=reason, note=note, created_by=user_id))
    return inv.quantity


def mark_order_paid(db: Session, payment: Payment, payment_id: str, method: str | None = None) -> Order:
    """Idempotent: called from the client verify call and from the webhook."""
    order = db.get(Order, payment.order_id)
    if payment.status == "paid":
        return order
    payment.status = "paid"
    payment.provider_payment_id = payment_id
    payment.method = method or payment.method
    payment.verified_at = datetime.now(timezone.utc)
    order.payment_status = "paid"
    order.status = "paid"
    add_history(order, "paid", "Payment verified with Razorpay")

    for item in order.items:
        if item.product_id is None:
            continue
        try:
            adjust_stock(db, item.product_id, -item.quantity, "sale", order.order_number)
        except ValueError:
            # Paid but short on stock: flag for the admin to resolve (restock or refund).
            order.stock_issue = True
            add_history(order, "paid", f"Stock short for {item.sku}; needs admin review")

    if order.coupon_code:
        db.execute(update(Coupon).where(Coupon.code == order.coupon_code).values(used_count=Coupon.used_count + 1))
    return order
