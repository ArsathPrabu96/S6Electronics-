from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import current_user
from app.models import Address, Cart, CartItem, Order, Product, User, Wishlist, WishlistItem
from app.schemas import AddressIn, CartSyncIn, ProfileIn, WishlistSyncIn
from app.serializers import address_out, order_out, user_out

router = APIRouter(prefix="/account", tags=["account"])


@router.put("/profile")
def update_profile(data: ProfileIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    user.name, user.phone, user.marketing_opt_in = data.name, data.phone, data.marketing_opt_in
    db.commit()
    return user_out(user)


@router.get("/addresses")
def list_addresses(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Address).where(Address.user_id == user.id).order_by(Address.is_default.desc(), Address.id))
    return [address_out(a) for a in rows]


def _own_address(db: Session, user: User, address_id: int) -> Address:
    a = db.get(Address, address_id)
    if not a or a.user_id != user.id:  # never reveal other users' records
        raise HTTPException(404, "Address not found.")
    return a


def _set_default(db: Session, user: User, address: Address) -> None:
    db.execute(update(Address).where(Address.user_id == user.id, Address.id != address.id).values(is_default=False))
    address.is_default = True


@router.post("/addresses", status_code=201)
def add_address(data: AddressIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if db.query(Address).filter(Address.user_id == user.id).count() >= 10:
        raise HTTPException(400, "You can save up to 10 addresses. Remove one first.")
    a = Address(user_id=user.id, **data.model_dump())
    db.add(a)
    db.flush()
    if data.is_default or db.query(Address).filter(Address.user_id == user.id).count() == 1:
        _set_default(db, user, a)
    db.commit()
    return address_out(a)


@router.put("/addresses/{address_id}")
def edit_address(address_id: int, data: AddressIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    a = _own_address(db, user, address_id)
    for k, v in data.model_dump().items():
        setattr(a, k, v)
    if data.is_default:
        _set_default(db, user, a)
    db.commit()
    return address_out(a)


@router.delete("/addresses/{address_id}", status_code=204)
def delete_address(address_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_own_address(db, user, address_id))
    db.commit()


# ---- cart & wishlist persistence for signed-in users ----
def _products_by_slug(db: Session, slugs: list[str]) -> dict[str, Product]:
    return {p.slug: p for p in db.scalars(select(Product).where(Product.slug.in_(slugs), Product.is_active.is_(True)))}


@router.get("/cart")
def get_cart(user: User = Depends(current_user), db: Session = Depends(get_db)):
    cart = db.scalar(select(Cart).where(Cart.user_id == user.id))
    return {"lines": [{"slug": i.product.slug, "qty": i.quantity} for i in (cart.items if cart else []) if i.product.is_active]}


@router.put("/cart")
def put_cart(data: CartSyncIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    cart = db.scalar(select(Cart).where(Cart.user_id == user.id)) or Cart(user_id=user.id)
    db.add(cart)
    products = _products_by_slug(db, [l.slug for l in data.lines])
    cart.items.clear()
    db.flush()
    seen = set()
    for l in data.lines:
        p = products.get(l.slug)
        if p and p.id not in seen:
            seen.add(p.id)
            cart.items.append(CartItem(product_id=p.id, quantity=l.qty))
    db.commit()
    return {"lines": [{"slug": s, "qty": l.qty} for l in data.lines if (s := l.slug) in products]}


@router.get("/wishlist")
def get_wishlist(user: User = Depends(current_user), db: Session = Depends(get_db)):
    wl = db.scalar(select(Wishlist).where(Wishlist.user_id == user.id))
    return {"slugs": [i.product.slug for i in (wl.items if wl else []) if i.product.is_active]}


@router.put("/wishlist")
def put_wishlist(data: WishlistSyncIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    wl = db.scalar(select(Wishlist).where(Wishlist.user_id == user.id)) or Wishlist(user_id=user.id)
    db.add(wl)
    products = _products_by_slug(db, data.slugs)
    wl.items.clear()
    db.flush()
    for slug in dict.fromkeys(data.slugs):
        if slug in products:
            wl.items.append(WishlistItem(product_id=products[slug].id))
    db.commit()
    return {"slugs": [s for s in dict.fromkeys(data.slugs) if s in products]}


# ---- orders ----
@router.get("/orders")
def my_orders(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Order).where(Order.user_id == user.id).order_by(Order.created_at.desc()).limit(100)).unique()
    return [order_out(o) for o in rows]


@router.get("/orders/{order_number}")
def my_order(order_number: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    o = db.scalar(select(Order).where(Order.order_number == order_number, Order.user_id == user.id))
    if not o:
        raise HTTPException(404, "Order not found.")
    return order_out(o)
