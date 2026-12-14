import { motion, useReducedMotion } from 'framer-motion'
import { BadgeCheck, FileText, Headset, Lock, Mail, ShieldCheck, ShoppingCart, Tag, Truck } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CircuitBackground } from '../components/CircuitBackground'
import { CategoryCard } from '../components/product/CategoryCard'
import { ProductCard } from '../components/product/ProductCard'
import { Reveal } from '../components/Reveal'
import { SectionHeader } from '../components/SectionHeader'
import { Button, ButtonLink } from '../components/ui/Button'
import { categories } from '../data/categories'
import { getProduct, products } from '../data/products'
import { useSeo } from '../hooks/useSeo'
import { formatINR } from '../lib/format'
import { useShop } from '../store/ShopContext'

const floatItems = [
  { src: '/products/esp32.svg', cls: 'right-[22%] top-[14%] w-[300px] xl:w-[360px]', delay: 0, rotate: -8 },
  { src: '/products/uno.svg', cls: 'right-[2%] top-[6%] w-[220px]', delay: 0.8, rotate: 10 },
  { src: '/products/ultrasonic.svg', cls: 'right-[4%] top-[52%] w-[200px]', delay: 1.4, rotate: -6 },
  { src: '/products/oled.svg', cls: 'right-[42%] top-[56%] w-[150px]', delay: 2, rotate: 8 },
]

function Hero() {
  const reduce = useReducedMotion()
  const { addToCart } = useShop()
  const esp = getProduct('esp32-devkit-v1-30-pin')

  return (
    <section className="relative overflow-hidden border-b border-line bg-[radial-gradient(ellipse_at_70%_40%,#0f2a52_0%,#080b12_60%)]">
      <CircuitBackground />
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] lg:block" aria-hidden>
        {floatItems.map((f) => (
          <motion.img
            key={f.src}
            src={f.src}
            alt=""
            className={`absolute drop-shadow-[0_30px_40px_rgba(22,119,255,0.25)] ${f.cls}`}
            initial={reduce ? false : { opacity: 0, y: 40, rotate: f.rotate }}
            animate={reduce ? { rotate: f.rotate } : { opacity: 1, y: [0, -12, 0], rotate: f.rotate }}
            transition={reduce ? undefined : { opacity: { duration: 0.8, delay: f.delay * 0.3 }, y: { duration: 6, delay: f.delay, repeat: Infinity, ease: 'easeInOut' } }}
          />
        ))}
      </div>

      <div className="container-x relative grid min-h-[560px] items-center py-16 lg:min-h-[640px]">
        <motion.div
          className="max-w-[600px] space-y-7"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan/35 bg-cyan/[0.08] px-3 py-1.5">
            <span className="size-1.5 animate-pulse rounded-full bg-cyan" />
            <span className="overline">India’s store for makers & engineers</span>
          </span>
          <h1 className="font-display text-[44px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-6xl lg:text-[76px]">
            BUILD. INNOVATE.
            <br />
            <span className="text-gradient">CREATE.</span>
          </h1>
          <p className="max-w-[520px] text-base leading-7 text-fg-2 sm:text-[17px]">
            Everything you need to bring your electronic ideas to life — microcontrollers, sensors, modules and tools, shipped across India.
          </p>
          <div className="flex flex-wrap gap-3.5">
            <ButtonLink to="/categories" size="lg" arrow>Explore Products</ButtonLink>
            <ButtonLink to="/shop" size="lg" variant="secondary">Shop Now</ButtonLink>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-fg-2">
            <li className="inline-flex items-center gap-2"><FileText className="size-4 text-cyan" aria-hidden />Datasheets & specs</li>
            <li className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-cyan" aria-hidden />GST invoice</li>
            <li className="inline-flex items-center gap-2"><Truck className="size-4 text-cyan" aria-hidden />Pan-India delivery</li>
          </ul>
        </motion.div>

        {esp && (
          <motion.div
            className="glass absolute bottom-10 right-8 hidden items-center gap-3.5 rounded-2xl py-3 pl-3 pr-4 lg:flex"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.6 }}
          >
            <img src={esp.image} alt="" className="size-14 rounded-lg bg-card" />
            <Link to={`/product/${esp.slug}`} className="leading-tight">
              <span className="block text-sm font-semibold">ESP32 DevKit V1 · 30-pin</span>
              <span className="font-display text-xs text-cyan">{formatINR(esp.price)} · sample price</span>
            </Link>
            <button type="button" aria-label="Add ESP32 DevKit V1 to cart" onClick={() => addToCart(esp.id)} className="grid size-9 place-items-center rounded-[10px] bg-blue transition hover:brightness-110">
              <ShoppingCart className="size-4" />
            </button>
          </motion.div>
        )}
      </div>
    </section>
  )
}

