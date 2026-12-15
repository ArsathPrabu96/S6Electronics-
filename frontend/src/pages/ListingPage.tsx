import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { SearchX, SlidersHorizontal, X } from "lucide-react";
import { catalog } from "@/services/catalog";
import { useAsync } from "@/hooks/useAsync";
import { ProductGrid } from "@/components/product/ProductCard";
import { Breadcrumbs, EmptyState, SampleNote } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { Seo } from "@/components/seo/Seo";
import type { ProductQuery, SortKey } from "@/types";
import { cn } from "@/lib/utils";
import NotFoundPage from "./NotFoundPage";

type Mode = "shop" | "category" | "search" | "new" | "best" | "offers";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "newest", label: "Newest" },
  { value: "best_selling", label: "Best selling" },
  { value: "popularity", label: "Popularity" },
  { value: "rating", label: "Highest rated" },
];

const PRICE_BANDS = [
  { label: "Under ₹100", min: undefined, max: 100 },
  { label: "₹100 to ₹300", min: 100, max: 300 },
  { label: "₹300 to ₹800", min: 300, max: 800 },
  { label: "₹800 and above", min: 800, max: undefined },
];

const META: Record<Exclude<Mode, "category">, { title: string; sub: string; seo: string; defaultSort: SortKey }> = {
  shop: { title: "Shop all products", sub: "Every board, sensor, module and tool in the SYN6 catalogue.", seo: "Shop electronics components online in India", defaultSort: "relevance" },
  search: { title: "Search results", sub: "", seo: "Search", defaultSort: "relevance" },
  new: { title: "New arrivals", sub: "The latest additions to the catalogue.", seo: "New arrivals: latest electronics components", defaultSort: "newest" },
  best: { title: "Staff picks", sub: "Parts our team reaches for first. Once orders come in, parts that sell more move up.", seo: "Staff picks: Arduino, ESP32 and sensor parts", defaultSort: "best_selling" },
  offers: { title: "Special offers", sub: "Parts at 25% or more below MRP. Sample prices in this preview.", seo: "Electronics deals and discounts", defaultSort: "price_asc" },
};

