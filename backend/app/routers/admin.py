"""Admin API. The router-level dependency enforces the admin role on every route."""
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db import get_db
from app.deps import require_admin
from app.models import (
    Banner,
    Brand,
    Category,
    ContactMessage,
    Coupon,
    Inventory,
    InventoryMovement,
    NewsletterSubscriber,
    Order,
    OrderItem,
    Product,
    ProductImage,
    ProductSpecification,
    Review,
    Role,
    Shipping,
    User,
)
from app.schemas import BannerIn, BrandIn, CategoryIn, CouponIn, OrderStatusIn, ProductIn, SettingsIn, ShippingIn, StockAdjustIn
from app.serializers import admin_product_out, category_out, money, order_out, user_out
from app.services.orders import add_history, adjust_stock
from app.services.store_settings import get_setting, put_setting
from app.services.uploads import delete_media, save_image, save_pdf

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])

PAID = ("paid", "processing", "shipped", "delivered")


def _page(stmt, db: Session, page: int, size: int):
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
    rows = db.scalars(stmt.offset((page - 1) * size).limit(size)).unique().all()
    return rows, total


# ---------------- overview & analytics ----------------
@router.get("/overview")
def overview(db: Session = Depends(get_db)):
    revenue = db.scalar(select(func.coalesce(func.sum(Order.total), 0)).where(Order.payment_status == "paid"))
    low = db.scalars(
        select(Product).join(Inventory).where(Product.is_active.is_(True), Inventory.quantity <= Inventory.low_stock_threshold).order_by(Inventory.quantity)
    ).unique().all()
    customer_role = db.scalar(select(Role.id).where(Role.name == "customer"))
    recent = db.scalars(select(Order).order_by(Order.created_at.desc()).limit(6)).unique().all()
    return {
        "total_revenue": money(revenue),
        "total_orders": db.scalar(select(func.count(Order.id)).where(Order.payment_status == "paid")),
        "total_products": db.scalar(select(func.count(Product.id)).where(Product.is_active.is_(True))),
        "total_customers": db.scalar(select(func.count(User.id)).where(User.role_id == customer_role)),
        "pending_orders": db.scalar(select(func.count(Order.id)).where(Order.status.in_(("paid", "processing")))),
        "awaiting_payment": db.scalar(select(func.count(Order.id)).where(Order.status == "pending_payment")),
        "unread_messages": db.scalar(select(func.count(ContactMessage.id)).where(ContactMessage.is_read.is_(False))),
        "pending_reviews": db.scalar(select(func.count(Review.id)).where(Review.is_approved.is_(False))),
        "low_stock": [
            {"slug": p.slug, "name": p.name, "sku": p.sku, "quantity": p.inventory.quantity, "threshold": p.inventory.low_stock_threshold} for p in low
        ],
        "recent_orders": [
            {"order_number": o.order_number, "total": money(o.total), "status": o.status, "created_at": o.created_at.isoformat(), "email": o.email}
            for o in recent
        ],
    }


def _month_key(d: datetime) -> str:
    return f"{d.year}-{d.month:02d}"


@router.get("/analytics")
def analytics(months: int = Query(12, ge=1, le=36), db: Session = Depends(get_db)):
    since = (datetime.now(timezone.utc).replace(day=1) - timedelta(days=31 * (months - 1))).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    keys: list[str] = []
    d = since
    for _ in range(months):
        keys.append(_month_key(d))
        d = (d + timedelta(days=32)).replace(day=1)

    # aggregate in Python: portable across SQLite (dev) and PostgreSQL
    sales = {k: {"month": k, "revenue": 0.0, "orders": 0, "customers": 0} for k in keys}
    for created, total in db.execute(select(Order.created_at, Order.total).where(Order.payment_status == "paid", Order.created_at >= since)):
        k = _month_key(created)
        if k in sales:
            sales[k]["revenue"] += float(total)
            sales[k]["orders"] += 1
    customer_role = db.scalar(select(Role.id).where(Role.name == "customer"))
    for (created,) in db.execute(select(User.created_at).where(User.role_id == customer_role, User.created_at >= since)):
        k = _month_key(created)
        if k in sales:
            sales[k]["customers"] += 1

    best = db.execute(
        select(OrderItem.product_name, OrderItem.sku, func.sum(OrderItem.quantity).label("qty"), func.sum(OrderItem.line_total).label("revenue"))
        .join(Order, Order.id == OrderItem.order_id)
        .where(Order.payment_status == "paid")
        .group_by(OrderItem.product_name, OrderItem.sku)
        .order_by(func.sum(OrderItem.quantity).desc())
        .limit(10)
    ).all()
    return {
        "monthly": list(sales.values()),
        "best_sellers": [{"name": n, "sku": s, "quantity": int(q), "revenue": money(r)} for n, s, q, r in best],
    }


