import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, Cpu, FileDown, Heart, MapPin, Minus, Plus, RotateCcw, Share2, ShieldCheck, ShoppingCart, Truck, ZoomIn } from 'lucide-react'
import { useMemo, useState, type FormEvent, type MouseEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ProductCard } from '../components/product/ProductCard'
import { SectionHeader } from '../components/SectionHeader'
import { Badge, StockBadge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Rating } from '../components/ui/Rating'
import { getCategory } from '../data/categories'
import { getProduct, getProductById, products } from '../data/products'
import { useSeo } from '../hooks/useSeo'
import { discountPercent, formatINR, isPhoto } from '../lib/format'
import { useShop } from '../store/ShopContext'
import NotFound from './NotFound'

const TABS = ['Specifications', 'Description', 'Datasheet', 'Reviews'] as const

function ZoomImage({ src, alt }: { src: string; alt: string }) {
  const [origin, setOrigin] = useState('50% 50%')
  const [zoom, setZoom] = useState(false)
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`)
  }
  return (
    <div
      className="relative aspect-[620/560] cursor-zoom-in overflow-hidden rounded-[20px] border border-line bg-[radial-gradient(circle_at_50%_45%,#17294a_0%,#121a26_70%)]"
      onMouseEnter={() => setZoom(true)}
      onMouseLeave={() => setZoom(false)}
      onMouseMove={onMove}
    >
      <AnimatePresence mode="wait">
        <motion.img
          key={src}
          src={src}
          alt={alt}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={`absolute inset-0 transition-transform duration-200 ease-out ${isPhoto(src) ? 'size-full object-cover' : 'm-auto h-[82%] w-auto'}`}
          style={{ transformOrigin: origin, transform: zoom ? 'scale(2)' : 'scale(1)' }}
        />
      </AnimatePresence>
      <span className="glass pointer-events-none absolute bottom-5 left-5 hidden items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium sm:inline-flex">
        <ZoomIn className="size-4" aria-hidden /> Hover to zoom
      </span>
    </div>
  )
}

function DeliveryCheck() {
  const [pin, setPin] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^[1-9][0-9]{5}$/.test(pin)) return setMsg({ ok: false, text: 'Enter a valid 6-digit PIN code.' })
    // Phase 3: call the shipping partner's serviceability API.
    setMsg({ ok: true, text: `Delivery estimates for ${pin} will come from the shipping partner once checkout is live.` })
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line p-5">
      <p className="inline-flex items-center gap-2.5 text-sm font-semibold"><MapPin className="size-[18px] text-cyan" aria-hidden /> Check delivery</p>
      <div className="flex items-center justify-between rounded-[10px] border border-line-strong bg-base py-1.5 pl-3.5 pr-1.5 focus-within:border-blue">
        <label htmlFor="pin" className="sr-only">PIN code</label>
        <input id="pin" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="Enter 6-digit PIN code" className="min-w-0 flex-1 bg-transparent text-sm placeholder:text-fg-3 focus:outline-none" />
        <button type="submit" className="px-3 py-1.5 text-sm font-semibold text-cyan hover:text-white">Check</button>
      </div>
      {msg && <p role="status" className={`text-xs ${msg.ok ? 'text-fg-2' : 'text-sale'}`}>{msg.text}</p>}
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-fg-2">
        <li className="inline-flex items-center gap-1.5"><Truck className="size-4 text-cyan" aria-hidden />Ships in 24 hrs</li>
        <li className="inline-flex items-center gap-1.5"><RotateCcw className="size-4 text-cyan" aria-hidden />7-day replacement</li>
        <li className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4 text-cyan" aria-hidden />Secure Razorpay checkout</li>
      </ul>
    </form>
  )
}

export default function ProductDetail() {
  const { slug = '' } = useParams()
  const product = getProduct(slug)
  const navigate = useNavigate()
  const { addToCart, toggleWishlist, isWishlisted } = useShop()
  const [qty, setQty] = useState(1)
  const [imgIndex, setImgIndex] = useState(0)
  const [tab, setTab] = useState<(typeof TABS)[number]>('Specifications')

  const jsonLd = useMemo(
    () =>
      product && {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        sku: product.sku,
        image: window.location.origin + product.image,
        description: product.description,
        brand: { '@type': 'Brand', name: product.brand },
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: product.price,
          availability: product.stock === 'out_of_stock' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
        },
      },
    [product],
  )
  useSeo({
    title: product ? `${product.name} — Buy Online in India` : 'Product not found',
    description: product ? `${product.name}. ${product.highlights.join(', ')}. SKU ${product.sku}. Specs and datasheet included.` : undefined,
    jsonLd: jsonLd || undefined,
  })

  if (!product) return <NotFound />

  const category = getCategory(product.category)
  const gallery = product.gallery ?? [product.image]
  const off = discountPercent(product.price, product.mrp)
  const wished = isWishlisted(product.id)
  const soldOut = product.stock === 'out_of_stock'
  const compatible = (product.compatibleWith ?? []).map(getProductById).filter((p): p is NonNullable<typeof p> => Boolean(p))
  const related = compatible.length ? compatible : products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)

  const share = async () => {
    const data = { title: product.name, url: window.location.href }
    if (navigator.share) await navigator.share(data).catch(() => undefined)
    else await navigator.clipboard?.writeText(data.url)
  }

  return (
    <>
      <div className="container-x space-y-6 pt-6 pb-16">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 text-xs text-fg-3">
            <li><Link to="/" className="hover:text-fg">Home</Link></li>
            <li aria-hidden><ChevronRight className="size-3.5" /></li>
            {category && (
              <>
                <li><Link to={`/category/${category.slug}`} className="hover:text-fg">{category.name}</Link></li>
                <li aria-hidden><ChevronRight className="size-3.5" /></li>
              </>
            )}
            <li className="line-clamp-1 text-fg" aria-current="page">{product.name}</li>
          </ol>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,620px)_minmax(0,1fr)] lg:gap-14">
          <div className="space-y-4">
            <div className="relative">
              <ZoomImage src={gallery[imgIndex]} alt={product.name} />
              <button type="button" onClick={share} aria-label="Share product" className="absolute right-5 top-5 grid size-10 place-items-center rounded-full bg-base/60 backdrop-blur-xl hover:bg-base/80">
                <Share2 className="size-[18px]" />
              </button>
            </div>
            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-3 sm:gap-4">
                {gallery.map((src, i) => (
                  <button
                    key={src + i}
                    type="button"
                    onClick={() => setImgIndex(i)}
                    aria-label={`Show image ${i + 1}`}
                    aria-pressed={imgIndex === i}
                    className={`grid aspect-[143/120] place-items-center overflow-hidden rounded-[14px] border bg-card transition ${imgIndex === i ? 'border-2 border-blue' : 'border-line hover:border-line-strong'}`}
                  >
                    <img src={src} alt="" className={isPhoto(src) ? 'size-full object-cover' : 'h-4/5 w-auto'} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {product.isBestseller && <Badge tone="best">BESTSELLER</Badge>}
              {product.isNew && <Badge tone="new">NEW</Badge>}
              <StockBadge status={product.stock} />
            </div>
            <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight sm:text-[36px] sm:leading-[42px]">{product.name}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
              <span className="font-display text-xs font-medium tracking-wide text-fg-3">SKU: {product.sku}</span>
              <span className="text-fg-2">Brand: {product.brand}</span>
              <Rating value={product.sampleRating} />
            </div>

            <div className="space-y-1.5 rounded-2xl border border-line bg-card px-5 py-[18px]">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-display text-[32px] font-bold tracking-tight">{formatINR(product.price)}</span>
                {off > 0 && <span className="text-fg-3 line-through">MRP {formatINR(product.mrp)}</span>}
                {off > 0 && <span className="text-sm font-semibold text-success">{off}% off</span>}
              </div>
              <p className="text-[13px] text-fg-3">Inclusive of all taxes · GST invoice available · Sample price</p>
            </div>

            <ul className="flex flex-wrap gap-2">
              {product.highlights.map((h) => (
                <li key={h} className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong px-2.5 py-1.5 text-xs font-medium text-fg-2">
                  <Cpu className="size-3.5 text-cyan" aria-hidden /> {h}
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-4 rounded-xl border border-line-strong px-3.5 py-3">
                <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="text-fg-2 hover:text-fg"><Minus className="size-[18px]" /></button>
                <span className="w-6 text-center font-semibold" aria-live="polite">{qty}</span>
                <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(99, q + 1))} className="text-fg-2 hover:text-fg"><Plus className="size-[18px]" /></button>
              </div>
              <Button variant="secondary" size="lg" disabled={soldOut} onClick={() => addToCart(product.id, qty)} icon={<ShoppingCart className="size-[18px]" />} className="flex-1">
                Add to Cart
              </Button>
              <Button
                size="lg"
                arrow
                disabled={soldOut}
                onClick={() => {
                  addToCart(product.id, qty)
                  navigate('/checkout')
                }}
                className="flex-1"
              >
                Buy Now
              </Button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-pressed={wished}
                aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
                className="grid size-[52px] place-items-center rounded-xl border border-line-strong transition hover:border-sale/60"
              >
                <Heart className={`size-5 ${wished ? 'fill-sale text-sale' : ''}`} />
              </button>
            </div>

            <DeliveryCheck />
          </div>
        </div>
      </div>

      <section className="container-x pb-20">
        <div role="tablist" aria-label="Product information" className="flex gap-8 overflow-x-auto border-b border-line">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative shrink-0 py-3 text-sm font-semibold transition ${tab === t ? 'text-fg' : 'text-fg-3 hover:text-fg-2'}`}>
              {t}
              {tab === t && <motion.span layoutId="pdp-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-cyan" />}
            </button>
          ))}
        </div>

        <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div role="tabpanel" aria-label={tab}>
            {tab === 'Specifications' && (
              <div className="overflow-hidden rounded-2xl border border-line">
                <dl>
                  {product.specs.map((s, i) => (
                    <div key={s.label} className={`grid gap-1 px-5 py-3.5 sm:grid-cols-[200px_1fr] sm:gap-6 ${i % 2 === 0 ? 'bg-card' : ''}`}>
                      <dt className="text-sm font-semibold text-fg-2">{s.label}</dt>
                      <dd className="text-[15px]">{s.value}</dd>
                    </div>
                  ))}
                </dl>
                {product.specSource && <p className="bg-warning/[0.08] px-5 py-3.5 text-[13px] text-warning">{product.specSource}</p>}
              </div>
            )}
            {tab === 'Description' && <p className="max-w-3xl text-[15px] leading-7 text-fg-2">{product.description}</p>}
            {tab === 'Datasheet' && (
              <p className="text-[15px] text-fg-2">
                {product.datasheetUrl ? 'Download the manufacturer datasheet from the panel on the right.' : 'A datasheet for this product has not been added yet.'}
              </p>
            )}
            {tab === 'Reviews' && (
              <div className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-fg-2">
                No verified reviews yet. Reviews will appear here only from customers who bought this product.
              </div>
            )}
          </div>

          <div className="space-y-5">
            {product.datasheetUrl && (
              <div className="space-y-4 rounded-2xl border border-line-strong bg-gradient-to-r from-blue-soft to-card p-6">
                <div className="flex items-center gap-3">
                  <FileDown className="size-7 text-cyan" aria-hidden />
                  <div>
                    <p className="text-sm font-semibold">Manufacturer datasheet</p>
                    <p className="text-[13px] text-fg-3">PDF · opens the manufacturer’s site</p>
                  </div>
                </div>
                <a href={product.datasheetUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-white/[0.04] px-[18px] py-[11px] text-sm font-semibold transition hover:border-blue/70 hover:bg-blue/10">
                  Download datasheet
                </a>
              </div>
            )}
            <div className="space-y-3 rounded-2xl border border-line bg-card p-6">
              <h2 className="font-display text-lg font-medium">Customer reviews</h2>
              <p className="text-[13px] leading-5 text-fg-2">No verified reviews yet. Reviews appear here only from customers who bought this product.</p>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="container-x pb-24">
          <SectionHeader overline={compatible.length ? 'Works great with' : 'You may also like'} title={compatible.length ? 'Compatible products' : 'Related products'} />
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </>
  )
}
