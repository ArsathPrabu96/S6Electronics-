# SYN6 Electronics

**Powering Ideas. Building Innovation.**
An e-commerce store for electronics components, microcontrollers, sensors, IoT modules, robotics parts and tools, built for the Indian market (₹ INR).

Design file: [SYN6 Electronics – Phase 1 Storefront (Figma)](https://www.figma.com/design/UMa2Pmy3sXwwDYhpSy0Zus)

## Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| 1 · Premium frontend | Design system, homepage, categories, product pages, responsive layout, animations | **In progress** (this repo: `frontend/`) |
| 2 · Backend & database | FastAPI, PostgreSQL, SQLAlchemy, product management, customer accounts (JWT) | Planned |
| 3 · E-commerce | Server-synced cart & wishlist, checkout, Razorpay (test mode first), order tracking | Planned |
| 4 · Admin panel | Products, pricing, inventory, orders, customers, coupons, analytics | Planned |
| 5 · Launch | Domain, hosting, HTTPS, security review, testing, deployment | Planned |

## Repository layout

```
frontend/            React + TypeScript + Vite + Tailwind CSS v4 + Framer Motion
  public/products/   Product illustrations (SVG placeholders — swap for real photos)
  src/
    components/      layout/ (nav, footer, cart drawer), product/, ui/
    data/            SAMPLE catalogue (replaced by the API in Phase 2)
    hooks/           useSeo (title, meta, canonical, JSON-LD)
    lib/             formatting, search
    pages/           Home, Catalog (shop/category/search/new/best/offers), ProductDetail, Cart, Wishlist…
    store/           Cart & wishlist context (localStorage for guests)
backend/             (Phase 2) FastAPI app, models, migrations, seed scripts
```

## Run the frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
```

Requires Node.js 20+.

## What works today (Phase 1)

- Homepage sections A–K: announcement bar, sticky nav with category mega-menu and mobile drawer, animated circuit hero, categories, featured (tabbed), best sellers, new arrivals, offer banner with countdown, why SYN6, newsletter (client-side validation), footer.
- Shop / category / search / new arrivals / best sellers / offers listing with URL-synced filters (category, subcategory, brand, price, availability, rating, discount), six sort orders, grid/list view, empty states and a mobile filter sheet.
- Product detail: gallery with hover zoom, SKU/brand, INR price/MRP/discount, stock, quantity, Add to Cart, Buy Now, wishlist, share, PIN-code input, spec table, datasheet link, compatible products, Product JSON-LD.
- Search suggestions (name, SKU, brand, category) with ⌘K / Ctrl+K focus.
- Guest cart & wishlist (localStorage) with cart drawer, quantity updates and a free-shipping progress bar.
- Responsive from 360 px to desktop, reduced-motion support, skip link, keyboard-focus styles, lazy-loaded routes.

## Data honesty

All prices, stock levels, ratings and offers in `frontend/src/data` are **sample data** and are labelled as such in the UI. Spec values are summarised from public manufacturer datasheets and flagged for verification. Reviews show an empty state — no reviews are invented.

## Not yet built

Checkout, payments, accounts, order tracking and policy pages render a clear “coming in Phase N” page. Nothing pretends to place an order or take payment.
