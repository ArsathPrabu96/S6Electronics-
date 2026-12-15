import { useState, type MouseEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Minus, Plus, ShieldCheck, Truck, RotateCcw, X, ZoomIn, Zap, Cable, Ruler, Activity } from "lucide-react";
import { catalog } from "@/services/catalog";
import { useAsync } from "@/hooks/useAsync";
import { useCart, MAX_QTY_PER_LINE } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { ProductVisual } from "@/components/product/ProductArt";
import { AddToCartButton, Price, ProductCard, StockBadge, WishlistButton } from "@/components/product/ProductCard";
import { Breadcrumbs, Rating, SectionHeading, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { Seo } from "@/components/seo/Seo";
import { Reviews } from "@/components/product/Reviews";
import { cn } from "@/lib/utils";
import { Photo } from "@/components/product/Photo";
import NotFoundPage from "./NotFoundPage";
import { usePhotoCredit } from "@/lib/photoCredits";

const VIEWS = [
  { v: "top", label: "Top view" },
  { v: "angle", label: "Angled view" },
  { v: "detail", label: "Close-up" },
] as const;

export default function ProductPage() {
  const { slug = "" } = useParams();
  const { data: p, loading } = useAsync(() => catalog.product(slug), [slug]);
  const related = useAsync(() => catalog.related(slug), [slug]);
  const compatible = useAsync(() => (p ? catalog.productsBySlugs(p.compatible) : Promise.resolve([])), [p?.slug]);
  const [view, setView] = useState<string>("top");
  const [qty, setQty] = useState(1);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const [tab, setTab] = useState<"specs" | "description" | "pinout">("specs");
  const cart = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="container-x grid gap-10 py-10 lg:grid-cols-2">
        <Skeleton className="aspect-[4/3] w-full" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }
  if (!p) return <NotFoundPage />;

  // product photos when the store has them, otherwise the three illustrated views
  const shots = p.images.length
    ? p.images.map((img, i) => ({ id: String(i), label: img.alt || `Photo ${i + 1}` }))
    : VIEWS.map((v) => ({ id: v.v as string, label: v.label }));
  const shot = shots.some((s) => s.id === view) ? view : shots[0].id;
  const renderShot = (id: string, className: string, sizes = "(min-width: 1024px) 650px, 100vw", wrap = "size-full") =>
    p.images.length ? (
      <Photo
        src={p.images[Number(id)].url}
        alt={p.images[Number(id)].alt || p.name}
        light
        eager
        sizes={sizes}
        className={wrap}
        imgClassName={cn(className, "object-contain")}
      />
    ) : (
      <ProductVisual product={p} view={id as (typeof VIEWS)[number]["v"]} className={className} />
    );

  const oos = p.stock_status === "out_of_stock";
  const maxQty = Math.min(MAX_QTY_PER_LINE, p.stock_qty || 1);
  const groups = p.specs.reduce<Record<string, typeof p.specs>>((acc, s) => {
    (acc[s.group] ??= []).push(s);
    return acc;
  }, {});
  const key = (label: string) => p.specs.find((s) => s.label.toLowerCase() === label.toLowerCase())?.value;
  const keySpecs = [
    { icon: Zap, label: "Operating voltage", value: key("Operating voltage") ?? key("Input voltage") ?? key("Nominal voltage") ?? key("Supply") },
    { icon: Activity, label: "Operating current", value: key("Operating current") ?? key("Charge current") },
    { icon: Cable, label: "Interface", value: key("Interface") ?? key("Connectors") },
    { icon: Ruler, label: "Dimensions", value: key("Dimensions") ?? key("Length") },
  ].filter((k) => k.value);

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  const origin = window.location.origin;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    mpn: p.model,
    brand: { "@type": "Brand", name: p.brand.name },
    description: p.short_description,
    category: p.category.name,
    image: p.images.length ? p.images.map((i) => origin + i.url) : [`${origin}/og-image.png`],
    offers: {
      "@type": "Offer",
      url: `${origin}/product/${p.slug}`,
      priceCurrency: "INR",
      price: p.price,
      availability: oos ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
    },
    ...(p.rating_count > 0 && p.rating_avg
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating_avg, reviewCount: p.rating_count } }
      : {}),
  };

  return (
    <div className="container-x py-8 md:py-10">
      <Seo title={`${p.name}: buy online in India`} description={`${p.short_description} SKU ${p.sku}. ${p.category.name} at SYN6 Electronics.`} type="product" image={p.images[0]?.url} jsonLd={jsonLd} />
      <Breadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: p.category.name, to: `/category/${p.category.slug}` },
          ...(p.subcategory ? [{ label: p.subcategory.name, to: `/category/${p.category.slug}?sub=${p.subcategory.slug}` }] : []),
          { label: p.name },
        ]}
      />

      <div className="mt-4 grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
        {/* gallery */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div
            className="card group relative aspect-[4/3] cursor-zoom-in overflow-hidden bg-bg-2"
            onMouseMove={onMove}
            onMouseLeave={() => setZoom(null)}
            onClick={() => setLightbox(true)}
            role="button"
            tabIndex={0}
            aria-label="Open image viewer"
            onKeyDown={(e) => e.key === "Enter" && setLightbox(true)}
          >
            <div className="pcb-grid absolute inset-0 opacity-50" aria-hidden />
            <div
              className="relative size-full transition-transform duration-200"
              style={zoom ? { transform: "scale(1.9)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
            >
              {renderShot(shot, "size-full object-contain p-6")}
            </div>
            <span className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-bg/80 px-2.5 py-1 text-xs text-muted backdrop-blur">
              <ZoomIn className="size-3.5" aria-hidden /> Hover to zoom, click to expand
            </span>
          </div>
          {shots.length > 1 && (
            <div className="mt-3 grid grid-cols-3 gap-3" role="tablist" aria-label="Product images">
              {shots.map((s) => (
                <button
                  key={s.id}
                  role="tab"
                  aria-selected={shot === s.id}
                  aria-label={s.label}
                  onClick={() => setView(s.id)}
                  className={cn("card aspect-[4/3] overflow-hidden bg-bg-2 transition-colors", shot === s.id ? "border-accent" : "hover:border-muted/50")}
                >
                  {renderShot(s.id, "size-full object-contain p-2", "120px")}
                </button>
              ))}
            </div>
          )}
          {p.images.length === 0 ? (
            <p className="mt-2 text-xs text-muted">Illustration shown. Product photos will be added by the store.</p>
          ) : (
            <PhotoNote url={p.images[Number(shot)]?.url} />
          )}
        </div>

        {/* buy box */}
        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <Link to={`/shop?brand=${p.brand.slug}`} className="text-accent hover:underline">
              {p.brand.name}
            </Link>
            <span aria-hidden>|</span>
            <span>
              SKU <span className="font-mono text-fg/90">{p.sku}</span>
            </span>
            <span aria-hidden>|</span>
            <span>
              Model <span className="font-mono text-fg/90">{p.model}</span>
            </span>
          </div>
          <h1 className="mt-3 text-[1.7rem] font-semibold leading-tight md:text-[2.1rem]">{p.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Rating value={p.rating_avg} count={p.rating_count} size="md" />
            <StockBadge product={p} />
            {p.flags.new && <span className="text-xs text-accent">New arrival</span>}
          </div>
          <p className="mt-4 text-muted">{p.short_description}</p>

          <div className="mt-6 rounded-[var(--radius-card)] border border-line bg-bg-2 p-5">
            <Price price={p.price} mrp={p.mrp} discount={p.discount_percent} size="lg" />
            <p className="mt-1 text-xs text-muted">
              MRP inclusive of all taxes (GST). {p.is_sample && <span className="text-warn">Sample price for the preview store.</span>}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="flex h-11 items-center rounded-[10px] border border-line" role="group" aria-label="Quantity">
                <button className="grid size-11 place-items-center text-muted hover:text-fg disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity">
                  <Minus className="size-4" />
                </button>
                <span className="w-10 text-center font-medium" aria-live="polite">
                  {qty}
                </span>
                <button className="grid size-11 place-items-center text-muted hover:text-fg disabled:opacity-40" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty || oos} aria-label="Increase quantity">
                  <Plus className="size-4" />
                </button>
              </div>
              <AddToCartButton product={p} qty={qty} className="h-11 flex-1 px-6" />
              <WishlistButton slug={p.slug} name={p.name} className="size-11 rounded-[10px]" />
            </div>
            <Button
              variant="outline"
              className="mt-3 w-full"
              disabled={oos}
              onClick={() => {
                cart.add(p.slug, qty);
                toast("Added to cart. Taking you to checkout.", "info");
                navigate("/checkout");
              }}
            >
              Buy now
            </Button>
          </div>

          {keySpecs.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-3">
              {keySpecs.map((k) => (
                <div key={k.label} className="card p-3.5">
                  <dt className="flex items-center gap-1.5 text-xs text-muted">
                    <k.icon className="size-3.5 text-accent" aria-hidden />
                    {k.label}
                  </dt>
                  <dd className="mt-1 text-sm font-medium">{k.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <ul className="mt-6 space-y-2.5 text-sm text-muted">
            <li className="flex gap-2.5">
              <Truck className="size-4 shrink-0 text-accent" aria-hidden />
              Free shipping above ₹999. Delivery estimates shown at checkout.
            </li>
            <li className="flex gap-2.5">
              <RotateCcw className="size-4 shrink-0 text-accent" aria-hidden />
              <span>
                7-day replacement for parts that arrive faulty. <Link to="/returns" className="text-accent hover:underline">Returns policy</Link>
              </span>
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck className="size-4 shrink-0 text-accent" aria-hidden />
              Secure payment through Razorpay: UPI, cards, net banking.
            </li>
          </ul>
        </div>
      </div>

      {/* details */}
      <section className="mt-14">
        <div className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-line/70 bg-card p-1 [scrollbar-width:none]" role="tablist">
          {(
            [
              ["specs", "Technical specifications"],
              ["description", "Description"],
              ...(p.pinout.length ? ([["pinout", "Pin configuration"]] as const) : []),
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn("relative isolate shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors", tab === k ? "text-bg" : "text-muted hover:text-fg")}
            >
              {tab === k && <motion.span layoutId="pdp-tab" className="absolute inset-0 -z-10 rounded-full bg-primary" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
              {label}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div role="tabpanel">
            {tab === "specs" && (
              <div className="space-y-6">
                {Object.entries(groups).map(([g, rows]) => (
                  <div key={g} className="card overflow-hidden">
                    <h3 className="border-b border-line bg-bg-2 px-4 py-2.5 font-display text-sm font-semibold">{g}</h3>
                    <table className="w-full text-sm">
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.label} className="border-b border-line/60 last:border-0">
                            <th scope="row" className="w-2/5 px-4 py-2.5 text-left font-normal text-muted">
                              {r.label}
                            </th>
                            <td className="px-4 py-2.5">{r.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
                <p className="text-xs text-muted">
                  Values are taken from commonly published manufacturer datasheets. Boards from different production runs can vary, so check the datasheet before designing around a limit.
                </p>
              </div>
            )}
            {tab === "description" && (
              <div className="prose-syn max-w-2xl">
                <p>{p.description}</p>
                <h3>Good for</h3>
                <ul>
                  {p.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
            {tab === "pinout" && (
              <div className="card overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-bg-2 text-left">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Pin</th>
                      <th className="px-4 py-2.5 font-medium">Function</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.pinout.map((r) => (
                      <tr key={r.pin} className="border-t border-line/60">
                        <td className="px-4 py-2.5 font-mono text-accent">{r.pin}</td>
                        <td className="px-4 py-2.5 text-muted">{r.function}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="card p-5">
              <h3 className="font-display text-base font-semibold">Datasheet</h3>
              {p.datasheet_url ? (
                <Button asChild variant="subtle" className="mt-3 w-full">
                  <a href={p.datasheet_url} target="_blank" rel="noopener noreferrer">
                    <Download className="size-4" /> Download datasheet (PDF)
                  </a>
                </Button>
              ) : (
                <p className="mt-2 text-sm text-muted">No datasheet uploaded yet. Ask us and we'll send the manufacturer's PDF.</p>
              )}
            </div>
            {compatible.data && compatible.data.length > 0 && (
              <div className="card p-5">
                <h3 className="font-display text-base font-semibold">Works well with</h3>
                <ul className="mt-3 space-y-3">
                  {compatible.data.map((c) => (
                    <li key={c.slug}>
                      <Link to={`/product/${c.slug}`} className="flex items-center gap-3 hover:text-accent">
                        <ProductVisual product={c} className="size-12 shrink-0 rounded-lg bg-bg-2" />
                        <span className="text-sm leading-snug">{c.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </section>

      <Reviews slug={p.slug} />

      {related.data && related.data.length > 0 && (
        <section className="mt-16">
          <SectionHeading title="Related products" sub={`More from ${p.category.name.toLowerCase()}.`} />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
            {related.data.map((r) => (
              <ProductCard key={r.slug} product={r} />
            ))}
          </div>
        </section>
      )}

      <AnimatePresence>
        {lightbox && (
          <motion.div
            className="fixed inset-0 z-[80] grid place-items-center bg-black/85 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(false)}
            role="dialog"
            aria-modal="true"
            aria-label={`${p.name} image`}
          >
            <motion.div initial={{ scale: 0.94 }} animate={{ scale: 1 }} exit={{ scale: 0.94 }} className="relative w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => setLightbox(false)} className="absolute -top-12 right-0 text-muted hover:text-fg" aria-label="Close image viewer" autoFocus>
                <X className="size-7" />
              </button>
              <div className="card bg-bg-2">
                {renderShot(shot, "aspect-[4/3] w-full object-contain p-6", "(min-width: 900px) 900px, 100vw", "w-full")}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PhotoNote({ url }: { url?: string }) {
  const credit = usePhotoCredit(url);
  return (
    <p className="mt-2 text-xs text-muted">
      Representative photo: the part you receive may differ in colour or markings.
      {credit && (
        <>
          {" "}Photo by{" "}
          <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
            {credit.author}
          </a>
          , {credit.license}.
        </>
      )}
    </p>
  );
}
