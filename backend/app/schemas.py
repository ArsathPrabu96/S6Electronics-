"""Request validation schemas. Responses are built by app.serializers."""
import re
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator

MOBILE_RE = re.compile(r"^[6-9]\d{9}$")
PINCODE_RE = re.compile(r"^[1-9]\d{5}$")
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def _clean(v: str) -> str:
    # strip control characters; output is escaped by React, but keep the DB tidy
    return re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", v).strip()


class Clean(BaseModel):
    @field_validator("*", mode="before")
    @classmethod
    def _strip(cls, v, info):
        if isinstance(v, str) and "password" not in (info.field_name or ""):
            return _clean(v)
        return v


def _mobile(v: str) -> str:
    v = re.sub(r"[\s-]", "", v).removeprefix("+91")
    if not MOBILE_RE.match(v):
        raise ValueError("Enter a valid 10-digit Indian mobile number.")
    return v


def _password(v: str) -> str:
    if len(v) < 8 or not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
        raise ValueError("Use at least 8 characters with letters and numbers.")
    return v


class RegisterIn(Clean):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str
    password: str = Field(max_length=128)

    @field_validator("phone")
    @classmethod
    def v_p_phone(cls, v):
        return _mobile(v)
    @field_validator("password")
    @classmethod
    def v_pw_password(cls, v):
        return _password(v)


class LoginIn(BaseModel):
    # lookup only: accept any well-formed address (e.g. the dev admin on a .local domain)
    email: str = Field(min_length=3, max_length=254, pattern=r"^[^@\s]+@[^@\s]+$")
    password: str = Field(min_length=1, max_length=128)


class ForgotIn(BaseModel):
    email: EmailStr


class ResetIn(BaseModel):
    token: str = Field(min_length=20, max_length=200)
    password: str = Field(max_length=128)
    @field_validator("password")
    @classmethod
    def v_pw_password(cls, v):
        return _password(v)


class ChangePasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(max_length=128)
    @field_validator("new_password")
    @classmethod
    def v_pw_new_password(cls, v):
        return _password(v)


class ProfileIn(Clean):
    name: str = Field(min_length=2, max_length=120)
    phone: str
    marketing_opt_in: bool = False
    @field_validator("phone")
    @classmethod
    def v_p_phone(cls, v):
        return _mobile(v)


class AddressIn(Clean):
    label: str = Field(default="Home", max_length=40)
    full_name: str = Field(min_length=2, max_length=120)
    phone: str
    line1: str = Field(min_length=3, max_length=200)
    line2: str = Field(default="", max_length=200)
    city: str = Field(min_length=2, max_length=80)
    state: str = Field(min_length=2, max_length=80)
    pincode: str
    is_default: bool = False

    @field_validator("phone")
    @classmethod
    def v_p_phone(cls, v):
        return _mobile(v)

    @field_validator("pincode")
    @classmethod
    def _pin(cls, v: str) -> str:
        if not PINCODE_RE.match(v):
            raise ValueError("Enter a valid 6-digit PIN code.")
        return v


class LineIn(BaseModel):
    slug: str = Field(max_length=160)
    qty: int = Field(ge=1, le=50)


class CartSyncIn(BaseModel):
    lines: list[LineIn] = Field(max_length=100)


class WishlistSyncIn(BaseModel):
    slugs: list[str] = Field(max_length=200)


class QuoteIn(BaseModel):
    lines: list[LineIn] = Field(min_length=1, max_length=100)
    coupon_code: str | None = Field(default=None, max_length=30)


class CheckoutIn(QuoteIn):
    email: EmailStr
    phone: str
    address: AddressIn
    save_address: bool = False
    @field_validator("phone")
    @classmethod
    def v_p_phone(cls, v):
        return _mobile(v)


class VerifyPaymentIn(BaseModel):
    razorpay_order_id: str = Field(max_length=64)
    razorpay_payment_id: str = Field(max_length=64)
    razorpay_signature: str = Field(max_length=128)


class ReviewIn(Clean):
    rating: int = Field(ge=1, le=5)
    title: str = Field(min_length=3, max_length=120)
    body: str = Field(min_length=10, max_length=2000)


class NewsletterIn(BaseModel):
    email: EmailStr


class ContactIn(Clean):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(default="", max_length=15)
    subject: str = Field(max_length=80)
    message: str = Field(min_length=10, max_length=3000)


class TrackIn(BaseModel):
    order_number: str = Field(max_length=20)
    email: EmailStr


