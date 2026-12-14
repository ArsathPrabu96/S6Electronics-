"""Server-side cart pricing. This is the only source of truth for what a customer pays."""
from dataclasses import dataclass, field
from datetime import datetime, timezone
from decimal import ROUND_HALF_UP, Decimal

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Coupon, Product
from app.services.store_settings import get_setting

ZERO = Decimal("0")


def rupees(v: Decimal) -> Decimal:
    return v.quantize(Decimal("1.00"), rounding=ROUND_HALF_UP)


@dataclass
class PricedLine:
    product: Product
    qty: int

    @property
    def line_total(self) -> Decimal:
        return rupees(self.product.price * self.qty)


@dataclass
class Quote:
    lines: list[PricedLine]
    subtotal: Decimal
    mrp_total: Decimal
    coupon: Coupon | None
    coupon_discount: Decimal
    shipping: Decimal
    gst_included: Decimal
    total: Decimal
    problems: list[str] = field(default_factory=list)
    coupon_message: str | None = None

    def as_dict(self) -> dict:
        return {
            "subtotal": float(self.subtotal),
            "mrp_total": float(self.mrp_total),
            "discount": float(self.mrp_total - self.subtotal),
            "coupon_code": self.coupon.code if self.coupon else None,
            "coupon_discount": float(self.coupon_discount),
            "coupon_message": self.coupon_message,
            "shipping": float(self.shipping),
            "gst_included": float(self.gst_included),
            "total": float(self.total),
            "item_count": sum(l.qty for l in self.lines),
            "problems": self.problems,
        }


def coupon_check(c: Coupon, subtotal: Decimal) -> str | None:
    now = datetime.now(timezone.utc)
    if not c.is_active:
        return "This coupon is no longer active."
    if c.starts_at and now < c.starts_at.replace(tzinfo=c.starts_at.tzinfo or timezone.utc):
        return "This coupon isn't active yet."
    if c.ends_at and now > c.ends_at.replace(tzinfo=c.ends_at.tzinfo or timezone.utc):
        return "This coupon has expired."
    if c.usage_limit is not None and c.used_count >= c.usage_limit:
        return "This coupon has reached its usage limit."
    if subtotal < c.min_order:
        return f"Add items worth ₹{int(c.min_order - subtotal)} more to use {c.code}."
    return None


def coupon_amount(c: Coupon, subtotal: Decimal) -> Decimal:
    d = subtotal * c.value / 100 if c.type == "percent" else c.value
    if c.max_discount is not None:
        d = min(d, c.max_discount)
    return rupees(min(d, subtotal))


def build_quote(db: Session, lines: list[tuple[str, int]], coupon_code: str | None, strict: bool = False) -> Quote:
    slugs = [s for s, _ in lines]
    products = {p.slug: p for p in db.scalars(select(Product).where(Product.slug.in_(slugs), Product.is_active.is_(True)))}
    priced: list[PricedLine] = []
    problems: list[str] = []
    for slug, qty in lines:
        p = products.get(slug)
        if not p:
            problems.append(f"A product in your cart ({slug}) is no longer available.")
            continue
        stock = p.inventory.quantity if p.inventory else 0
        if stock <= 0:
            problems.append(f"{p.name} is out of stock.")
            continue
        if qty > stock:
            problems.append(f"Only {stock} of {p.name} available.")
            qty = stock
        priced.append(PricedLine(p, qty))

    if strict and problems:
        raise HTTPException(409, problems[0])
    if not priced:
        raise HTTPException(400, problems[0] if problems else "Your cart is empty.")

    subtotal = rupees(sum((l.line_total for l in priced), ZERO))
    mrp_total = rupees(sum((l.product.mrp * l.qty for l in priced), ZERO))

    coupon, cdisc, cmsg = None, ZERO, None
    if coupon_code:
        c = db.scalar(select(Coupon).where(Coupon.code == coupon_code.strip().upper()))
        if not c:
            cmsg = "That code isn't valid."
        else:
            err = coupon_check(c, subtotal)
            if err:
                cmsg = err
            else:
                coupon, cdisc = c, coupon_amount(c, subtotal)
        if strict and cmsg:
            raise HTTPException(409, cmsg)

    ship_cfg = get_setting(db, "shipping")
    tax_cfg = get_setting(db, "tax")
    after = subtotal - cdisc
    shipping = ZERO if after >= Decimal(str(ship_cfg["free_above"])) else rupees(Decimal(str(ship_cfg["flat_rate"])))
    gst_pct = Decimal(str(tax_cfg["gst_percent"]))
    gst = rupees(after - after / (1 + gst_pct / 100))
    return Quote(priced, subtotal, mrp_total, coupon, cdisc, shipping, gst, rupees(after + shipping), problems, cmsg)