const featuredTabs = [
  { label: 'All', match: () => true },
  { label: 'Microcontrollers', match: (c: string) => c === 'microcontrollers' || c === 'development-boards' },
  { label: 'Sensors', match: (c: string) => c === 'sensors' },
  { label: 'Modules', match: (c: string) => c === 'electronic-modules' },
]

function FeaturedProducts() {
  const [active, setActive] = useState(0)
  const list = useMemo(
    () => [...products].sort((a, b) => b.popularity - a.popularity).filter((p) => featuredTabs[active].match(p.category)).slice(0, 4),
    [active],
  )

  return (
    <section className="container-x pb-24">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="overline">Hand-picked</p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-[36px] sm:leading-[42px]">Featured products</h2>
        </div>
        <div role="tablist" aria-label="Filter featured products" className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-card p-1">
          {featuredTabs.map((t, i) => (
            <button
              key={t.label}
              role="tab"
              aria-selected={active === i}
              onClick={() => setActive(i)}
              className={`relative whitespace-nowrap rounded-[9px] px-3.5 py-2 text-sm font-semibold transition ${active === i ? 'text-white' : 'text-fg-2 hover:text-fg'}`}
            >
              {active === i && <motion.span layoutId="featured-tab" className="absolute inset-0 rounded-[9px] bg-blue" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
      </div>
      <ProductGrid list={list} />
    </section>
  )
}

function ProductGrid({ list }: { list: typeof products }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
      {list.map((p, i) => (
        <Reveal key={p.id} delay={i * 0.06}>
          <ProductCard product={p} />
        </Reveal>
      ))}
    </div>
  )
}

function ProductRow({ overline, title, to, list }: { overline: string; title: string; to: string; list: typeof products }) {
  return (
    <section className="container-x pb-24">
      <SectionHeader overline={overline} title={title} cta={{ label: 'View all', to }} />
      <ProductGrid list={list} />
    </section>
  )
}

/** Countdown to the end of the sample offer. Replace OFFER_ENDS with the real campaign date from the banners table. */
const OFFER_ENDS = new Date('2027-01-31T23:59:59+05:30').getTime()

function useCountdown(target: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000 * 30)
    return () => clearInterval(id)
  }, [])
  const diff = Math.max(0, target - now)
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    mins: Math.floor((diff / 60_000) % 60),
  }
}

