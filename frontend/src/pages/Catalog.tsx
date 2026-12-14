import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronRight, LayoutGrid, List, SearchX, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ProductCard } from '../components/product/ProductCard'
import { ButtonLink } from '../components/ui/Button'
import { StockBadge } from '../components/ui/Badge'
import { categories, getCategory } from '../data/categories'
import { products } from '../data/products'
import { useSeo } from '../hooks/useSeo'
import { discountPercent, formatINR } from '../lib/format'
import { searchProducts } from '../lib/search'
import type { Product } from '../types'
import NotFound from './NotFound'

export type CatalogMode = 'shop' | 'category' | 'search' | 'new' | 'best' | 'offers'

const SORTS = {
  best: { label: 'Best selling', fn: (a: Product, b: Product) => b.popularity - a.popularity },
  newest: { label: 'Newest', fn: (a: Product, b: Product) => b.addedAt.localeCompare(a.addedAt) },
  'price-asc': { label: 'Price: Low to High', fn: (a: Product, b: Product) => a.price - b.price },
  'price-desc': { label: 'Price: High to Low', fn: (a: Product, b: Product) => b.price - a.price },
  rating: { label: 'Highest rated', fn: (a: Product, b: Product) => (b.sampleRating ?? 0) - (a.sampleRating ?? 0) },
  discount: { label: 'Biggest discount', fn: (a: Product, b: Product) => discountPercent(b.price, b.mrp) - discountPercent(a.price, a.mrp) },
} as const
type SortKey = keyof typeof SORTS

const PRICE_STEPS = [0, 100, 250, 500, 1000, 2000]

const MODE_COPY: Record<Exclude<CatalogMode, 'category'>, { title: string; text: string }> = {
  shop: { title: 'Shop all products', text: 'Browse every board, sensor, module and tool in the catalogue.' },
  search: { title: 'Search results', text: '' },
  new: { title: 'New arrivals', text: 'The latest boards and parts added to the store.' },
  best: { title: 'Best sellers', text: 'What makers and engineers are ordering most.' },
  offers: { title: 'Special offers', text: 'Sample deals for layout — live offers come from the admin panel in Phase 4.' },
}

function Checkbox({ checked, onChange, label, count }: { checked: boolean; onChange: () => void; label: string; count?: number }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span className={`grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-cyan ${checked ? 'border-blue bg-blue' : 'border-line-strong'}`}>
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className={`flex-1 ${checked ? 'text-fg' : 'text-fg-2'}`}>{label}</span>
      {count !== undefined && <span className="font-display text-xs text-fg-3">{count}</span>}
    </label>
  )
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 border-t border-line px-5 py-[18px]">
      <legend className="sr-only">{title}</legend>
      <p className="text-sm font-semibold">{title}</p>
      {children}
    </fieldset>
  )
}