export default function ListingPage({ mode }: { mode: Mode }) {
  const { slug } = useParams();
  const [sp, setSp] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const cats = useAsync(() => catalog.categories(), []);
  const brands = useAsync(() => catalog.brands(), []);
  const category = mode === "category" ? cats.data?.find((c) => c.slug === slug) : undefined;

  const meta = mode === "category" ? null : META[mode];
  const query: ProductQuery = useMemo(
    () => ({
      q: sp.get("q") ?? undefined,
      category: mode === "category" ? slug : sp.get("category") ?? undefined,
      subcategory: sp.get("sub") ?? undefined,
      brands: sp.getAll("brand"),
      min_price: sp.get("min") ? Number(sp.get("min")) : undefined,
      max_price: sp.get("max") ? Number(sp.get("max")) : undefined,
      in_stock: sp.get("stock") === "1",
      min_rating: sp.get("rating") ? Number(sp.get("rating")) : undefined,
      min_discount: sp.get("discount") ? Number(sp.get("discount")) : undefined,
      flag: mode === "new" ? "new" : mode === "offers" ? "offers" : undefined,
      sort: (sp.get("sort") as SortKey) || meta?.defaultSort || "relevance",
      page: Number(sp.get("page") ?? 1),
      page_size: 12,
    }),
    [sp, mode, slug, meta],
  );

  const res = useAsync(() => catalog.products(query), [JSON.stringify(query)]);

  const set = (k: string, v: string | null) => {
    const n = new URLSearchParams(sp);
    if (v == null || v === "") n.delete(k);
    else n.set(k, v);
    if (k !== "page") n.delete("page");
    setSp(n, { replace: true });
  };
  const toggleBrand = (b: string) => {
    const n = new URLSearchParams(sp);
    const all = n.getAll("brand");
    n.delete("brand");
    (all.includes(b) ? all.filter((x) => x !== b) : [...all, b]).forEach((x) => n.append("brand", x));
    n.delete("page");
    setSp(n, { replace: true });
  };
  const clearAll = () => {
    const keep = new URLSearchParams();
    if (sp.get("q")) keep.set("q", sp.get("q")!);
    setSp(keep, { replace: true });
  };

  if (mode === "category" && cats.data && !category) return <NotFoundPage />;

  const title =
    mode === "category" ? category?.name ?? "" : mode === "search" ? (query.q ? `Results for “${query.q}”` : "Search products") : meta!.title;
  const sub = mode === "category" ? category?.description ?? "" : meta!.sub;
  const activeCount =
    (query.subcategory ? 1 : 0) + (query.brands?.length ?? 0) + (query.min_price != null || query.max_price != null ? 1 : 0) + (query.in_stock ? 1 : 0) + (query.min_rating ? 1 : 0) + (query.min_discount ? 1 : 0) + (mode !== "category" && sp.get("category") ? 1 : 0);

  const total = res.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / 12));

  const filterPanel = (
    <div className="space-y-7">
      {mode === "category" && category ? (
        <FilterGroup title="Type">
          {category.subcategories.map((s) => (
            <Check key={s.slug} label={s.name} checked={query.subcategory === s.slug} onChange={() => set("sub", query.subcategory === s.slug ? null : s.slug)} radio />
          ))}
        </FilterGroup>
      ) : (
        <FilterGroup title="Category">
          {cats.data?.map((c) => (
            <Check key={c.slug} label={c.name} checked={sp.get("category") === c.slug} onChange={() => set("category", sp.get("category") === c.slug ? null : c.slug)} radio />
          ))}
        </FilterGroup>
      )}
      <FilterGroup title="Brand">
        {brands.data?.map((b) => (
          <Check key={b.slug} label={b.name} checked={!!query.brands?.includes(b.slug)} onChange={() => toggleBrand(b.slug)} />
        ))}
      </FilterGroup>
      <FilterGroup title="Price">
        {PRICE_BANDS.map((b) => {
          const on = query.min_price === b.min && query.max_price === b.max;
          return (
            <Check
              key={b.label}
              radio
              label={b.label}
              checked={on}
              onChange={() => {
                const n = new URLSearchParams(sp);
                n.delete("min");
                n.delete("max");
                if (!on) {
                  if (b.min != null) n.set("min", String(b.min));
                  if (b.max != null) n.set("max", String(b.max));
                }
                n.delete("page");
                setSp(n, { replace: true });
              }}
            />
          );
        })}
      </FilterGroup>
      <FilterGroup title="Availability">
        <Check label="In stock only" checked={!!query.in_stock} onChange={() => set("stock", query.in_stock ? null : "1")} />
      </FilterGroup>
      <FilterGroup title="Discount">
        {[10, 25, 40].map((d) => (
          <Check key={d} radio label={`${d}% off or more`} checked={query.min_discount === d} onChange={() => set("discount", query.min_discount === d ? null : String(d))} />
        ))}
      </FilterGroup>
      <FilterGroup title="Customer rating">
        {[4, 3].map((r) => (
          <Check key={r} radio label={`${r} stars and above`} checked={query.min_rating === r} onChange={() => set("rating", query.min_rating === r ? null : String(r))} />
        ))}
      </FilterGroup>
    </div>
  );

  return (
    <div className="container-x py-8 md:py-10">
      <Seo
        title={mode === "category" ? `${category?.name ?? "Category"}: buy online in India` : meta!.seo}
        description={sub || `Search the SYN6 Electronics catalogue for ${query.q ?? "components"}.`}
        noindex={mode === "search"}
      />
      <Breadcrumbs
        items={[
          { label: "Home", to: "/" },
          ...(mode === "category" ? [{ label: "Categories", to: "/categories" }] : []),
          { label: mode === "search" ? "Search" : title },
        ]}
      />
      <div className="tile isolate mt-4 flex flex-wrap items-end justify-between gap-4 p-6 md:p-8">
        <div className="pcb-grid absolute inset-0 -z-10 opacity-40 [mask-image:linear-gradient(to_left,black,transparent_60%)]" aria-hidden />
        <div>
          <h1 className="text-3xl font-semibold md:text-4xl">{title}</h1>
          {sub && <p className="mt-2 max-w-2xl text-muted">{sub}</p>}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="subtle" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal className="size-4" />
            Filters{activeCount ? ` (${activeCount})` : ""}
          </Button>
          <label className="sr-only" htmlFor="sort">
            Sort by
          </label>
          <select id="sort" value={query.sort} onChange={(e) => set("sort", e.target.value)} className="field h-10 w-auto rounded-full py-0 pl-4 pr-8 text-sm">
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {mode === "category" && category && (
        <div className="mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          <Chip active={!query.subcategory} onClick={() => set("sub", null)}>
            All
          </Chip>
          {category.subcategories.map((s) => (
            <Chip key={s.slug} active={query.subcategory === s.slug} onClick={() => set("sub", s.slug)}>
              {s.name}
            </Chip>
          ))}
        </div>
      )}

      <div className="mt-3 grid gap-3 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="tile sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Filters</h2>
              {activeCount > 0 && (
                <button onClick={clearAll} className="text-sm text-accent hover:underline">
                  Clear all
                </button>
              )}
            </div>
            {filterPanel}
          </div>
        </aside>

        <section aria-live="polite">
          <p className="mb-4 text-sm text-muted">{res.loading ? "Loading products" : `${total} ${total === 1 ? "product" : "products"}`}</p>
          {!res.loading && total === 0 ? (
            <EmptyState
              icon={<SearchX className="size-6" />}
              title={query.q ? `Nothing matches “${query.q}”` : "No products match these filters"}
              body={
                query.q
                  ? "Check the spelling, search by part number (like HC-SR04 or ESP32), or browse a category instead."
                  : "Remove a filter or widen the price range to see more parts."
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {activeCount > 0 && <Button onClick={clearAll}>Clear filters</Button>}
                  <Button asChild variant="outline">
                    <Link to="/categories">Browse categories</Link>
                  </Button>
                </div>
              }
            />
          ) : (
            <ProductGrid products={res.data?.items ?? null} loading={res.loading} count={6} />
          )}

          {pages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex justify-center gap-2">
              {Array.from({ length: pages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    set("page", String(i + 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-current={query.page === i + 1 ? "page" : undefined}
                  className={cn("size-10 rounded-lg border text-sm", query.page === i + 1 ? "border-primary bg-primary/15 text-fg" : "border-line text-muted hover:text-fg")}
                >
                  {i + 1}
                </button>
              ))}
            </nav>
          )}
          <SampleNote className="mt-8" />
        </section>
      </div>

      <AnimatePresence>
        {filtersOpen && (
          <>
            <motion.div className="fixed inset-0 z-[60] bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFiltersOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 34 }}
              className="fixed inset-x-0 bottom-0 z-[61] flex max-h-[85dvh] flex-col rounded-t-3xl border-t border-line bg-bg-2"
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="font-display text-lg font-semibold">Filters</h2>
                <button onClick={() => setFiltersOpen(false)} aria-label="Close filters" className="text-muted">
                  <X className="size-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">{filterPanel}</div>
              <div className="flex gap-3 border-t border-line p-4">
                <Button variant="outline" className="flex-1" onClick={clearAll}>
                  Clear all
                </Button>
                <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
                  Show {total} products
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-sm font-medium">{title}</legend>
      <div className="space-y-1.5">{children}</div>
    </fieldset>
  );
}

function Check({ label, checked, onChange, radio }: { label: string; checked: boolean; onChange: () => void; radio?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-0.5 text-sm text-muted hover:text-fg">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        className={cn(
          "grid size-4 shrink-0 place-items-center border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent",
          radio ? "rounded-full" : "rounded",
          checked ? "border-primary bg-primary" : "border-line bg-bg-2",
        )}
        aria-hidden
      >
        {checked && <span className={cn("bg-bg", radio ? "size-1.5 rounded-full" : "size-2 rounded-[2px]")} />}
      </span>
      <span className={checked ? "text-fg" : undefined}>{label}</span>
    </label>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn("shrink-0 rounded-full border px-4 py-1.5 text-sm transition-colors", active ? "border-primary bg-primary/15 text-fg" : "border-line text-muted hover:text-fg")}
    >
      {children}
    </button>
  );
}
