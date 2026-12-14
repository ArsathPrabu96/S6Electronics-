"""Turn ORM objects into the JSON shapes the React app expects (see frontend/src/types)."""
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Address, Category, Order, Product, Review, User


def money(v: Decimal | None) -> float:
    return float(v or 0)


def stock_status(p: Product) -> str:
    inv = p.inventory
    qty = inv.quantity if inv else 0
    if qty <= 0:
        return "out_of_stock"
    if qty <= (inv.low_stock_threshold if inv else 15):
        return "low_stock"
    return "in_stock"


def rating_map(db: Session, product_ids: list[int]) -> dict[int, tuple[float, int]]:
    if not product_ids:
        return {}
    rows = db.execute(
        select(Review.product_id, func.avg(Review.rating), func.count(Review.id))
        .where(Review.product_id.in_(product_ids), Review.is_approved.is_(True))
        .group_by(Review.product_id)
    ).all()
    return {pid: (round(float(avg), 1), int(cnt)) for pid, avg, cnt in rows}


def product_out(p: Product, ratings: dict[int, tuple[float, int]] | None = None) -> dict:
    avg, cnt = (ratings or {}).get(p.id, (None, 0))
    price, mrp = money(p.price), money(p.mrp)
    qty = p.inventory.quantity if p.inventory else 0
    return {
        "id": p.id,
        "slug": p.slug,
        "name": p.name,
        "sku": p.sku,
        "model": p.model,
        "brand": {"slug": p.brand.slug, "name": p.brand.name},
        "category": {"slug": p.category.slug, "name": p.category.name},
        "subcategory": {"slug": p.subcategory.slug, "name": p.subcategory.name} if p.subcategory else None,
        "price": price,
        "mrp": mrp,
        "discount_percent": round((mrp - price) / mrp * 100) if mrp > price else 0,
        "stock_status": stock_status(p),
        # exact counts only surface when stock is low ("Only 4 left")
        "stock_qty": qty,
        "image_kind": p.image_kind,
        "images": [{"url": i.url, "alt": i.alt} for i in p.images],
        "flags": {"new": p.is_new, "featured": p.is_featured, "staff_pick": p.is_staff_pick},
        "popularity": p.popularity,
        "short_description": p.short_description,
        "description": p.description,
        "specs": [{"group": s.group, "label": s.label, "value": s.value} for s in p.specs],
        "pinout": p.pinout or [],
        "datasheet_url": p.datasheet_url,
        "compatible": p.compatible or [],
        "tags": p.tags or [],
        "rating_avg": avg,
        "rating_count": cnt,
        "is_sample": p.is_sample,
        "created_at": p.created_at.isoformat(),
    }


def admin_product_out(p: Product) -> dict:
    d = product_out(p)
    d.update(
        {
            "is_active": p.is_active,
            "low_stock_threshold": p.inventory.low_stock_threshold if p.inventory else 15,
            "images": [{"id": i.id, "url": i.url, "alt": i.alt} for i in p.images],
        }
    )
    return d


def category_out(c: Category, counts: dict[int, int] | None = None) -> dict:
    return {
        "id": c.id,
        "slug": c.slug,
        "name": c.name,
        "description": c.description,
        "icon": c.icon,
        "sort_order": c.sort_order,
        "is_active": c.is_active,
        "subcategories": [{"id": s.id, "slug": s.slug, "name": s.name} for s in c.children if s.is_active],
        "product_count": (counts or {}).get(c.id, 0),
    }


def user_out(u: User) -> dict:
    return {
        "id": u.id,
        "name": u.name,
        "email": u.email,
        "phone": u.phone,
        "role": u.role_name,
        "marketing_opt_in": u.marketing_opt_in,
        "created_at": u.created_at.isoformat(),
    }


def address_out(a: Address) -> dict:
    return {k: getattr(a, k) for k in ("id", "label", "full_name", "phone", "line1", "line2", "city", "state", "pincode", "is_default")}


def order_out(o: Order, admin: bool = False) -> dict:
    d = {
        "id": o.id,
        "order_number": o.order_number,
        "status": o.status,
        "payment_status": o.payment_status,
        "subtotal": money(o.subtotal),
        "discount": money(o.discount),
        "shipping_fee": money(o.shipping_fee),
        "gst_amount": money(o.gst_amount),
        "total": money(o.total),
        "coupon_code": o.coupon_code,
        "items": [
            {
                "product_slug": i.product_slug,
                "name": i.product_name,
                "sku": i.sku,
                "unit_price": money(i.unit_price),
                "quantity": i.quantity,
                "line_total": money(i.line_total),
            }
            for i in o.items
        ],
        "shipping_address": o.shipping_address,
        "email": o.email,
        "phone": o.phone,
        "carrier": o.shipping.carrier if o.shipping else None,
        "tracking_number": o.shipping.tracking_number if o.shipping else None,
        "tracking_url": o.shipping.tracking_url if o.shipping else None,
        "created_at": o.created_at.isoformat(),
        "history": [{"status": h.status, "note": h.note, "created_at": h.created_at.isoformat()} for h in o.history],
    }
    if admin:
        d["customer"] = {"id": o.user.id, "name": o.user.name} if o.user else None
        d["stock_issue"] = o.stock_issue
        d["payments"] = [
            {
                "provider_order_id": p.provider_order_id,
                "provider_payment_id": p.provider_payment_id,
                "amount": p.amount_paise / 100,
                "status": p.status,
                "method": p.method,
                "verified_at": p.verified_at.isoformat() if p.verified_at else None,
                "failure_reason": p.failure_reason,
            }
            for p in o.payments
        ]
    return d


def review_out(r: Review) -> dict:
    first = r.user.name.split()[0] if r.user and r.user.name else "Customer"
    return {
        "id": r.id,
        "rating": r.rating,
        "title": r.title,
        "body": r.body,
        "author": first,
        "verified_purchase": r.verified_purchase,
        "created_at": r.created_at.isoformat(),
    }