# ---------- admin ----------
class SpecIn(Clean):
    group: str = Field(default="General", max_length=60)
    label: str = Field(min_length=1, max_length=80)
    value: str = Field(min_length=1, max_length=300)


class PinIn(Clean):
    pin: str = Field(max_length=40)
    function: str = Field(max_length=200)


class ProductIn(Clean):
    name: str = Field(min_length=3, max_length=200)
    slug: str = Field(min_length=3, max_length=160)
    sku: str = Field(min_length=3, max_length=40)
    model: str = Field(default="", max_length=80)
    brand_slug: str
    category_slug: str
    subcategory_slug: str | None = None
    price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    mrp: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    stock: int | None = Field(default=None, ge=0)
    low_stock_threshold: int = Field(default=15, ge=0)
    image_kind: str = Field(default="board-esp32", max_length=40)
    short_description: str = Field(default="", max_length=300)
    description: str = Field(default="", max_length=10000)
    is_new: bool = False
    is_featured: bool = False
    is_staff_pick: bool = False
    is_active: bool = True
    popularity: int = Field(default=0, ge=0, le=1000)
    tags: list[str] = Field(default_factory=list, max_length=30)
    compatible: list[str] = Field(default_factory=list, max_length=30)
    specs: list[SpecIn] = Field(default_factory=list, max_length=80)
    pinout: list[PinIn] = Field(default_factory=list, max_length=80)

    @field_validator("slug")
    @classmethod
    def _slug(cls, v: str) -> str:
        if not SLUG_RE.match(v):
            raise ValueError("Slug may contain lowercase letters, numbers and hyphens only.")
        return v

    @field_validator("mrp")
    @classmethod
    def _mrp(cls, v, info):
        price = info.data.get("price")
        if price is not None and v < price:
            raise ValueError("MRP can't be lower than the selling price.")
        return v


class CategoryIn(Clean):
    name: str = Field(min_length=2, max_length=120)
    slug: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=500)
    icon: str = Field(default="cpu", max_length=40)
    parent_slug: str | None = None
    sort_order: int = 0
    is_active: bool = True

    @field_validator("slug")
    @classmethod
    def _slug(cls, v: str) -> str:
        if not SLUG_RE.match(v):
            raise ValueError("Slug may contain lowercase letters, numbers and hyphens only.")
        return v


class BrandIn(Clean):
    name: str = Field(min_length=1, max_length=120)
    slug: str = Field(min_length=1, max_length=80)


class StockAdjustIn(Clean):
    change: int = Field(ge=-100000, le=100000)
    reason: Literal["restock", "adjustment", "return", "damaged"] = "adjustment"
    note: str = Field(default="", max_length=300)
    low_stock_threshold: int | None = Field(default=None, ge=0)


OrderStatus = Literal["pending_payment", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"]


class OrderStatusIn(Clean):
    status: OrderStatus
    note: str = Field(default="", max_length=300)


class ShippingIn(Clean):
    carrier: str = Field(min_length=2, max_length=60)
    tracking_number: str = Field(min_length=3, max_length=80)
    tracking_url: str = Field(default="", max_length=300)
    mark_shipped: bool = True


class CouponIn(Clean):
    code: str = Field(min_length=3, max_length=30, pattern=r"^[A-Z0-9_-]+$")
    description: str = Field(default="", max_length=200)
    type: Literal["percent", "flat"]
    value: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    min_order: Decimal = Field(default=Decimal(0), ge=0)
    max_discount: Decimal | None = Field(default=None, gt=0)
    is_active: bool = True
    usage_limit: int | None = Field(default=None, ge=1)

    @field_validator("value")
    @classmethod
    def _pct(cls, v, info):
        if info.data.get("type") == "percent" and v > 90:
            raise ValueError("Percent discounts can't exceed 90%.")
        return v


class BannerIn(Clean):
    title: str = Field(min_length=2, max_length=120)
    subtitle: str = Field(default="", max_length=300)
    image_url: str | None = Field(default=None, max_length=300)
    link_url: str = Field(default="/offers", max_length=300)
    placement: str = Field(default="home", max_length=30)
    is_active: bool = True
    sort_order: int = 0

    @field_validator("link_url")
    @classmethod
    def _internal(cls, v: str) -> str:
        if not (v.startswith("/") and not v.startswith("//")):
            raise ValueError("Use a link within the store, starting with /.")
        return v


class SettingsIn(BaseModel):
    store: dict | None = None
    shipping: dict | None = None
    tax: dict | None = None