# ---------------- products ----------------
@router.get("/products")
def list_products(
    db: Session = Depends(get_db),
    q: str | None = Query(None, max_length=100),
    category: str | None = None,
    stock: str | None = Query(None, pattern="^(low|out)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    stmt = select(Product).join(Product.inventory, isouter=True)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(Product.name).like(like), func.lower(Product.sku).like(like), func.lower(Product.model).like(like)))
    if category:
        stmt = stmt.where(Product.category.has(Category.slug == category))
    if stock == "low":
        stmt = stmt.where(Inventory.quantity <= Inventory.low_stock_threshold, Inventory.quantity > 0)
    elif stock == "out":
        stmt = stmt.where(or_(Inventory.quantity <= 0, Inventory.id.is_(None)))
    rows, total = _page(stmt.order_by(Product.updated_at.desc()), db, page, page_size)
    return {"items": [admin_product_out(p) for p in rows], "total": total, "page": page, "page_size": page_size}


@router.get("/products/{product_id}")
def get_product(product_id: int, db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(404, "Product not found.")
    return admin_product_out(p)


def _apply_product(db: Session, p: Product, data: ProductIn) -> None:
    brand = db.scalar(select(Brand).where(Brand.slug == data.brand_slug))
    cat = db.scalar(select(Category).where(Category.slug == data.category_slug, Category.parent_id.is_(None)))
    if not brand or not cat:
        raise HTTPException(422, "Choose a valid brand and category.")
    sub = None
    if data.subcategory_slug:
        sub = db.scalar(select(Category).where(Category.slug == data.subcategory_slug, Category.parent_id == cat.id))
        if not sub:
            raise HTTPException(422, "That subcategory doesn't belong to the chosen category.")
    for f in ("name", "slug", "model", "price", "mrp", "image_kind", "short_description", "description", "is_new", "is_featured", "is_staff_pick", "is_active", "popularity", "tags", "compatible"):
        setattr(p, f, getattr(data, f))
    p.sku = data.sku.upper()
    p.brand, p.category, p.subcategory = brand, cat, sub
    p.pinout = [x.model_dump() for x in data.pinout]
    p.specs.clear()
    for i, s in enumerate(data.specs):
        p.specs.append(ProductSpecification(group=s.group, label=s.label, value=s.value, sort_order=i))


@router.post("/products", status_code=201)
def create_product(data: ProductIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    p = Product()
    _apply_product(db, p, data)
    p.inventory = Inventory(quantity=0, low_stock_threshold=data.low_stock_threshold)
    db.add(p)
    try:
        db.flush()
        if data.stock:
            adjust_stock(db, p.id, data.stock, "restock", "Initial stock", admin.id)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "A product with this slug or SKU already exists.")
    return admin_product_out(p)


@router.put("/products/{product_id}")
def update_product(product_id: int, data: ProductIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(404, "Product not found.")
    _apply_product(db, p, data)
    if p.inventory:
        p.inventory.low_stock_threshold = data.low_stock_threshold
    try:
        if data.stock is not None and p.inventory and data.stock != p.inventory.quantity:
            adjust_stock(db, p.id, data.stock - p.inventory.quantity, "adjustment", "Set from product form", admin.id)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "A product with this slug or SKU already exists.")
    return admin_product_out(p)


@router.delete("/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(404, "Product not found.")
    in_orders = db.scalar(select(func.count(OrderItem.id)).where(OrderItem.product_id == p.id))
    if in_orders:
        # keep order history intact: hide instead of hard delete
        p.is_active = False
        db.commit()
        return {"deleted": False, "deactivated": True, "message": "Product has orders, so it was hidden from the store instead of deleted."}
    for img in p.images:
        delete_media(img.url)
    delete_media(p.datasheet_url)
    db.delete(p)
    db.commit()
    return {"deleted": True}


@router.post("/products/{product_id}/images", status_code=201)
async def upload_image(product_id: int, file: UploadFile = File(...), alt: str = Form(""), db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(404, "Product not found.")
    if len(p.images) >= 8:
        raise HTTPException(400, "A product can have up to 8 images.")
    url = await save_image(file)
    p.images.append(ProductImage(url=url, alt=alt[:200] or p.name, sort_order=len(p.images)))
    db.commit()
    return admin_product_out(p)


@router.delete("/products/{product_id}/images/{image_id}")
def delete_image(product_id: int, image_id: int, db: Session = Depends(get_db)):
    img = db.get(ProductImage, image_id)
    if not img or img.product_id != product_id:
        raise HTTPException(404, "Image not found.")
    delete_media(img.url)
    db.delete(img)
    db.commit()
    return admin_product_out(db.get(Product, product_id))


@router.post("/products/{product_id}/datasheet")
async def upload_datasheet(product_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(404, "Product not found.")
    url = await save_pdf(file)
    delete_media(p.datasheet_url)
    p.datasheet_url = url
    db.commit()
    return admin_product_out(p)


# ---------------- categories & brands ----------------
@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    counts = dict(db.execute(select(Product.category_id, func.count()).group_by(Product.category_id)).all())
    cats = db.scalars(select(Category).where(Category.parent_id.is_(None)).order_by(Category.sort_order))
    out = []
    for c in cats:
        d = category_out(c, counts)
        d["subcategories"] = [{"id": s.id, "slug": s.slug, "name": s.name, "is_active": s.is_active} for s in c.children]
        out.append(d)
    return out


def _parent(db: Session, slug: str | None) -> Category | None:
    if not slug:
        return None
    p = db.scalar(select(Category).where(Category.slug == slug, Category.parent_id.is_(None)))
    if not p:
        raise HTTPException(422, "Parent category not found.")
    return p


@router.post("/categories", status_code=201)
def create_category(data: CategoryIn, db: Session = Depends(get_db)):
    parent = _parent(db, data.parent_slug)
    c = Category(name=data.name, slug=data.slug, description=data.description, icon=data.icon, sort_order=data.sort_order, is_active=data.is_active, parent_id=parent.id if parent else None)
    db.add(c)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "A category with this slug already exists.")
    return {"id": c.id, "slug": c.slug}


@router.put("/categories/{category_id}")
def update_category(category_id: int, data: CategoryIn, db: Session = Depends(get_db)):
    c = db.get(Category, category_id)
    if not c:
        raise HTTPException(404, "Category not found.")
    parent = _parent(db, data.parent_slug)
    if parent and (parent.id == c.id or c.children):
        raise HTTPException(422, "Categories with subcategories can't be moved under another category.")
    for f in ("name", "slug", "description", "icon", "sort_order", "is_active"):
        setattr(c, f, getattr(data, f))
    c.parent_id = parent.id if parent else None
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "A category with this slug already exists.")
    return {"id": c.id, "slug": c.slug}


@router.delete("/categories/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    c = db.get(Category, category_id)
    if not c:
        raise HTTPException(404, "Category not found.")
    used = db.scalar(select(func.count(Product.id)).where(or_(Product.category_id == c.id, Product.subcategory_id == c.id)))
    if used:
        raise HTTPException(409, f"{used} products use this category. Move them first, or hide the category instead.")
    db.delete(c)
    db.commit()
    return {"deleted": True}


@router.get("/brands")
def list_brands(db: Session = Depends(get_db)):
    return [{"id": b.id, "slug": b.slug, "name": b.name} for b in db.scalars(select(Brand).order_by(Brand.name))]


@router.post("/brands", status_code=201)
def create_brand(data: BrandIn, db: Session = Depends(get_db)):
    b = Brand(name=data.name, slug=data.slug)
    db.add(b)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "That brand already exists.")
    return {"id": b.id, "slug": b.slug, "name": b.name}


# ---------------- orders ----------------
@router.get("/orders")
def list_orders(
    db: Session = Depends(get_db),
    status: str | None = None,
    q: str | None = Query(None, max_length=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    stmt = select(Order)
    if status:
        stmt = stmt.where(Order.status == status)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(Order.order_number).like(like), func.lower(Order.email).like(like), Order.phone.like(like)))
    rows, total = _page(stmt.order_by(Order.created_at.desc()), db, page, page_size)
    return {
        "items": [
            {
                "id": o.id,
                "order_number": o.order_number,
                "email": o.email,
                "customer": o.shipping_address.get("full_name"),
                "total": money(o.total),
                "status": o.status,
                "payment_status": o.payment_status,
                "item_count": sum(i.quantity for i in o.items),
                "stock_issue": o.stock_issue,
                "created_at": o.created_at.isoformat(),
            }
            for o in rows
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def _order(db: Session, order_number: str) -> Order:
    o = db.scalar(select(Order).where(Order.order_number == order_number))
    if not o:
        raise HTTPException(404, "Order not found.")
    return o


@router.get("/orders/{order_number}")
def get_order(order_number: str, db: Session = Depends(get_db)):
    return order_out(_order(db, order_number), admin=True)


# allowed manual transitions; "paid" is only set by verified payment
TRANSITIONS = {
    "pending_payment": {"cancelled"},
    "paid": {"processing", "cancelled", "refunded"},
    "processing": {"shipped", "cancelled", "refunded"},
    "shipped": {"delivered", "refunded"},
    "delivered": {"refunded"},
    "cancelled": set(),
    "refunded": set(),
}


@router.patch("/orders/{order_number}/status")
def set_status(order_number: str, data: OrderStatusIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    o = _order(db, order_number)
    if data.status not in TRANSITIONS.get(o.status, set()):
        raise HTTPException(409, f"Can't move an order from {o.status.replace('_', ' ')} to {data.status.replace('_', ' ')}.")
    # restock when a paid order is cancelled or refunded before it ships
    if data.status in ("cancelled", "refunded") and o.payment_status == "paid" and o.status in ("paid", "processing"):
        for i in o.items:
            if i.product_id:
                adjust_stock(db, i.product_id, i.quantity, "return", f"{o.order_number} {data.status}", admin.id)
    if data.status == "refunded":
        # Record only. Issue the actual refund from the Razorpay dashboard (or API) first.
        o.payment_status = "refunded"
    if data.status == "delivered" and o.shipping:
        o.shipping.delivered_at = datetime.now(timezone.utc)
    o.status = data.status
    add_history(o, data.status, data.note or None)
    db.commit()
    return order_out(o, admin=True)


@router.put("/orders/{order_number}/shipping")
def set_shipping(order_number: str, data: ShippingIn, db: Session = Depends(get_db)):
    o = _order(db, order_number)
    if o.payment_status != "paid":
        raise HTTPException(409, "Only paid orders can be shipped.")
    if not o.shipping:
        o.shipping = Shipping()
    o.shipping.carrier, o.shipping.tracking_number = data.carrier, data.tracking_number
    o.shipping.tracking_url = data.tracking_url or None
    if data.mark_shipped and o.status in ("paid", "processing"):
        o.shipping.shipped_at = datetime.now(timezone.utc)
        o.status = "shipped"
        add_history(o, "shipped", f"{data.carrier} {data.tracking_number}")
    db.commit()
    return order_out(o, admin=True)


# ---------------- customers ----------------
@router.get("/customers")
def list_customers(db: Session = Depends(get_db), q: str | None = Query(None, max_length=100), page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)):
    role = db.scalar(select(Role.id).where(Role.name == "customer"))
    stmt = select(User).where(User.role_id == role)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(or_(func.lower(User.name).like(like), func.lower(User.email).like(like), User.phone.like(like)))
    rows, total = _page(stmt.order_by(User.created_at.desc()), db, page, page_size)
    ids = [u.id for u in rows]
    stats = {
        uid: (cnt, spent)
        for uid, cnt, spent in db.execute(
            select(Order.user_id, func.count(Order.id), func.coalesce(func.sum(Order.total), 0)).where(Order.user_id.in_(ids), Order.payment_status == "paid").group_by(Order.user_id)
        )
    }
    return {
        "items": [{**user_out(u), "orders": stats.get(u.id, (0, 0))[0], "spent": money(stats.get(u.id, (0, 0))[1]), "is_active": u.is_active} for u in rows],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/customers/{user_id}")
def get_customer(user_id: int, db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(404, "Customer not found.")
    orders = db.scalars(select(Order).where(Order.user_id == u.id).order_by(Order.created_at.desc())).unique().all()
    return {
        **user_out(u),
        "is_active": u.is_active,
        "addresses": [{k: getattr(a, k) for k in ("label", "full_name", "phone", "line1", "line2", "city", "state", "pincode", "is_default")} for a in u.addresses],
        "orders": [{"order_number": o.order_number, "total": money(o.total), "status": o.status, "created_at": o.created_at.isoformat()} for o in orders],
    }


@router.patch("/customers/{user_id}/active")
def set_customer_active(user_id: int, active: bool, db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if not u or u.role_name == "admin":
        raise HTTPException(404, "Customer not found.")
    u.is_active = active
    u.token_version += 1
    db.commit()
    return {"is_active": u.is_active}


# ---------------- inventory ----------------
@router.post("/inventory/{product_id}/adjust")
def adjust(product_id: int, data: StockAdjustIn, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if not p:
        raise HTTPException(404, "Product not found.")
    if data.change:
        try:
            adjust_stock(db, p.id, data.change, data.reason, data.note, admin.id)
        except ValueError:
            raise HTTPException(409, "Stock can't go below zero.")
    if data.low_stock_threshold is not None and p.inventory:
        p.inventory.low_stock_threshold = data.low_stock_threshold
    db.commit()
    return admin_product_out(p)


@router.get("/inventory/history")
def inventory_history(product_id: int | None = None, page: int = Query(1, ge=1), page_size: int = Query(30, ge=1, le=100), db: Session = Depends(get_db)):
    stmt = select(InventoryMovement, Product.name, Product.sku).join(Product, Product.id == InventoryMovement.product_id)
    if product_id:
        stmt = stmt.where(InventoryMovement.product_id == product_id)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.execute(stmt.order_by(InventoryMovement.created_at.desc()).offset((page - 1) * page_size).limit(page_size)).all()
    return {
        "items": [
            {"id": m.id, "product": name, "sku": sku, "change": m.change, "quantity_after": m.quantity_after, "reason": m.reason, "note": m.note, "created_at": m.created_at.isoformat()}
            for m, name, sku in rows
        ],
        "total": total,
    }


# ---------------- marketing ----------------
def _coupon_out(c: Coupon) -> dict:
    return {
        "id": c.id, "code": c.code, "description": c.description, "type": c.type, "value": money(c.value), "min_order": money(c.min_order),
        "max_discount": money(c.max_discount) if c.max_discount is not None else None, "is_active": c.is_active, "usage_limit": c.usage_limit, "used_count": c.used_count,
    }


@router.get("/coupons")
def list_coupons(db: Session = Depends(get_db)):
    return [_coupon_out(c) for c in db.scalars(select(Coupon).order_by(Coupon.created_at.desc()))]


@router.post("/coupons", status_code=201)
def create_coupon(data: CouponIn, db: Session = Depends(get_db)):
    c = Coupon(**data.model_dump())
    db.add(c)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "That coupon code already exists.")
    return _coupon_out(c)


@router.put("/coupons/{coupon_id}")
def update_coupon(coupon_id: int, data: CouponIn, db: Session = Depends(get_db)):
    c = db.get(Coupon, coupon_id)
    if not c:
        raise HTTPException(404, "Coupon not found.")
    for k, v in data.model_dump().items():
        setattr(c, k, v)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "That coupon code already exists.")
    return _coupon_out(c)


@router.delete("/coupons/{coupon_id}", status_code=204)
def delete_coupon(coupon_id: int, db: Session = Depends(get_db)):
    c = db.get(Coupon, coupon_id)
    if c:
        db.delete(c)
        db.commit()


def _banner_out(b: Banner) -> dict:
    return {k: getattr(b, k) for k in ("id", "title", "subtitle", "image_url", "link_url", "placement", "is_active", "sort_order")}


@router.get("/banners")
def list_banners(db: Session = Depends(get_db)):
    return [_banner_out(b) for b in db.scalars(select(Banner).order_by(Banner.sort_order))]


@router.post("/banners", status_code=201)
def create_banner(data: BannerIn, db: Session = Depends(get_db)):
    b = Banner(**data.model_dump())
    db.add(b)
    db.commit()
    return _banner_out(b)


@router.put("/banners/{banner_id}")
def update_banner(banner_id: int, data: BannerIn, db: Session = Depends(get_db)):
    b = db.get(Banner, banner_id)
    if not b:
        raise HTTPException(404, "Banner not found.")
    for k, v in data.model_dump().items():
        setattr(b, k, v)
    db.commit()
    return _banner_out(b)


@router.delete("/banners/{banner_id}", status_code=204)
def delete_banner(banner_id: int, db: Session = Depends(get_db)):
    b = db.get(Banner, banner_id)
    if b:
        db.delete(b)
        db.commit()


@router.get("/reviews")
def list_reviews(pending: bool = True, db: Session = Depends(get_db)):
    rows = db.scalars(select(Review).where(Review.is_approved.is_(not pending)).order_by(Review.created_at.desc()).limit(100)).unique()
    out = []
    for r in rows:
        p = db.get(Product, r.product_id)
        out.append({"id": r.id, "product": p.name if p else "", "rating": r.rating, "title": r.title, "body": r.body, "author": r.user.name, "verified_purchase": r.verified_purchase, "created_at": r.created_at.isoformat()})
    return out


@router.patch("/reviews/{review_id}")
def moderate_review(review_id: int, approve: bool, db: Session = Depends(get_db)):
    r = db.get(Review, review_id)
    if not r:
        raise HTTPException(404, "Review not found.")
    if approve:
        r.is_approved = True
    else:
        db.delete(r)
    db.commit()
    return {"ok": True}


@router.get("/messages")
def messages(db: Session = Depends(get_db)):
    rows = db.scalars(select(ContactMessage).order_by(ContactMessage.created_at.desc()).limit(100))
    return [{"id": m.id, "name": m.name, "email": m.email, "phone": m.phone, "subject": m.subject, "message": m.message, "is_read": m.is_read, "created_at": m.created_at.isoformat()} for m in rows]


@router.patch("/messages/{message_id}/read")
def mark_read(message_id: int, db: Session = Depends(get_db)):
    m = db.get(ContactMessage, message_id)
    if m:
        m.is_read = True
        db.commit()
    return {"ok": True}


@router.get("/subscribers")
def subscribers(db: Session = Depends(get_db)):
    return {
        "count": db.scalar(select(func.count(NewsletterSubscriber.id)).where(NewsletterSubscriber.is_active.is_(True))),
        "items": [{"email": s.email, "created_at": s.created_at.isoformat()} for s in db.scalars(select(NewsletterSubscriber).where(NewsletterSubscriber.is_active.is_(True)).order_by(NewsletterSubscriber.created_at.desc()).limit(500))],
    }


# ---------------- settings ----------------
@router.get("/settings")
def get_settings_route(db: Session = Depends(get_db)):
    s = get_settings()
    return {
        "store": get_setting(db, "store"),
        "shipping": get_setting(db, "shipping"),
        "tax": get_setting(db, "tax"),
        # never return secrets: only whether they are configured
        "payment": {
            "provider": "Razorpay",
            "key_id": s.razorpay_key_id or None,
            "mode": "test" if s.razorpay_key_id.startswith("rzp_test_") else ("live" if s.razorpay_key_id else "not configured"),
            "secret_configured": bool(s.razorpay_key_secret),
            "webhook_configured": bool(s.razorpay_webhook_secret),
        },
    }


ALLOWED = {
    "store": {"name", "tagline", "email", "phone", "address", "gstin"},
    "shipping": {"flat_rate", "free_above"},
    "tax": {"gst_percent", "prices_include_gst"},
}


@router.put("/settings")
def put_settings(data: SettingsIn, db: Session = Depends(get_db)):
    for key in ("store", "shipping", "tax"):
        val = getattr(data, key)
        if val is None:
            continue
        clean = {k: v for k, v in val.items() if k in ALLOWED[key]}
        if key == "shipping":
            for k in ("flat_rate", "free_above"):
                if k in clean and (not isinstance(clean[k], (int, float)) or clean[k] < 0):
                    raise HTTPException(422, "Shipping amounts must be zero or more.")
        if key == "tax" and "gst_percent" in clean and not (0 <= float(clean["gst_percent"]) <= 28):
            raise HTTPException(422, "GST must be between 0 and 28%.")
        if key == "store":
            clean = {k: str(v)[:300] for k, v in clean.items()}
        put_setting(db, key, clean)
    db.commit()
    return get_settings_route(db)


