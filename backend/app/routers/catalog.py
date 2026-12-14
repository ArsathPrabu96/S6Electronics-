from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import String, and_, cast, func, or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.ratelimit import rate_limit
from app.db import get_db
from app.deps import current_user
from app.models import Brand, Category, Inventory, Order, OrderItem, Product, Review, User
from app.schemas import ReviewIn
from app.serializers import category_out, product_out, rating_map, review_out
from app.services.store_settings import get_setting

router = APIRouter(tags=["catalog"])

Sort = Literal["relevance", "price_asc", "price_desc", "newest", "best_selling", "popularity", "rating"]


@router.get("/config")
def public_config(db: Session = Depends(get_db)):
    s = get_settings()
    return {
        "shipping": get_setting(db, "shipping"),
        "tax": get_setting(db, "tax"),
        "store": get_setting(db, "store"),
        "razorpay_key_id": s.razorpay_key_id or None,  # publishable key id only
        "payments_enabled": s.razorpay_enabled,
    }


def _counts(db: Session) -> dict[int, int]:
    rows = db.execute(select(Product.category_id, func.count()).where(Product.is_active.is_(True)).group_by(Product.category_id)).all()
    return dict(rows)


@router.get("/categories")
def categories(db: Session = Depends(get_db)):
    cats = db.scalars(select(Category).where(Category.parent_id.is_(None), Category.is_active.is_(True)).order_by(Category.sort_order)).all()
    counts = _counts(db)
    return [category_out(c, counts) for c in cats]


@router.get("/categories/{slug}")
def category(slug: str, db: Session = Depends(get_db)):
    c = db.scalar(select(Category).where(Category.slug == slug, Category.parent_id.is_(None), Category.is_active.is_(True)))
    if not c:
        raise HTTPException(404, "Category not found.")
    return category_out(c, _counts(db))


@router.get("/brands")
def brands(db: Session = Depends(get_db)):
    return [{"slug": b.slug, "name": b.name} for b in db.scalars(select(Brand).order_by(Brand.name))]


def _sold_subquery():
    return (
        select(OrderItem.product_id, func.sum(OrderItem.quantity).label("sold"))
        .join(Order, Order.id == OrderItem.order_id)
        .where(Order.payment_status == "paid")
        .group_by(OrderItem.product_id)
        .subquery()
    )


