import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ProductArt } from "@/components/product/ProductArt";

/*
 * The one bold moment on the site: a live circuit. Traces route from the
 * headline area into a central ESP32 board, with signals pulsing along them.
 * Peripheral parts (sensor, OLED, servo) sit on the trace ends like a schematic.
 */

const TRACES = [
  "M0 120 H180 L220 160 H330",
  "M0 300 H140 L190 250 H330",
  "M0 420 H210 L250 380 H360",
  "M900 110 H760 L720 150 H620",
  "M900 470 H780 L740 430 H600",
  "M470 0 V90 L440 120 V170",
  "M520 600 V500 L550 470 V420",
];

function CircuitField() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="trace-pulse" x1="0" x2="1">
          <stop offset="0" stopColor="#F7D774" stopOpacity="0" />
          <stop offset="0.5" stopColor="#F7D774" />
          <stop offset="1" stopColor="#D4AF37" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {TRACES.map((d, i) => (
          <g key={i}>
            <path d={d} stroke="#263244" strokeWidth="2" />
            <motion.path
              d={d}
              stroke="#D4AF37"
              strokeOpacity="0.5"
              strokeWidth="2"
              initial={{ pathLength: reduce ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.4, delay: 0.2 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
            />
            {!reduce && (
              <path
                d={d}
                stroke="url(#trace-pulse)"
                strokeWidth="3"
                strokeDasharray="40 360"
                className="animate-trace"
                style={{ animationDelay: `${i * -0.85}s` }}
              />
            )}
          </g>
        ))}
        {/* vias at trace ends */}
        {[
          [330, 160], [330, 250], [360, 380], [620, 150], [600, 430], [440, 170], [550, 420],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="5" fill="#110F0B" stroke="#F7D774" strokeWidth="2" />
        ))}
      </g>
    </svg>
  );
}

export function HeroTile({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const rise = (d: number) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay: d, ease: [0.16, 1, 0.3, 1] as const },
  });

  return (
    <section className={`tile isolate flex flex-col justify-between bg-bg-2 ${className ?? ""}`} aria-labelledby="hero-title">
      <div className="pcb-grid absolute inset-0 -z-20 opacity-50 [mask-image:radial-gradient(ellipse_at_70%_45%,black_25%,transparent_75%)]" aria-hidden />
      <div className="absolute inset-0 -z-10 opacity-90">
        <CircuitField />
      </div>
      {/* keep traces quiet behind the headline */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-bg-2 via-bg-2/80 to-transparent sm:via-bg-2/60" aria-hidden />
      <div className="absolute -right-24 top-1/3 -z-10 size-[420px] rounded-full bg-primary/20 blur-[110px]" aria-hidden />

      <div className="relative grid flex-1 items-center gap-6 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:p-12">
        <div>
          <motion.p {...rise(0)} className="led text-sm text-muted">
            Components, boards and kits for makers in India
          </motion.p>
          <motion.h1 id="hero-title" {...rise(0.1)} className="mt-5 font-display text-[clamp(2.7rem,6.4vw,5.4rem)] font-bold leading-[0.92] tracking-[-0.03em]">
            <span className="block">BUILD.</span>
            <span className="block">INNOVATE.</span>
            <span className="block text-accent">CREATE.</span>
          </motion.h1>
          <motion.p {...rise(0.3)} className="mt-6 max-w-md text-lg text-muted">
            ESP32 and Arduino boards, sensors, modules and tools, shipped across India with full specs on every product page.
          </motion.p>
          <motion.div {...rise(0.45)} className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-full">
              <Link to="/shop">Shop now</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full bg-bg-2/60 backdrop-blur">
              <a href="#categories">
                Explore products
                <ArrowDown className="size-4" aria-hidden />
              </a>
            </Button>
          </motion.div>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.94, rotate: -4 }}
          animate={{ opacity: 1, scale: 1, rotate: -3 }}
          transition={{ duration: 1, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto hidden w-full max-w-[440px] sm:block"
        >
          <div className="glass rounded-[26px] p-2 shadow-[0_40px_80px_-30px_rgba(212,175,55,.6)]">
            <ProductArt kind="board-esp32" className="w-full" title="ESP32 development board" />
          </div>
          <motion.div
            animate={reduce ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -bottom-8 -left-6 w-[42%] rotate-[-6deg] rounded-2xl border border-line bg-card p-1.5 shadow-xl shadow-black/50"
          >
            <ProductArt kind="sensor-ultrasonic" className="w-full" title="Ultrasonic distance sensor" />
          </motion.div>
          <motion.div
            animate={reduce ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
            className="absolute -right-4 -top-8 w-[34%] rotate-[7deg] rounded-2xl border border-line bg-card p-1.5 shadow-xl shadow-black/50"
          >
            <ProductArt kind="module-oled" className="w-full" title="OLED display module" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
