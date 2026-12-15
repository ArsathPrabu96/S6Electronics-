import { Link } from "react-router-dom";
import { ArrowUpRight, BadgeCheck, CreditCard, FileText, Headphones, IndianRupee, Truck } from "lucide-react";
import type { Category, Product } from "@/types";
import { CategoryIcon } from "@/components/layout/CategoryIcon";
import { AddToCartButton, Price, ProductCard, ProductCardSkeleton, StockBadge, WishlistButton } from "@/components/product/ProductCard";
import { ProductArt, ProductVisual } from "@/components/product/ProductArt";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { Photo } from "@/components/product/Photo";

const CATEGORY_ART: Record<string, string> = {
  microcontrollers: "board-esp8266",
  sensors: "sensor-ultrasonic",
  "electronic-modules": "module-rfid",
  "electronic-components": "component-resistor",
  "wires-connectors": "wire-jumper",
  "power-supply": "power-buck",
  "development-boards": "board-uno",
  "robotics-automation": "motor-servo",
  "diy-kits": "kit",
  "tools-accessories": "tool-meter",
};

// Wikimedia Commons photos (see /credits); categories without one keep the illustration
const CATEGORY_PHOTO: Record<string, string> = {
  microcontrollers: "esp8266.jpg",
  sensors: "ultrasonic.jpg",
  "electronic-modules": "rfid.jpg",
  "electronic-components": "components.jpg",
  "wires-connectors": "jumper.jpg",
  "power-supply": "buck.jpg",
  "development-boards": "uno.jpg",
  "robotics-automation": "servo.jpg",
  "diy-kits": "kit.jpg",
  "tools-accessories": "multimeter.jpg",
};

export function categoryPhoto(slug: string) {
  const f = CATEGORY_PHOTO[slug];
  return f ? `/images/products/${f}` : null;
}

export function categoryArt(slug: string) {
  return CATEGORY_ART[slug] ?? "board-esp32";
}

