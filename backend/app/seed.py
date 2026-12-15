"""Seed roles, the first admin, and the SAMPLE catalogue from database/seed/catalog.json.

Run:  python -m app.seed            (idempotent: skips rows that already exist)
      python -m app.seed --reset    (development only: wipes sample products first)
"""
import json
import sys
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

from sqlalchemy import select

from app.core.config import BASE_DIR, get_settings
from app.core.security import hash_password
from app.db import SessionLocal
from app.models import Brand, Category, Coupon, Inventory, InventoryMovement, Product, ProductImage, ProductSpecification, Role, User
from app.services.store_settings import put_setting

CATALOG = Path(BASE_DIR).parent / "database" / "seed" / "catalog.json"


def run(reset: bool = False) -> None:
    s = get_settings()
    data = json.loads(CATALOG.read_text(encoding="utf-8"))
    db = SessionLocal()
    try:
        if reset:
            if s.is_production:
                sys.exit("--reset is disabled in production.")
            for p in db.scalars(select(Product).where(Product.is_sample.is_(True))).unique():
                db.delete(p)
            db.flush()

        roles = {}
        for name in ("customer", "admin"):
            roles[name] = db.scalar(select(Role).where(Role.name == name)) or Role(name=name)
            db.add(roles[name])
        db.flush()

        if s.admin_email and s.admin_password:
            if not db.scalar(select(User).where(User.email == s.admin_email.lower())):
                db.add(User(name="Store Admin", email=s.admin_email.lower(), password_hash=hash_password(s.admin_password), role=roles["admin"]))
                print(f"Created admin {s.admin_email}")
        else:
            print("ADMIN_EMAIL / ADMIN_PASSWORD not set in backend/.env: no admin user created.")

        brands = {}
        for b in data["brands"]:
            brands[b["slug"]] = db.scalar(select(Brand).where(Brand.slug == b["slug"])) or Brand(**b)
            db.add(brands[b["slug"]])

        cats: dict[str, Category] = {}
        for i, c in enumerate(data["categories"]):
            parent = db.scalar(select(Category).where(Category.slug == c["slug"]))
            if not parent:
                parent = Category(slug=c["slug"], name=c["name"], description=c["description"], icon=c["icon"], sort_order=i)
                db.add(parent)
                db.flush()
            cats[c["slug"]] = parent
            for j, sc in enumerate(c["subcategories"]):
                child = db.scalar(select(Category).where(Category.slug == sc["slug"]))
                if not child:
                    child = Category(slug=sc["slug"], name=sc["name"], parent_id=parent.id, sort_order=j)
                    db.add(child)
                cats[sc["slug"]] = child
        db.flush()

        base = datetime(2026, 11, 1, tzinfo=timezone.utc)
        created = 0
        photos_added = 0
        for i, p in enumerate(data["products"]):
            existing = db.scalar(select(Product).where(Product.slug == p["slug"]))
            if existing:
                # add catalogue photos to products seeded before photos existed (never replaces admin uploads)
                if p.get("images") and not existing.images:
                    for k, img in enumerate(p["images"]):
                        existing.images.append(ProductImage(url=img["url"], alt=img["alt"], sort_order=k))
                    photos_added += 1
                continue
            prod = Product(
                slug=p["slug"], sku=p["sku"], name=p["name"], model=p["model"],
                brand=brands[p["brand"]], category=cats[p["category"]], subcategory=cats.get(p["subcategory"]),
                price=Decimal(str(p["price"])), mrp=Decimal(str(p["mrp"])), image_kind=p["image_kind"],
                short_description=p["short_description"], description=p["description"],
                is_new=p["flags"]["new"], is_featured=p["flags"]["featured"], is_staff_pick=p["flags"]["staff_pick"],
                popularity=p["popularity"], is_sample=True, tags=p["tags"], compatible=p["compatible"], pinout=p["pinout"],
                created_at=base + timedelta(days=30 if p["flags"]["new"] else i),
            )
            prod.specs = [ProductSpecification(group=x["group"], label=x["label"], value=x["value"], sort_order=k) for k, x in enumerate(p["specs"])]
            prod.inventory = Inventory(quantity=p["stock"], low_stock_threshold=15)
            prod.images = [ProductImage(url=img["url"], alt=img["alt"], sort_order=k) for k, img in enumerate(p.get("images", []))]
            db.add(prod)
            db.flush()
            db.add(InventoryMovement(product_id=prod.id, change=p["stock"], quantity_after=p["stock"], reason="seed", note="Sample stock"))
            created += 1

        for c in data["coupons"]:
            if not db.scalar(select(Coupon).where(Coupon.code == c["code"])):
                db.add(Coupon(code=c["code"], description=c["description"], type=c["type"], value=Decimal(str(c["value"])),
                              min_order=Decimal(str(c["min_order"])), max_discount=Decimal(str(c["max_discount"])) if c["max_discount"] else None))

        put_setting(db, "shipping", {"flat_rate": data["shipping"]["flat_rate"], "free_above": data["shipping"]["free_above"]})
        put_setting(db, "tax", data["tax"])
        db.commit()
        print(f"Seed complete: {created} sample products added, photos added to {photos_added} existing products.")
    finally:
        db.close()


if __name__ == "__main__":
    run(reset="--reset" in sys.argv)
