# SYN6 Electronics

**Powering Ideas. Building Innovation.** This is an online store for electronics components, microcontrollers, sensors, IoT modules, robotics parts and tools. It's built for India and prices everything in rupees (₹).

> **Sample data.** The 30 seeded products, their prices, stock levels and coupons are sample data, marked `is_sample` in the database. The specs are commonly published datasheet values, and each one must be checked against the manufacturer's datasheet before you sell. No reviews, ratings or sales figures are seeded. Policy pages and contact details are drafts and placeholders.

## Layout

```
ecommere/
├── frontend/          React 19 + TypeScript + Vite + Tailwind v4 storefront and admin panel
│   └── src/
│       ├── admin/     Admin panel (/admin): overview, orders, products, inventory, analytics…
│       ├── pages/     Storefront, account, auth and content pages
│       ├── components/
│       ├── context/   Cart, wishlist, auth, toast providers
│       └── services/  API client, Razorpay Checkout loader
├── backend/           FastAPI + SQLAlchemy 2 + Alembic
│   ├── app/
│   │   ├── routers/   auth, catalog, account, checkout, public, admin
│   │   ├── services/  pricing, orders, razorpay, uploads, settings
│   │   ├── models.py  Database tables
│   │   └── seed.py    Loads database/seed/catalog.json and creates the first admin
│   ├── migrations/    Alembic migrations
│   └── tests/         pytest suite
├── database/seed/     catalog.json (sample catalogue)
└── docs/              API.md, DEPLOYMENT.md
```

## Run it locally (Windows)

You need Node 20+ and Python 3.12. PostgreSQL is optional for development: without `DATABASE_URL` the API uses a local SQLite file at `backend/syn6_dev.db`.

**1. Backend** (in a terminal at `backend/`)

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env          # then fill in JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m app.seed
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The API docs are at http://127.0.0.1:8000/api/docs. They're only served in development.

**2. Frontend** (in a second terminal at `frontend/`)

```powershell
npm install
npm run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:5173. Vite forwards `/api`, `/media`, `/sitemap.xml` and `/robots.txt` to the API.

**3. Admin.** Sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `backend/.env`, then go to http://127.0.0.1:5173/admin. The server checks the admin role on every `/api/v1/admin` request; the frontend route guard only hides the UI.

## Payments (Razorpay, test mode)

Checkout stays switched off until you add keys. Until then the checkout page shows a notice instead of a pay button.

1. Create a Razorpay account and switch the dashboard to **Test mode**.
2. Under *Account & Settings → API Keys*, generate a test key. Put `RAZORPAY_KEY_ID` (starts `rzp_test_`) and `RAZORPAY_KEY_SECRET` in `backend/.env`.
3. Restart the API.
4. Optional: to test webhooks, expose the API with a tunnel and add a webhook for `payment.captured` and `payment.failed` that points at `/api/v1/payments/razorpay/webhook`. Put its secret in `RAZORPAY_WEBHOOK_SECRET`.

Here's how the payment flow works:

- The server prices the cart; the browser's totals are never trusted.
- The server creates a Razorpay order and the browser opens Razorpay Checkout.
- The server then checks the payment signature using HMAC-SHA256 with the key secret.
- Only after that check is the order marked paid and the stock reduced.
- The webhook does the same check on the raw body, and it is idempotent.
- Card and UPI details go to Razorpay only; this app never sees or stores them.

## Tests and checks

```powershell
cd backend;  .\.venv\Scripts\python.exe -m pytest -q
cd frontend; npm run build        # typecheck + production build
```

The backend tests use a throwaway database and fake Razorpay keys, and make no network calls. They cover auth, admin authorisation, CSRF, server pricing and coupons, payment and webhook signatures, the rule that an order isn't paid until it's verified, and order privacy.

## What isn't set up yet

- **Email.** The password-reset link is written to the API log in development. Connect an email provider before launch (see `docs/DEPLOYMENT.md`).
- **Real product content.** 22 of the 30 products and all ten categories use representative photos from Wikimedia Commons under free licences (credited at `/credits`, listed in `frontend/public/images/products/credits.json`). The other 8 show an illustration: IR obstacle sensor, MQ-2, OLED, NEO-6M, 830-point breadboard and soldering iron (no freely licensed photo of that exact part was found), plus the SYN6 USB cable and starter kit (own-brand, so only your own photos can show them). Before selling, upload your own photos of the actual stock, plus verified specs and datasheet PDFs, per product in Admin → Products. In the product editor, remove the representative photo once your own is uploaded.
- **Business details.** Add your store address, GSTIN, phone, and lawyer-reviewed policy pages.
- **Razorpay.** It hasn't been tested end to end in this environment because no keys were available.