@router.get("/products")
def products(
    db: Session = Depends(get_db),
    q: str | None = Query(None, max_length=100),
    category: str | None = None,
    subcategory: str | None = None,
    brand: list[str] = Query(default_factory=list),
    min_price: float | None = Query(None, ge=0),
    max_price: float | None = Query(None, ge=0),
    in_stock: bool = False,
    min_rating: float | None = Query(None, ge=0, le=5),
    min_discount: int | None = Query(None, ge=0, le=100),
    flag: Literal["new", "featured", "staff_pick", "offers"] | None = None,
    sort: Sort = "relevance",
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=60),
    slugs: list[str] = Query(default_factory=list),
):
    stmt = select(Product).join(Product.inventory, isouter=True).where(Product.is_active.is_(True))
    if slugs:
        stmt = stmt.where(Product.slug.in_(slugs[:100]))
    if q:
        # every word must match somewhere: name, SKU, model, brand or category. Bound params, no SQL injection.
        for term in q.lower().split()[:8]:
            like = f"%{term}%"
            stmt = stmt.where(
                or_(
                    func.lower(Product.name).like(like),
                    func.lower(Product.sku).like(like),
                    func.lower(Product.model).like(like),
                    Product.brand.has(func.lower(Brand.name).like(like)),
                    Product.category.has(func.lower(Category.name).like(like)),
                    func.lower(cast(Product.tags, String)).like(like),
                )
            )
    if category:
        stmt = stmt.where(Product.category.has(Category.slug == category))
    if subcategory:
        stmt = stmt.where(Product.subcategory.has(Category.slug == subcategory))
    if brand:
        stmt = stmt.where(Product.brand.has(Brand.slug.in_(brand)))
    if min_price is not None:
        stmt = stmt.where(Product.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.price <= max_price)
    if in_stock:
        stmt = stmt.where(Inventory.quantity > 0)
    discount_expr = (Product.mrp - Product.price) * 100 / Product.mrp
    if min_discount:
        stmt = stmt.where(discount_expr >= min_discount)
    if flag == "new":
        stmt = stmt.where(Product.is_new.is_(True))
    elif flag == "featured":
        stmt = stmt.where(Product.is_featured.is_(True))
    elif flag == "staff_pick":
        stmt = stmt.where(Product.is_staff_pick.is_(True))
    elif flag == "offers":
        stmt = stmt.where(discount_expr >= 25)

    rating_sq = (
        select(Review.product_id, func.avg(Review.rating).label("avg"))
        .where(Review.is_approved.is_(True))
        .group_by(Review.product_id)
        .subquery()
    )
    if min_rating:
        stmt = stmt.join(rating_sq, rating_sq.c.product_id == Product.id).where(rating_sq.c.avg >= min_rating)

    if sort == "price_asc":
        stmt = stmt.order_by(Product.price.asc(), Product.id)
    elif sort == "price_desc":
        stmt = stmt.order_by(Product.price.desc(), Product.id)
    elif sort == "newest":
        stmt = stmt.order_by(Product.is_new.desc(), Product.created_at.desc(), Product.id.desc())
    elif sort == "best_selling":
        sold = _sold_subquery()
        stmt = stmt.outerjoin(sold, sold.c.product_id == Product.id).order_by(func.coalesce(sold.c.sold, 0).desc(), Product.popularity.desc())
    elif sort == "rating":
        if not min_rating:
            stmt = stmt.outerjoin(rating_sq, rating_sq.c.product_id == Product.id)
        stmt = stmt.order_by(func.coalesce(rating_sq.c.avg, 0).desc(), Product.popularity.desc())
    else:
        stmt = stmt.order_by(Product.popularity.desc(), Product.id)

    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
    items = db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)).unique().all()
    ratings = rating_map(db, [p.id for p in items])
    return {"items": [product_out(p, ratings) for p in items], "total": total, "page": page, "page_size": page_size}


def _get_product(db: Session, slug: str) -> Product:
    p = db.scalar(select(Product).where(Product.slug == slug, Product.is_active.is_(True)))
    if not p:
        raise HTTPException(404, "Product not found.")
    return p


@router.get("/products/{slug}")
def product(slug: str, db: Session = Depends(get_db)):
    p = _get_product(db, slug)
    return product_out(p, rating_map(db, [p.id]))


@router.get("/products/{slug}/related")
def related(slug: str, limit: int = Query(4, ge=1, le=12), db: Session = Depends(get_db)):
    p = _get_product(db, slug)
    conds = [Product.category_id == p.category_id]
    if p.subcategory_id:
        conds.append(Product.subcategory_id == p.subcategory_id)
    items = db.scalars(
        select(Product).where(Product.is_active.is_(True), Product.id != p.id, or_(*conds)).order_by(Product.popularity.desc()).limit(limit)
    ).unique().all()
    ratings = rating_map(db, [x.id for x in items])
    return [product_out(x, ratings) for x in items]


@router.get("/products/{slug}/reviews")
def reviews(slug: str, db: Session = Depends(get_db)):
    p = _get_product(db, slug)
    rows = db.scalars(select(Review).where(Review.product_id == p.id, Review.is_approved.is_(True)).order_by(Review.created_at.desc()).limit(50))
    return [review_out(r) for r in rows]


@router.post("/products/{slug}/reviews", status_code=201, dependencies=[Depends(rate_limit("review", 5, 3600))])
def create_review(slug: str, data: ReviewIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    p = _get_product(db, slug)
    if db.scalar(select(Review).where(Review.product_id == p.id, Review.user_id == user.id)):
        raise HTTPException(409, "You've already reviewed this product.")
    bought = db.scalar(
        select(func.count())
        .select_from(OrderItem)
        .join(Order, Order.id == OrderItem.order_id)
        .where(and_(Order.user_id == user.id, Order.payment_status == "paid", OrderItem.product_id == p.id))
    )
    # reviews are held for moderation in the admin panel before they appear
    db.add(Review(product_id=p.id, user_id=user.id, rating=data.rating, title=data.title, body=data.body, verified_purchase=bool(bought)))
    db.commit()
    return {"message": "Thanks. Your review will appear after moderation."}
