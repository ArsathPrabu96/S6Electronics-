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
          <stop offset="0" stopColor="#00D9FF" stopOpacity="0" />
          <stop offset="0.5" stopColor="#00D9FF" />
          <stop offset="1" stopColor="#1677FF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {TRACES.map((d, i) => (
          <g key={i}>
            <path d={d} stroke="#263244" strokeWidth="2" />
            <motion.path
              d={d}
              stroke="#1677FF"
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
          <circle key={i} cx={x} cy={y} r="5" fill="#0D1117" stroke="#00D9FF" strokeWidth="2" />
        ))}
      </g>
    </svg>
  );
}

export function Hero() {
  const reduce = useReducedMotion();
  const rise = (d: number) => ({
    initial: reduce ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay: d, ease: [0.16, 1, 0.3, 1] as const },
  });

  return (
    <section className="relative isolate overflow-hidden border-b border-line">
      <div className="pcb-grid absolute inset-0 -z-20 opacity-60 [mask-image:radial-gradient(ellipse_at_60%_40%,black_30%,transparent_75%)]" aria-hidden />
      <div className="absolute inset-0 -z-10 opacity-90">
        <CircuitField />
      </div>
      {/* keep traces quiet behind the headline so text stays readable */}
      <div className="absolute inset-y-0 left-0 -z-10 w-full bg-gradient-to-r from-bg via-bg/70 to-transparent lg:w-[55%]" aria-hidden />
      <div className="absolute -right-40 top-10 -z-10 size-[520px] rounded-full bg-primary/15 blur-[120px]" aria-hidden />

      <div className="container-x grid min-h-[min(88vh,760px)] items-center gap-10 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div className="relative">
          <motion.h1 {...rise(0.1)} className="font-display text-[clamp(2.6rem,7vw,5.2rem)] font-bold leading-[0.95] tracking-[-0.02em]">
            <span className="block">BUILD.</span>
            <span className="block">INNOVATE.</span>
            <span className="block bg-gradient-to-r from-cyan to-primary bg-clip-text text-transparent">CREATE.</span>
          </motion.h1>
          <motion.p {...rise(0.3)} className="mt-6 max-w-md text-lg text-muted">
            Everything you need to bring your electronic ideas to life.
          </motion.p>
          <motion.div {...rise(0.45)} className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/shop">Shop now</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#categories">
                Explore products
                <ArrowDown className="size-4" aria-hidden />
              </a>
            </Button>
          </motion.div>
          <motion.dl {...rise(0.6)} className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-6 text-sm">
            <div>
              <dt className="text-muted">Categories</dt>
              <dd className="font-display text-xl font-semibold">10</dd>
            </div>
            <div>
              <dt className="text-muted">Free shipping</dt>
              <dd className="font-display text-xl font-semibold">₹999+</dd>
            </div>
            <div>
              <dt className="text-muted">Payments</dt>
              <dd className="font-display text-xl font-semibold">UPI, cards</dd>
            </div>
          </motion.dl>
        </div>

        {/* board stack */}
        <div className="relative mx-auto aspect-[4/3.4] w-full max-w-[560px]">
          <motion.div
            initial={reduce ? false : { opacity: 0, scale: 0.92, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: -3 }}
            transition={{ duration: 1, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="glass absolute inset-x-[6%] top-[14%] rounded-[28px] p-2 shadow-[0_40px_80px_-30px_rgba(22,119,255,.55)]"
          >
            <ProductArt kind="board-esp32" className="w-full" title="ESP32 development board" />
          </motion.div>
          {[
            { kind: "sensor-ultrasonic", cls: "left-[-2%] top-[-2%] w-[42%] rotate-[-8deg]", d: 0.55, label: "HC-SR04 sensor" },
            { kind: "module-oled", cls: "right-[-3%] top-[0%] w-[34%] rotate-[7deg]", d: 0.7, label: "OLED display" },
            { kind: "motor-servo", cls: "right-[2%] bottom-[-2%] w-[40%] rotate-[4deg]", d: 0.85, label: "Servo motor" },
            { kind: "module-rfid", cls: "left-[2%] bottom-[0%] w-[34%] rotate-[-5deg]", d: 1, label: "RFID module" },
          ].map((p) => (
            <motion.div
              key={p.kind}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: p.d, ease: [0.16, 1, 0.3, 1] }}
              className={`absolute ${p.cls}`}
            >
              <motion.div
                animate={reduce ? undefined : { y: [0, -6, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: p.d }}
                className="card rounded-2xl bg-card/90 p-1.5 shadow-xl shadow-black/50"
              >
                <ProductArt kind={p.kind} className="w-full" title={p.label} />
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
