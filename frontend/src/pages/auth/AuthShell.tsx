import { useRef, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import { Seo } from "@/components/seo/Seo";
import { ProductArt } from "@/components/product/ProductArt";
import { Logo } from "@/components/brand/Logo";

/*
 * Sign-in scene: electronics float around a glossy gold-rimmed glass card.
 * Parts sit at different depths (d: 0 far … 1 near). Far parts are smaller, blurred and
 * dimmer, and move less with the pointer, which gives the parallax its depth.
 * Everything holds still under prefers-reduced-motion.
 */

type Part = { kind: string; label: string; pos: CSSProperties; w: number; d: number; rot: string; dur: number; mobile?: boolean };

const PARTS: Part[] = [
  { kind: "board-esp32", label: "ESP32 board", pos: { left: "3%", top: "7%" }, w: 270, d: 1, rot: "rotateX(22deg) rotateY(-24deg) rotateZ(-10deg)", dur: 9, mobile: true },
  { kind: "board-uno", label: "Arduino UNO", pos: { right: "2%", top: "5%" }, w: 290, d: 0.85, rot: "rotateX(18deg) rotateY(26deg) rotateZ(8deg)", dur: 11, mobile: true },
  { kind: "sensor-ultrasonic", label: "Ultrasonic sensor", pos: { left: "6%", bottom: "5%" }, w: 230, d: 0.9, rot: "rotateX(-16deg) rotateY(-20deg) rotateZ(6deg)", dur: 10, mobile: true },
  { kind: "module-oled", label: "OLED display", pos: { right: "8%", bottom: "7%" }, w: 200, d: 1, rot: "rotateX(-20deg) rotateY(22deg) rotateZ(-6deg)", dur: 8, mobile: true },
  { kind: "power-buck", label: "Buck converter", pos: { left: "1%", top: "44%" }, w: 180, d: 0.6, rot: "rotateY(-34deg) rotateZ(4deg)", dur: 12 },
  { kind: "module-relay", label: "Relay module", pos: { right: "1%", top: "43%" }, w: 190, d: 0.65, rot: "rotateY(32deg) rotateZ(-5deg)", dur: 13 },
  { kind: "motor-servo", label: "Servo motor", pos: { left: "19%", top: "30%" }, w: 160, d: 0.45, rot: "rotateX(14deg) rotateY(-18deg) rotateZ(-14deg)", dur: 14 },
  { kind: "board-nano", label: "Arduino Nano", pos: { right: "19%", top: "33%" }, w: 170, d: 0.4, rot: "rotateX(-12deg) rotateY(20deg) rotateZ(18deg)", dur: 12 },
  { kind: "module-rfid", label: "RFID module", pos: { left: "27%", top: "2%" }, w: 150, d: 0.3, rot: "rotateX(30deg) rotateZ(-6deg)", dur: 15 },
  { kind: "board-pico", label: "Pico board", pos: { right: "28%", top: "1%" }, w: 150, d: 0.3, rot: "rotateX(28deg) rotateZ(10deg)", dur: 16 },
  { kind: "breadboard", label: "Breadboard", pos: { left: "24%", bottom: "2%" }, w: 200, d: 0.35, rot: "rotateX(-28deg) rotateZ(5deg)", dur: 15 },
  { kind: "component-resistor", label: "Resistors", pos: { right: "25%", bottom: "3%" }, w: 150, d: 0.3, rot: "rotateX(-26deg) rotateZ(-12deg)", dur: 13 },
];

const TRACES = [
  "M0 140 H260 L300 180 H470",
  "M0 520 H220 L270 470 H440",
  "M1200 130 H930 L890 170 H730",
  "M1200 560 H960 L920 520 H760",
  "M600 0 V120 L570 150 V210",
  "M600 800 V680 L630 650 V600",
];

function Traces({ still }: { still: boolean }) {
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="auth-pulse" x1="0" x2="1">
          <stop offset="0" stopColor="#F7D774" stopOpacity="0" />
          <stop offset="0.5" stopColor="#F7D774" />
          <stop offset="1" stopColor="#D4AF37" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {TRACES.map((d, i) => (
          <g key={i}>
            <path d={d} stroke="#D4AF37" strokeOpacity="0.22" strokeWidth="2" />
            {!still && (
              <path d={d} stroke="url(#auth-pulse)" strokeWidth="3" strokeDasharray="50 450" className="animate-trace" style={{ animationDelay: `${i * -1.1}s` }} />
            )}
          </g>
        ))}
        {[[470, 180], [440, 470], [730, 170], [760, 520], [570, 210], [630, 600]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="5" fill="#110F0B" stroke="#F7D774" strokeOpacity="0.7" strokeWidth="2" />
        ))}
      </g>
    </svg>
  );
}

function FloatingPart({ p, mx, my, still }: { p: Part; mx: MotionValue<number>; my: MotionValue<number>; still: boolean }) {
  const x = useTransform(mx, (v) => v * -46 * p.d);
  const y = useTransform(my, (v) => v * -34 * p.d);
  const scale = 0.55 + p.d * 0.45;
  return (
    <motion.div
      className={`absolute ${p.mobile ? "max-lg:!w-[120px]" : "hidden lg:block"}`}
      style={{ ...p.pos, width: p.w * scale, x, y, zIndex: Math.round(p.d * 10) }}
      aria-hidden
    >
      <div
        className={still ? "" : "auth-float"}
        style={{
          transform: `perspective(900px) ${p.rot}`,
          filter: `blur(${(1 - p.d) * 2.6}px) drop-shadow(0 ${18 * p.d}px ${26 * p.d}px rgba(0,0,0,.65))`,
          opacity: 0.35 + p.d * 0.6,
          animationDuration: `${p.dur}s`,
          animationDelay: `${-p.dur * p.d}s`,
        }}
      >
        <ProductArt kind={p.kind} className="w-full" title={p.label} bare />
      </div>
    </motion.div>
  );
}

