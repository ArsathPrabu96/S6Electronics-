# SYN6 Electronics API

Base path: `/api/v1`. Interactive docs are at `/api/docs` in development only.

## Conventions

- **Auth.** Signing in sets an httpOnly, SameSite=Lax cookie named `syn6_session`, which holds a JWT. There's no bearer token to store in the browser. Changing a password or blocking a user invalidates every existing session.
- **CSRF.** Every `POST`, `PUT`, `PATCH` and `DELETE` must send the header `X-Requested-With: syn6`. The Razorpay webhook is exempt because it's verified by its signature.
- **Errors.** Errors use `{"detail": "message"}`. Validation errors use FastAPI's list form. `401` means not signed in, `403` means not allowed, `409` means a conflict (state or duplicate), and `429` means rate limited, with a `Retry-After` header.
- **Money.** Amounts are rupees as numbers, with GST included. Razorpay amounts are in paise.

## Public catalogue

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/config` | Shipping and tax settings, whether payments are on, and the Razorpay key ID (public) |
| GET | `/categories`, `/categories/{slug}` | Active categories with subcategories |
| GET | `/brands` | |
| GET | `/products` | Filters: `q`, `category`, `subcategory`, `brands`, `min_price`, `max_price`, `in_stock`, `min_discount`, `new`, `featured`, `slugs`. Sort with `sort` (`relevance`, `price_asc`, `price_desc`, `newest`, `best_selling`, `popularity`, `rating`). Page with `page` and `page_size` (max 60). |
| GET | `/products/{slug}`, `/products/{slug}/related` | |
| GET / POST | `/products/{slug}/reviews` | Posting needs a signed-in user. Reviews are held for moderation. |
| POST | `/newsletter`, `/contact` | Rate limited |
| GET | `/banners` | Active home page banners |
| GET | `/sitemap.xml`, `/robots.txt` | Served at the site root by the proxy in dev and production |

## Auth

| Method | Path |
| --- | --- |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` |
| GET | `/auth/me` |
| POST | `/auth/forgot-password` (always answers the same, so it doesn't reveal which emails exist), `/auth/reset-password`, `/auth/change-password` |

## Account (signed in)

| Method | Path |
| --- | --- |
| PUT | `/account/profile` |
| GET, POST / PUT, DELETE | `/account/addresses`, `/account/addresses/{id}` |
| GET / PUT | `/account/cart`, `/account/wishlist`: the whole list is replaced on PUT |
| GET | `/account/orders`, `/account/orders/{order_number}`: own orders only |

## Checkout

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/checkout/quote` | `{lines:[{slug,qty}], coupon_code?}` returns server totals and a `problems` list |
| POST | `/checkout/orders` | Creates an order as `pending_payment` plus a Razorpay order. Guests are allowed. |
| POST | `/checkout/verify` | `{razorpay_order_id, razorpay_payment_id, razorpay_signature}`. HMAC check, then marks paid. Idempotent. |
| POST | `/checkout/payment-failed` | Records the failure reason. Never marks anything paid. |
| POST | `/checkout/orders/{n}/retry` | New Razorpay order for an unpaid order less than 24 hours old |
| POST | `/payments/razorpay/webhook` | Checks `X-Razorpay-Signature` over the raw body and that the amount matches |
| POST | `/orders/lookup` | `{order_number, email}` in the body, used for guest tracking |

## Admin (admin role, checked by the server on every route)

`/admin/overview`, `/admin/analytics?months=`, `/admin/products` (CRUD, `POST …/images`, `DELETE …/images/{id}`, `POST …/datasheet`), `/admin/categories`, `/admin/brands`, `/admin/orders`, `/admin/orders/{n}`, `PATCH /admin/orders/{n}/status`, `PUT /admin/orders/{n}/shipping`, `/admin/customers`, `PATCH /admin/customers/{id}/active`, `POST /admin/inventory/{product_id}/adjust`, `/admin/inventory/history`, `/admin/coupons`, `/admin/banners`, `/admin/reviews`, `/admin/messages`, `/admin/subscribers`, `/admin/settings`.

Order status changes follow fixed rules:

- `pending_payment` can only move to `cancelled`.
- `paid` can move to `processing`, `cancelled` or `refunded`.
- `processing` can move to `shipped`, `cancelled` or `refunded`.
- `shipped` can move to `delivered` or `refunded`.
- `delivered` can move to `refunded`.

`paid` itself can only be set by verified payment. Recording a refund doesn't move money: issue the refund in Razorpay first.

Uploads are checked by their file content (magic bytes), not by the file name. Images can be JPEG, PNG or WebP up to 5 MB, and datasheets can be PDF.