export default function Catalog({ mode }: { mode: CatalogMode }) {
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const category = slug ? getCategory(slug) : undefined
  const q = params.get('q') ?? ''

  const getList = (key: string) => params.get(key)?.split(',').filter(Boolean) ?? []
  const toggleIn = (key: string, value: string) => {
    const set = new Set(getList(key))
    if (set.has(value)) set.delete(value)
    else set.add(value)
    const next = new URLSearchParams(params)
    if (set.size) next.set(key, [...set].join(','))
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const clearAll = () => setParams(q ? { q } : {}, { replace: true })

  const subs = getList('sub')
  const brands = getList('brand')
  const cats = getList('cat')
  const inStock = params.get('stock') === '1'
  const minRating = Number(params.get('rating') ?? 0)
  const minDiscount = Number(params.get('discount') ?? 0)
  const maxPrice = Number(params.get('max') ?? 0)
  const sort = (params.get('sort') as SortKey) in SORTS ? (params.get('sort') as SortKey) : mode === 'new' ? 'newest' : mode === 'offers' ? 'discount' : 'best'

  const base = useMemo(() => {
    let list = products
    if (mode === 'category' && category) list = list.filter((p) => p.category === category.slug)
    if (mode === 'search') list = searchProducts(list, q)
    if (mode === 'new') list = list.filter((p) => p.isNew)
    if (mode === 'best') list = list.filter((p) => p.isBestseller)
    if (mode === 'offers') list = list.filter((p) => discountPercent(p.price, p.mrp) >= 25)
    return list
  }, [mode, category, q])

  const results = useMemo(() => {
    const list = base.filter((p) => {
      if (subs.length && !subs.includes(p.subcategory)) return false
      if (cats.length && !cats.includes(p.category)) return false
      if (brands.length && !brands.includes(p.brand)) return false
      if (inStock && p.stock === 'out_of_stock') return false
      if (minRating && (p.sampleRating ?? 0) < minRating) return false
      if (minDiscount && discountPercent(p.price, p.mrp) < minDiscount) return false
      if (maxPrice && p.price > maxPrice) return false
      return true
    })
    return [...list].sort(SORTS[sort].fn)
  }, [base, subs, cats, brands, inStock, minRating, minDiscount, maxPrice, sort])

  const copy = mode === 'category' ? { title: category?.name ?? '', text: category?.description ?? '' } : MODE_COPY[mode]
  useSeo({
    title: mode === 'search' ? (q ? `Search: ${q}` : 'Search products') : copy.title,
    description: mode === 'category' && category ? `Buy ${category.name.toLowerCase()} online in India — ${category.description}. Datasheets and specs on every product.` : copy.text,
  })

  if (mode === 'category' && !category) return <NotFound />

  const brandOptions = [...new Set(base.map((p) => p.brand))]
  const activeChips: { label: string; clear: () => void }[] = [
    ...subs.map((s) => ({ label: category?.subcategories.find((x) => x.slug === s)?.name ?? s, clear: () => toggleIn('sub', s) })),
    ...cats.map((c) => ({ label: getCategory(c)?.name ?? c, clear: () => toggleIn('cat', c) })),
    ...brands.map((b) => ({ label: b, clear: () => toggleIn('brand', b) })),
    ...(inStock ? [{ label: 'In stock', clear: () => setParam('stock', null) }] : []),
    ...(minRating ? [{ label: `${minRating}★ & above`, clear: () => setParam('rating', null) }] : []),
    ...(minDiscount ? [{ label: `${minDiscount}%+ off`, clear: () => setParam('discount', null) }] : []),
    ...(maxPrice ? [{ label: `Under ${formatINR(maxPrice)}`, clear: () => setParam('max', null) }] : []),
  ]

  const filters = (
    <div className="rounded-2xl border border-line bg-elevated">
      <div className="flex items-center justify-between px-5 py-[18px]">
        <span className="inline-flex items-center gap-2 font-display text-lg font-medium">
          <SlidersHorizontal className="size-4 text-cyan" aria-hidden /> Filters
        </span>
        <button type="button" onClick={clearAll} className="text-xs font-medium text-cyan hover:text-white">Clear all</button>
      </div>
      {mode !== 'category' && (
        <FilterGroup title="Category">
          {categories.filter((c) => base.some((p) => p.category === c.slug)).map((c) => (
            <Checkbox key={c.slug} label={c.name} checked={cats.includes(c.slug)} onChange={() => toggleIn('cat', c.slug)} count={base.filter((p) => p.category === c.slug).length} />
          ))}
        </FilterGroup>
      )}
      <FilterGroup title="Brand">
        {brandOptions.map((b) => (
          <Checkbox key={b} label={b} checked={brands.includes(b)} onChange={() => toggleIn('brand', b)} count={base.filter((p) => p.brand === b).length} />
        ))}
      </FilterGroup>
      <FilterGroup title="Price">
        <input
          type="range"
          min={0}
          max={PRICE_STEPS.length - 1}
          step={1}
          value={maxPrice ? Math.max(1, PRICE_STEPS.indexOf(maxPrice)) : PRICE_STEPS.length - 1}
          onChange={(e) => {
            const i = Number(e.target.value)
            setParam('max', i === PRICE_STEPS.length - 1 ? null : String(PRICE_STEPS[Math.max(1, i)]))
          }}
          className="w-full accent-blue"
          aria-label="Maximum price"
        />
        <p className="text-xs text-fg-2">{maxPrice ? `Up to ${formatINR(maxPrice)}` : 'Any price'}</p>
      </FilterGroup>
      <FilterGroup title="Availability">
        <Checkbox label="In stock only" checked={inStock} onChange={() => setParam('stock', inStock ? null : '1')} />
      </FilterGroup>
      <FilterGroup title="Rating (sample)">
        {[4, 3].map((r) => (
          <Checkbox key={r} label={`${r}★ & above`} checked={minRating === r} onChange={() => setParam('rating', minRating === r ? null : String(r))} />
        ))}
      </FilterGroup>
      <FilterGroup title="Discount">
        {[10, 25, 40].map((d) => (
          <Checkbox key={d} label={`${d}% or more`} checked={minDiscount === d} onChange={() => setParam('discount', minDiscount === d ? null : String(d))} />
        ))}
      </FilterGroup>
    </div>
  )

  return (
    <>
      <section className="border-b border-line bg-gradient-to-b from-[#0f1f38] to-base">
        <div className="container-x space-y-4 py-8">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-xs text-fg-3">
              <li><Link to="/" className="hover:text-fg">Home</Link></li>
              <li aria-hidden><ChevronRight className="size-3.5" /></li>
              {mode === 'category' ? (
                <>
                  <li><Link to="/categories" className="hover:text-fg">Categories</Link></li>
                  <li aria-hidden><ChevronRight className="size-3.5" /></li>
                </>
              ) : null}
              <li className="text-fg" aria-current="page">{copy.title}</li>
            </ol>
          </nav>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-[36px]">
            {mode === 'search' ? (q ? <>Results for “<span className="text-gradient">{q}</span>”</> : 'Search products') : copy.title}
          </h1>
          {copy.text && <p className="max-w-2xl text-fg-2">{copy.text}</p>}
          {category && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              <button type="button" onClick={() => setParam('sub', null)} className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold transition ${subs.length === 0 ? 'bg-blue text-white' : 'border border-line-strong text-fg-2 hover:text-fg'}`}>All</button>
              {category.subcategories.map((s) => (
                <button key={s.slug} type="button" onClick={() => toggleIn('sub', s.slug)} className={`shrink-0 rounded-full px-3.5 py-2 text-sm font-semibold transition ${subs.includes(s.slug) ? 'bg-blue text-white' : 'border border-line-strong text-fg-2 hover:border-blue/70 hover:text-fg'}`}>
                  {s.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="container-x flex gap-8 py-8 pb-24">
        <aside className="hidden w-[280px] shrink-0 lg:block" aria-label="Filters">{filters}</aside>

        <div className="min-w-0 flex-1 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-1 text-sm font-semibold">
                {results.length} {results.length === 1 ? 'product' : 'products'} <span className="font-normal text-fg-3">· sample catalogue</span>
              </p>
              {activeChips.map((c) => (
                <button key={c.label} type="button" onClick={c.clear} className="inline-flex items-center gap-1.5 rounded-full bg-blue/15 py-1 pl-2.5 pr-2 text-xs font-medium text-cyan hover:bg-blue/25">
                  {c.label} <X className="size-3" aria-label="Remove filter" />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2.5">
              <button type="button" onClick={() => setFiltersOpen(true)} className="inline-flex items-center gap-2 rounded-[10px] border border-line px-3 py-2 text-sm font-semibold lg:hidden">
                <SlidersHorizontal className="size-4" /> Filters
              </button>
              <label className="flex items-center gap-2 rounded-[10px] border border-line bg-card px-3 py-2 text-sm">
                <span className="text-fg-3">Sort:</span>
                <select value={sort} onChange={(e) => setParam('sort', e.target.value)} className="bg-transparent font-semibold focus:outline-none">
                  {Object.entries(SORTS).map(([k, v]) => (
                    <option key={k} value={k} className="bg-elevated">{v.label}</option>
                  ))}
                </select>
              </label>
              <div className="hidden rounded-[10px] border border-line p-[3px] sm:flex" role="group" aria-label="View">
                {(['grid', 'list'] as const).map((v) => (
                  <button key={v} type="button" aria-pressed={view === v} aria-label={`${v} view`} onClick={() => setView(v)} className={`rounded-[7px] p-[7px] ${view === v ? 'bg-blue text-white' : 'text-fg-3'}`}>
                    {v === 'grid' ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {results.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-line-strong px-6 py-20 text-center">
              <div className="grid size-14 place-items-center rounded-2xl bg-blue/15"><SearchX className="size-7 text-cyan" /></div>
              <h2 className="font-display text-xl">No products match</h2>
              <p className="max-w-md text-sm text-fg-2">
                {mode === 'search' ? 'Try a product name, SKU or model number such as “ESP32”, “HC-SR04” or “relay”.' : 'Try removing a filter or widening the price range.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {activeChips.length > 0 && <button type="button" onClick={clearAll} className="rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold">Clear filters</button>}
                <ButtonLink to="/categories" arrow>Browse categories</ButtonLink>
              </div>
            </div>
          ) : view === 'grid' ? (
            <motion.div layout className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {results.map((p) => (
                  <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.2 }}>
                    <ProductCard product={p} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
              {results.map((p) => {
                const off = discountPercent(p.price, p.mrp)
                return (
                  <li key={p.id}>
                    <Link to={`/product/${p.slug}`} className="flex items-center gap-4 p-4 transition hover:bg-card-hover">
                      <img src={p.image} alt="" loading="lazy" className="size-20 shrink-0 rounded-xl bg-elevated object-contain" />
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-xs text-fg-3">{p.sku}</p>
                        <p className="truncate font-display text-lg font-medium">{p.name}</p>
                        <p className="truncate text-sm text-fg-2">{p.highlights.join(' · ')}</p>
                      </div>
                      <div className="hidden text-right sm:block">
                        <p className="font-display text-xl font-bold">{formatINR(p.price)}</p>
                        {off > 0 && <p className="text-xs text-success">{off}% off</p>}
                      </div>
                      <StockBadge status={p.stock} />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <AnimatePresence>
        {filtersOpen && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFiltersOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              className="fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-base p-4 lg:hidden"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            >
              {filters}
              <button type="button" onClick={() => setFiltersOpen(false)} className="mt-4 w-full rounded-xl bg-blue py-3.5 font-semibold">
                Show {results.length} products
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