const GOO_COLOR = { idle: "#d4af37", success: "#22c55e", error: "#f0525f" } as const;
const BLOBS: { cls: string; delay: number }[] = [
  { cls: "left-0 top-[22%] h-24 w-12", delay: 0 },
  { cls: "right-0 top-[10%] h-16 w-14", delay: -3 },
  { cls: "right-1 bottom-[24%] h-28 w-12", delay: -6 },
  { cls: "left-1 bottom-[10%] h-14 w-16", delay: -1.5 },
  { cls: "left-[38%] bottom-0 h-12 w-24", delay: -4.5 },
  { cls: "left-[60%] top-0 h-10 w-20", delay: -7.5 },
];

export function AuthShell({
  title,
  sub,
  children,
  footer,
  status = "idle",
}: {
  title: string;
  sub: string;
  children: ReactNode;
  footer?: ReactNode;
  status?: "idle" | "success" | "error";
}) {
  const reduce = !!useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const mxRaw = useMotionValue(0);
  const myRaw = useMotionValue(0);
  const mx = useSpring(mxRaw, { stiffness: 60, damping: 18 });
  const my = useSpring(myRaw, { stiffness: 60, damping: 18 });
  const rotY = useTransform(mx, (v) => v * 7);
  const rotX = useTransform(my, (v) => v * -7);

  function onMove(e: React.PointerEvent) {
    if (reduce || e.pointerType !== "mouse" || !stage.current) return;
    const r = stage.current.getBoundingClientRect();
    mxRaw.set(((e.clientX - r.left) / r.width) * 2 - 1);
    myRaw.set(((e.clientY - r.top) / r.height) * 2 - 1);
    // move the glossy highlight to follow the pointer across the card
    if (card.current) {
      const c = card.current.getBoundingClientRect();
      card.current.style.setProperty("--gx", `${((e.clientX - c.left) / c.width) * 100}%`);
      card.current.style.setProperty("--gy", `${((e.clientY - c.top) / c.height) * 100}%`);
    }
  }
  function onLeave() {
    mxRaw.set(0);
    myRaw.set(0);
  }

  return (
    <div className="container-x py-4">
      <Seo title={title} noindex />
      <div
        ref={stage}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="tile isolate flex min-h-[calc(100dvh-9rem)] items-center justify-center overflow-hidden bg-bg px-4 py-28 sm:py-16"
      >
        {/* backdrop: grid, gold haze, circuit traces */}
        <div className="pcb-grid absolute inset-0 -z-30 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" aria-hidden />
        <div className="absolute inset-0 -z-30 bg-[radial-gradient(ellipse_50%_45%_at_50%_50%,rgba(212,175,55,.16),transparent_70%)]" aria-hidden />
        <div className="absolute inset-0 -z-20" aria-hidden>
          <Traces still={reduce} />
        </div>
        <div className="absolute inset-0 -z-10" aria-hidden>
          {PARTS.map((p) => (
            <FloatingPart key={p.kind} p={p} mx={mx} my={my} still={reduce} />
          ))}
        </div>

        {/* the glossy card */}
        <div className="relative z-20 w-full max-w-[27rem] [perspective:1400px]">
          <motion.div
            ref={card}
            style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
            initial={reduce ? false : { opacity: 0, y: 30, rotateX: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="auth-card"
          >
            <div className="auth-card-inner px-6 py-8 sm:px-9 sm:py-10">
              <div className="flex items-center justify-between">
                <Logo />
                <span className="led text-xs text-muted">Secure sign-in</span>
              </div>
              <h1 className="mt-8 text-3xl font-semibold">{title}</h1>
              <p className="mt-2 text-muted">{sub}</p>
              <div className="mt-7">{children}</div>
              {footer && <div className="mt-6 text-sm text-muted">{footer}</div>}
              <p className="mt-8 border-t border-white/5 pt-5 text-xs text-muted">
                By continuing you agree to our <Link to="/terms" className="text-accent hover:underline">terms</Link> and{" "}
                <Link to="/privacy" className="text-accent hover:underline">privacy policy</Link>.
              </p>
            </div>
          </motion.div>
          {/* liquid pool: gooey blobs that merge around the card; colour follows the form status */}
          <svg width="0" height="0" className="absolute" aria-hidden>
            <filter id="auth-goo">
              <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="b" />
              <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" />
            </filter>
          </svg>
          <div
            className="goo-pool pointer-events-none absolute -inset-6 -z-10 opacity-45"
            style={{ "--goo": GOO_COLOR[status] } as React.CSSProperties}
            aria-hidden
          >
            <div className="absolute inset-6 rounded-[28px] bg-[var(--goo)] transition-colors duration-500" />
            {BLOBS.map((b, i) => (
              <span key={i} className={`goo-blob ${b.cls}`} style={{ animationDelay: `${b.delay}s`, animationPlayState: reduce ? "paused" : undefined }} />
            ))}
          </div>
          <div className="pointer-events-none absolute -bottom-10 left-1/2 h-16 w-4/5 -translate-x-1/2 rounded-[50%] blur-3xl transition-colors duration-500" style={{ background: GOO_COLOR[status], opacity: 0.25 }} aria-hidden />
        </div>
      </div>
    </div>
  );
}

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input type="password" className="field" maxLength={128} {...props} />;
}
