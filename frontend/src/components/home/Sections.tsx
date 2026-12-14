import { Link } from "react-router-dom";
import { motion, useInView, useReducedMotion, animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { BadgeCheck, CreditCard, FileText, Headphones, IndianRupee, Truck } from "lucide-react";
import type { Category, Product } from "@/types";
import { CategoryIcon } from "@/components/layout/CategoryIcon";
import { ProductGrid } from "@/components/product/ProductCard";
import { ProductArt } from "@/components/product/ProductArt";
import { SectionHeading } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";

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

export function categoryArt(slug: string) {
  return CATEGORY_ART[slug] ?? "board-esp32";
}

export function CategoryCard({ c, index = 0 }: { c: Category; index?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay: (index % 5) * 0.06 }}
    >
      <Link
        to={`/category/${c.slug}`}
        className="group card flex h-full flex-col overflow-hidden transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-cyan/40"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-bg-2">
          <ProductArt kind={categoryArt(c.slug)} className="size-full transition-transform duration-500 group-hover:scale-105" title={c.name} />
          <span className="absolute left-3 top-3 grid size-9 place-items-center rounded-lg border border-line bg-bg/80 text-cyan backdrop-blur">
            <CategoryIcon name={c.icon} className="size-4" />
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="font-display text-base font-semibold">{c.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted">{c.description}</p>
          <span className="mt-auto pt-3 text-sm font-medium text-cyan group-hover:underline">Explore {c.name.toLowerCase()}</span>
        </div>
      </Link>
    </motion.div>
  );
}

export function ShopByCategory({ categories }: { categories: Category[] | null }) {
  return (
    <section id="categories" className="container-x mt-20">
      <SectionHeading
        title="Shop by category"
        sub="From single resistors to complete robot kits, organised the way engineers look for parts."
        action={
          <Button asChild variant="outline" size="sm">
            <Link to="/categories">All categories</Link>
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-5">
        {categories
          ? categories.map((c, i) => <CategoryCard key={c.slug} c={c} index={i} />)
          : Array.from({ length: 10 }).map((_, i) => <div key={i} className="skeleton aspect-[4/5]" />)}
      </div>
    </section>
  );
}

export function ProductRail({ title, sub, to, products, note }: { title: string; sub: string; to: string; products: Product[] | null; note?: string }) {
  return (
    <section className="container-x mt-20">
      <SectionHeading
        title={title}
        sub={sub}
        action={
          <Button asChild variant="outline" size="sm">
            <Link to={to}>View all</Link>
          </Button>
        }
      />
      <ProductGrid products={products} loading={!products} count={4} />
      {note && <p className="mt-3 text-xs text-muted">{note}</p>}
    </section>
  );
}

export function OfferBanner() {
  return (
    <section className="container-x mt-20">
      <div className="relative overflow-hidden rounded-[var(--radius-panel)] border border-primary/40 bg-gradient-to-br from-[#0d2a5c] via-card to-card">
        <div className="pcb-grid absolute inset-0 opacity-30" aria-hidden />
        <div className="relative grid items-center gap-6 p-8 md:grid-cols-[1.2fr_1fr] md:p-12">
          <div>
            <p className="text-sm font-medium text-cyan">Maker deal</p>
            <h2 className="mt-2 text-3xl font-bold md:text-4xl">Up to 40% off sensors and modules</h2>
            <p className="mt-3 max-w-md text-muted">
              Stock up on the parts every build needs. Add <span className="font-mono text-fg">SYN6WELCOME</span> at checkout for an extra 10% off your first order above ₹499.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/offers">Shop offers</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/category/sensors">Browse sensors</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted">Sample promotion for the preview store.</p>
          </div>
          <div className="relative hidden aspect-[4/3] md:block">
            <ProductArt kind="sensor-dht" className="absolute left-0 top-0 w-3/5 -rotate-6" title="DHT22 sensor" />
            <ProductArt kind="module-relay" className="absolute bottom-0 right-0 w-3/5 rotate-6" title="Relay module" />
          </div>
        </div>
      </div>
    </section>
  );
}

const WHY = [
  { icon: BadgeCheck, title: "Quality-tested parts", body: "Boards and modules are checked before dispatch, so what you plug in works the first time." },
  { icon: IndianRupee, title: "Fair pricing", body: "Clear prices in rupees with GST included. No surprise charges at checkout." },
  { icon: Truck, title: "Reliable shipping", body: "Tracked delivery across India, free on orders above ₹999." },
  { icon: CreditCard, title: "Secure payments", body: "Pay by UPI, card or net banking through Razorpay. We never store card details." },
  { icon: FileText, title: "Real technical data", body: "Voltages, interfaces and pinouts on every product page, with datasheets where available." },
  { icon: Headphones, title: "Help from engineers", body: "Stuck on wiring or compatibility? Ask us before you buy." },
];

export function WhyChoose() {
  return (
    <section className="container-x mt-24">
      <SectionHeading title="Why build with SYN6" sub="A parts store run with the same care you put into a schematic." />
      <div className="grid gap-px overflow-hidden rounded-[var(--radius-panel)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {WHY.map((w) => (
          <div key={w.title} className="bg-card p-6">
            <w.icon className="size-6 text-cyan" aria-hidden />
            <h3 className="mt-4 font-display text-lg font-semibold">{w.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{w.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration: 1.2, ease: "easeOut", onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to, reduce]);
  return (
    <span ref={ref}>
      {v.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}
