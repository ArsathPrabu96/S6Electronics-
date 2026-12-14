from datetime import datetime, timezone
from xml.sax.saxutils import escape

from fastapi import APIRouter, Depends
from fastapi.responses import PlainTextResponse, Response
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.ratelimit import rate_limit
from app.db import get_db
from app.models import Banner, Category, ContactMessage, NewsletterSubscriber, Product
from app.schemas import ContactIn, NewsletterIn

router = APIRouter(tags=["public"])

STATIC_PATHS = [
    "/", "/shop", "/categories", "/new-arrivals", "/best-sellers", "/offers", "/about", "/contact", "/faq",
    "/shipping-policy", "/returns", "/privacy", "/terms",
]


@router.post("/newsletter/subscribe", dependencies=[Depends(rate_limit("newsletter", 5, 600))])
def subscribe(data: NewsletterIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    sub = db.scalar(select(NewsletterSubscriber).where(NewsletterSubscriber.email == email))
    if sub:
        sub.is_active = True
    else:
        db.add(NewsletterSubscriber(email=email))
    db.commit()
    return {"message": "Subscribed."}


@router.post("/contact", status_code=201, dependencies=[Depends(rate_limit("contact", 5, 600))])
def contact(data: ContactIn, db: Session = Depends(get_db)):
    db.add(ContactMessage(**data.model_dump()))
    db.commit()
    return {"message": "Message received."}


@router.get("/banners")
def banners(placement: str = "home", db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    rows = db.scalars(
        select(Banner)
        .where(
            Banner.is_active.is_(True),
            Banner.placement == placement,
            or_(Banner.starts_at.is_(None), Banner.starts_at <= now),
            or_(Banner.ends_at.is_(None), Banner.ends_at >= now),
        )
        .order_by(Banner.sort_order)
    )
    return [{"id": b.id, "title": b.title, "subtitle": b.subtitle, "image_url": b.image_url, "link_url": b.link_url} for b in rows]


@router.get("/sitemap.xml", include_in_schema=False)
def sitemap(db: Session = Depends(get_db)):
    base = get_settings().frontend_url.rstrip("/")
    urls = [(base + p, None) for p in STATIC_PATHS]
    for c in db.scalars(select(Category).where(Category.parent_id.is_(None), Category.is_active.is_(True))):
        urls.append((f"{base}/category/{c.slug}", c.updated_at))
    for p in db.scalars(select(Product).where(Product.is_active.is_(True))).unique():
        urls.append((f"{base}/product/{p.slug}", p.updated_at))
    body = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, mod in urls:
        body.append(f"<url><loc>{escape(loc)}</loc>" + (f"<lastmod>{mod.date().isoformat()}</lastmod>" if mod else "") + "</url>")
    body.append("</urlset>")
    return Response("\n".join(body), media_type="application/xml")


@router.get("/robots.txt", include_in_schema=False)
def robots():
    base = get_settings().frontend_url.rstrip("/")
    return PlainTextResponse(
        "User-agent: *\nDisallow: /admin\nDisallow: /account\nDisallow: /checkout\nDisallow: /cart\n"
        f"Sitemap: {base}/sitemap.xml\n"
    )