function OfferBanner() {
  const { days, hours, mins } = useCountdown(OFFER_ENDS)
  return (
    <section className="container-x pb-24">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl border border-cyan/25 bg-[linear-gradient(100deg,#0d1f42_0%,#0f3d8c_60%,#008cbf_100%)] p-8 sm:p-16">
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1280 340" preserveAspectRatio="xMidYMid slice" aria-hidden>
            <g stroke="#00D9FF" strokeOpacity="0.18" strokeWidth="1.5" fill="none">
              <path d="M640 0v60h80l40 40h200l30-30h290M700 340v-70h120l40-40h160l40 40h220M560 340v-40h-60l-30-30h-120M1280 160h-120l-30 30h-90" />
            </g>
          </svg>
          <div className="relative max-w-xl space-y-5">
            <span className="inline-block rounded-md bg-cyan px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-base">Limited-time deal · sample</span>
            <h2 className="font-display text-4xl font-bold tracking-tight sm:text-[52px] sm:leading-[58px]">Starter kits, up to 30% off</h2>
            <p className="text-fg-2 sm:text-[17px]">ESP32, Arduino and IoT starter kits with everything needed for your first build. Offer terms shown at launch.</p>
            <div className="flex flex-wrap items-center gap-4">
              <ButtonLink to="/offers" size="lg" arrow>Shop the deal</ButtonLink>
              <div className="flex gap-2" aria-label={`Offer ends in ${days} days ${hours} hours ${mins} minutes`}>
                {[[days, 'Days'], [hours, 'Hrs'], [mins, 'Min']].map(([n, l]) => (
                  <div key={l} className="min-w-14 rounded-[10px] border border-white/10 bg-base/50 px-3 py-2 text-center">
                    <div className="font-display text-2xl font-medium tabular-nums">{String(n).padStart(2, '0')}</div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-2">{l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <img src="/products/kit.svg" alt="" className="pointer-events-none absolute -right-6 top-6 hidden w-[300px] animate-[float_7s_ease-in-out_infinite] md:block lg:right-28" />
          <img src="/products/esp32.svg" alt="" className="pointer-events-none absolute bottom-0 right-0 hidden w-[180px] -rotate-6 lg:block" />
        </div>
      </Reveal>
    </section>
  )
}

const reasons = [
  { icon: BadgeCheck, title: 'Quality-tested products', text: 'Every batch is checked before it reaches our shelves.' },
  { icon: Tag, title: 'Competitive pricing', text: 'Fair maker-friendly prices with bulk discounts for labs.' },
  { icon: Truck, title: 'Reliable shipping', text: 'Tracked delivery to the PIN codes we serve across India.' },
  { icon: Lock, title: 'Secure payments', text: 'UPI, cards and net banking through Razorpay.' },
  { icon: FileText, title: 'Technical information', text: 'Pinouts, specs and datasheets on every product page.' },
  { icon: Headset, title: 'Customer support', text: 'Real engineers to help you pick the right part.' },
]

function WhyChoose() {
  return (
    <section className="container-x pb-24">
      <SectionHeader overline="Why SYN6" title="Built for people who build" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {reasons.map(({ icon: Icon, title, text }, i) => (
          <Reveal key={title} delay={i * 0.05}>
            <div className="h-full rounded-2xl border border-line bg-card p-6 transition hover:border-blue/50">
              <div className="mb-4 inline-grid size-11 place-items-center rounded-xl bg-blue/15">
                <Icon className="size-[22px] text-cyan" aria-hidden />
              </div>
              <h3 className="font-display text-lg font-medium">{title}</h3>
              <p className="mt-2 text-[15px] leading-6 text-fg-2">{text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Newsletter() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'invalid' | 'queued'>('idle')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setStatus('invalid')
    // Phase 2: POST /api/newsletter (newsletter_subscribers table). Not sent anywhere yet.
    setStatus('queued')
  }
  return (
    <section className="container-x pb-24">
      <Reveal>
        <div className="flex flex-col gap-6 rounded-3xl border border-line bg-elevated p-8 sm:p-14 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <p className="overline">Newsletter</p>
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-[36px] sm:leading-[42px]">New parts, project ideas & deals</h2>
            <p className="text-fg-2">One email a fortnight. Unsubscribe anytime.</p>
          </div>
          <form onSubmit={submit} noValidate className="w-full lg:w-[460px]">
            <div className="flex items-center gap-2.5 rounded-[14px] border border-line-strong bg-base py-1.5 pl-4 pr-1.5 focus-within:border-blue">
              <Mail className="size-[18px] shrink-0 text-fg-3" aria-hidden />
              <label htmlFor="newsletter-email" className="sr-only">Email address</label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setStatus('idle')
                }}
                placeholder="you@example.com"
                className="min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-fg-3 focus:outline-none"
                aria-invalid={status === 'invalid'}
              />
              <Button type="submit">Subscribe</Button>
            </div>
            <p className="mt-2 min-h-5 text-sm" role="status">
              {status === 'invalid' && <span className="text-sale">Please enter a valid email address.</span>}
              {status === 'queued' && <span className="text-fg-2">Thanks! Sign-ups go live once the backend is connected (Phase 2).</span>}
            </p>
          </form>
        </div>
      </Reveal>
    </section>
  )
}

export default function Home() {
  useSeo({
    title: 'Microcontrollers, Sensors & IoT Components in India',
    description:
      'Shop ESP32 development boards, Arduino components, IoT sensors, RFID modules, robotics kits and tools. Powering Ideas. Building Innovation.',
  })
  const best = products.filter((p) => p.isBestseller).slice(0, 4)
  const fresh = [...products].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 4)

  return (
    <>
      <Hero />
      <section className="container-x py-20">
        <SectionHeader overline="Categories" title="Shop by category" cta={{ label: 'All categories', to: '/categories' }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
          {categories.map((c, i) => (
            <Reveal key={c.slug} delay={(i % 5) * 0.05}>
              <CategoryCard category={c} />
            </Reveal>
          ))}
        </div>
      </section>
      <FeaturedProducts />
      <ProductRow overline="Most popular" title="Best sellers" to="/best-sellers" list={best} />
      <ProductRow overline="Just landed" title="New arrivals" to="/new-arrivals" list={fresh} />
      <OfferBanner />
      <WhyChoose />
      <Newsletter />
    </>
  )
}