/** Section title row used between bento groups. */
export function BentoHeading({ id, title, sub, to, cta = "View all" }: { id?: string; title: string; sub?: string; to?: string; cta?: string }) {
  return (
    <div id={id} className="mb-3 flex flex-wrap items-end justify-between gap-3 px-1 md:mb-4">
      <div>
        <h2 className="text-2xl font-semibold tracking-[-0.02em] md:text-[2.1rem]">{title}</h2>
        {sub && <p className="mt-1.5 max-w-xl text-muted">{sub}</p>}
      </div>
      {to && (
        <Link to={to} className="group flex items-center gap-1 rounded-full border border-line/70 px-4 py-2 text-sm text-muted transition-colors hover:border-primary/60 hover:text-fg">
          {cta}
          <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}

/** Category tile; `size` changes the layout inside the tile, the grid decides its span. */
export function CategoryCard({ c, size = "sm" }: { c: Category; size?: "lg" | "md" | "sm" | "wide"; index?: number }) {
  const wide = size === "wide";
  return (
    <Link to={`/category/${c.slug}`} className={cn("tile group flex flex-1 p-2", wide ? "flex-row items-center" : "flex-col")}>
      <div className={cn("well relative overflow-hidden", wide ? "aspect-square w-[42%] shrink-0" : size === "lg" ? "aspect-[16/10] lg:aspect-auto lg:min-h-[220px] lg:flex-1" : "aspect-[16/10] lg:aspect-auto lg:min-h-[150px] lg:flex-1")}>
        {categoryPhoto(c.slug) ? (
          <Photo
            src={categoryPhoto(c.slug)!}
            alt=""
            sizes={size === "lg" ? "(min-width: 1024px) 640px, 100vw" : "(min-width: 1024px) 320px, 50vw"}
            className="absolute inset-0"
            imgClassName="object-cover transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.05]"
          />
        ) : (
          <ProductArt kind={categoryArt(c.slug)} className="size-full transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]" title={c.name} />
        )}
      </div>
      <div className={cn("flex flex-col px-3 pb-2", wide ? "flex-1 py-2" : "pt-3")}>
        <div className="flex items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/15 text-accent">
            <CategoryIcon name={c.icon} className="size-3.5" />
          </span>
          <h3 className={cn("font-display font-semibold", size === "lg" ? "text-xl" : "text-base")}>{c.name}</h3>
          <ArrowUpRight className="ml-auto size-4 shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden />
        </div>
        {(size === "lg" || wide || size === "md") && <p className="mt-2 line-clamp-2 text-sm text-muted">{c.description}</p>}
        {(size === "lg" || wide) && c.subcategories.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {c.subcategories.slice(0, size === "lg" ? 5 : 3).map((s) => (
              <li key={s.slug} className="rounded-full border border-line/70 px-2.5 py-0.5 text-xs text-muted">
                {s.name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Link>
  );
}

// spans for the 10-tile category mosaic (12-column grid on large screens)
const CAT_LAYOUT: { span: string; size: "lg" | "md" | "sm" | "wide" }[] = [
  { span: "col-span-12 sm:col-span-12 lg:col-span-6 lg:row-span-2", size: "lg" },
  { span: "col-span-6 lg:col-span-3", size: "sm" },
  { span: "col-span-6 lg:col-span-3", size: "sm" },
  { span: "col-span-6 lg:col-span-3", size: "sm" },
  { span: "col-span-6 lg:col-span-3", size: "sm" },
  { span: "col-span-6 md:col-span-4", size: "md" },
  { span: "col-span-6 md:col-span-4", size: "md" },
  { span: "col-span-12 md:col-span-4", size: "md" },
  { span: "col-span-12 md:col-span-6", size: "wide" },
  { span: "col-span-12 md:col-span-6", size: "wide" },
];

export function CategoryBento({ categories }: { categories: Category[] | null }) {
  return (
    <section aria-labelledby="cat-title">
      <BentoHeading id="categories" title="Shop by category" sub="From single resistors to complete robot kits." to="/categories" cta="All categories" />
      <h2 id="cat-title" className="sr-only">
        Shop by category
      </h2>
      <div className="bento">
        {(categories ?? Array.from({ length: 10 }, () => null)).map((c, i) => {
          const l = CAT_LAYOUT[i] ?? { span: "col-span-6 md:col-span-4", size: "sm" as const };
          return (
            <div key={c?.slug ?? i} className={cn("flex flex-col", l.span)}>
              {c ? <CategoryCard c={c} size={l.size} /> : <Skeleton className="h-full min-h-40 rounded-[var(--radius-panel)]" />}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Large product tile used as the anchor of a product bento. */
export function FeatureProductTile({ product, label, className }: { product: Product; label: string; className?: string }) {
  const keySpecs = product.specs.slice(0, 3);
  return (
    <article className={cn("tile flex flex-col gap-2 p-2 md:flex-row lg:flex-col", className)}>
      <Link to={`/product/${product.slug}`} className="well group relative block aspect-[4/3] overflow-hidden md:w-1/2 lg:w-auto lg:flex-1" aria-label={product.name}>
        <ProductVisual product={product} className="size-full object-contain p-6 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.05]" />
        <span className="led absolute left-4 top-4 rounded-full bg-bg/70 px-3 py-1 text-xs backdrop-blur">{label}</span>
      </Link>
      <WishlistButton slug={product.slug} name={product.name} className="absolute right-4 top-4" />
      <div className="flex flex-1 flex-col p-3 md:p-4 lg:flex-none">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-muted">{product.sku}</span>
          <StockBadge product={product} />
        </div>
        <h3 className="mt-2 text-xl font-semibold leading-tight md:text-2xl">
          <Link to={`/product/${product.slug}`} className="hover:text-accent">
            {product.name}
          </Link>
        </h3>
        {keySpecs.length > 0 && (
          <dl className="mt-3 grid grid-cols-3 gap-2">
            {keySpecs.map((s) => (
              <div key={s.label} className="well min-w-0 px-3 py-2">
                <dt className="truncate text-[0.7rem] text-muted">{s.label}</dt>
                <dd className="truncate text-sm font-medium" title={s.value}>
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 md:mt-auto md:pt-4 lg:mt-4 lg:pt-0">
          <Price price={product.price} mrp={product.mrp} discount={product.discount_percent} />
          <AddToCartButton product={product} className="rounded-full px-5" />
        </div>
      </div>
    </article>
  );
}

/** Compact product tile for the hero row. */
export function SpotlightTile({ product, label, className }: { product: Product | null; label: string; className?: string }) {
  if (!product) return <Skeleton className={cn("min-h-60 rounded-[var(--radius-panel)]", className)} />;
  return (
    <Link to={`/product/${product.slug}`} className={cn("tile group flex items-stretch gap-2 p-2", className)}>
      <div className="well relative w-[44%] shrink-0 overflow-hidden">
        <ProductVisual product={product} className="size-full object-contain p-3 transition-transform duration-500 group-hover:scale-[1.06]" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-2">
        <span className="led text-xs text-muted">{label}</span>
        <h3 className="mt-3 line-clamp-3 font-display text-lg font-semibold leading-snug">{product.name}</h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <Price price={product.price} mrp={product.mrp} discount={product.discount_percent} />
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-muted transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-bg" aria-hidden>
            <ArrowUpRight className="size-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Shipping and payment facts, shown as a tile in the hero row. */
export function ServiceTile({ className, freeAbove = 999 }: { className?: string; freeAbove?: number }) {
  return (
    <div className={cn("tile flex flex-col justify-between bg-gradient-to-br from-primary/25 via-card to-card p-6", className)}>
      <Truck className="size-7 text-accent" aria-hidden />
      <div className="mt-6">
        <p className="font-display text-3xl font-bold tracking-[-0.02em]">Free shipping</p>
        <p className="mt-1 text-muted">on orders above ₹{freeAbove.toLocaleString("en-IN")}, delivered across India.</p>
      </div>
      <ul className="mt-5 flex flex-wrap gap-1.5 text-xs">
        {["UPI", "Cards", "Net banking", "GST included"].map((t) => (
          <li key={t} className="rounded-full border border-line/80 bg-bg-2/60 px-2.5 py-1 text-muted">
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Featured: one large tile plus four standard cards. */
export function ProductBento({ products, label }: { products: Product[] | null; label: string }) {
  if (!products)
    return (
      <div className="bento">
        <Skeleton className="col-span-12 min-h-[420px] rounded-[var(--radius-panel)] lg:col-span-6 lg:row-span-2" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="col-span-6 lg:col-span-3">
            <ProductCardSkeleton />
          </div>
        ))}
      </div>
    );
  const [first, ...rest] = products;
  return (
    <div className="bento">
      {first && <FeatureProductTile product={first} label={label} className="col-span-12 lg:col-span-6 lg:row-span-2" />}
      {rest.slice(0, 4).map((p) => (
        <div key={p.slug} className="col-span-6 lg:col-span-3">
          <ProductCard product={p} />
        </div>
      ))}
    </div>
  );
}

/** A row of products with one promotional tile. */
export function OfferBento({ products, note }: { products: Product[] | null; note?: string }) {
  return (
    <div className="bento">
      <div className="tile col-span-12 flex flex-col justify-between bg-gradient-to-b from-[#3d2e0f] to-card p-6 md:p-8 lg:col-span-4 lg:row-span-2">
        <div>
          <Badge tone="accent">Maker deal</Badge>
          <h3 className="mt-4 text-3xl font-bold leading-tight tracking-[-0.02em] md:text-4xl">Up to 40% off sensors and modules</h3>
          <p className="mt-3 text-muted">
            Add <span className="font-mono text-fg">SYN6WELCOME</span> at checkout for an extra 10% off your first order above ₹499.
          </p>
        </div>
        <div className="relative my-6 hidden h-40 lg:block" aria-hidden>
          <ProductArt kind="sensor-dht" className="absolute left-0 top-0 w-3/5 -rotate-6" />
          <ProductArt kind="module-relay" className="absolute bottom-0 right-0 w-3/5 rotate-6" />
        </div>
        <div>
          <div className="mt-6 flex flex-wrap gap-2 lg:mt-0">
            <Button asChild className="rounded-full">
              <Link to="/offers">Shop offers</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/category/sensors">Browse sensors</Link>
            </Button>
          </div>
          <p className="mt-4 text-xs text-muted">Sample promotion for the preview store.</p>
        </div>
      </div>
      {(products ?? Array.from({ length: 4 }, () => null)).slice(0, 4).map((p, i) => (
        <div key={p?.slug ?? i} className="col-span-6 lg:col-span-4">
          {p ? <ProductCard product={p} /> : <ProductCardSkeleton />}
        </div>
      ))}
      {note && <p className="col-span-12 px-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

export function ProductRow({ products }: { products: Product[] | null }) {
  return (
    <div className="bento">
      {(products ?? Array.from({ length: 4 }, () => null)).slice(0, 4).map((p, i) => (
        <div key={p?.slug ?? i} className="col-span-6 lg:col-span-3">
          {p ? <ProductCard product={p} /> : <ProductCardSkeleton />}
        </div>
      ))}
    </div>
  );
}

const WHY = [
  { icon: CreditCard, title: "Secure payments", body: "Pay by UPI, card or net banking through Razorpay. We never see or store your card details.", span: "col-span-12 md:col-span-6 lg:col-span-4 lg:row-span-2", big: true },
  { icon: FileText, title: "Real technical data", body: "Voltages, interfaces and pinouts on every product page, with datasheets where the manufacturer publishes one.", span: "col-span-12 md:col-span-6 lg:col-span-8", spec: true },
  { icon: Truck, title: "Reliable shipping", body: "Tracked delivery across India, free above ₹999.", span: "col-span-12 sm:col-span-6 lg:col-span-4" },
  { icon: Headphones, title: "Help from engineers", body: "Stuck on wiring or compatibility? Ask before you buy.", span: "col-span-12 sm:col-span-6 lg:col-span-4" },
  { icon: BadgeCheck, title: "Quality-tested parts", body: "Boards and modules are checked before dispatch, so what you plug in works the first time.", span: "col-span-12 sm:col-span-6" },
  { icon: IndianRupee, title: "Fair pricing", body: "Clear prices in rupees with GST included. No surprise charges at checkout.", span: "col-span-12 sm:col-span-6" },
];

export function WhyBento() {
  return (
    <section aria-labelledby="why-title">
      <div className="mb-3 px-1 md:mb-4">
        <h2 id="why-title" className="text-2xl font-semibold tracking-[-0.02em] md:text-[2.1rem]">
          Why build with SYN6
        </h2>
        <p className="mt-1.5 text-muted">A parts store run with the same care you put into a schematic.</p>
      </div>
      <div className="bento">
        {WHY.map((w) => (
          <div key={w.title} className={cn("tile flex flex-col p-6", w.span, w.big && "justify-between")}>
            <span className="grid size-11 place-items-center rounded-xl bg-primary/15 text-accent">
              <w.icon className="size-5" aria-hidden />
            </span>
            <div className={w.big ? "mt-10" : "mt-5"}>
              <h3 className={cn("font-display font-semibold", w.big ? "text-2xl" : "text-lg")}>{w.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{w.body}</p>
            </div>
            {w.big && (
              <ul className="mt-6 flex flex-wrap gap-1.5 text-xs" aria-label="Payment methods">
                {["UPI", "Visa", "Mastercard", "RuPay", "Net banking"].map((m) => (
                  <li key={m} className="rounded-full border border-line/80 px-2.5 py-1 text-muted">
                    {m}
                  </li>
                ))}
              </ul>
            )}
            {w.spec && (
              <div className="well mt-5 grid grid-cols-3 gap-px overflow-hidden text-xs">
                {[
                  ["Specs", "Every product"],
                  ["Pinout", "Where it applies"],
                  ["Datasheet", "PDF download"],
                ].map(([k, v]) => (
                  <div key={k} className="bg-card/40 px-3 py-2.5">
                    <span className="block font-mono text-muted">{k}</span>
                    <span className="text-fg">{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
