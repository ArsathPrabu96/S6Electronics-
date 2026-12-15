import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type InputHTMLAttributes } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Liquid input: a gold liquid with a moving wave surface sits behind the text.
 *  - empty: the liquid sits below the field; focused: it rises a little; filled: it fills the field
 *  - `level` (0..1) overrides that, e.g. password strength on sign-up
 *  - tone "valid" turns it green and draws a tick; tone "error" turns it red
 *  - `drop` (a changing key + count) makes `count` password dots fall out of the field
 *    and shakes it. The parent clears the value at the same time.
 */

export type LiquidTone = "idle" | "valid" | "error";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value"> & {
  value: string;
  tone?: LiquidTone;
  level?: number;
  drop?: { key: number; count: number } | null;
};

function Wave({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 200 10" preserveAspectRatio="none" className={className} aria-hidden>
      <path d="M0 5 Q12.5 0 25 5 T50 5 T75 5 T100 5 T125 5 T150 5 T175 5 T200 5 V10 H0Z" fill="currentColor" />
    </svg>
  );
}

export function Tick({ className }: { className?: string }) {
  return (
    <motion.span
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.4, opacity: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 22 }}
      className={cn("grid size-6 place-items-center rounded-full bg-success text-bg", className)}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: 0.08 }} />
      </svg>
    </motion.span>
  );
}

type Dot = { x: number; dx: number; fall: number; spin: number; delay: number };

export const LiquidInput = forwardRef<HTMLInputElement, Props>(function LiquidInput(
  { value, tone = "idle", level, drop, type, className, onFocus, onBlur, ...rest },
  ref,
) {
  const reduce = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  const [focused, setFocused] = useState(false);
  const [show, setShow] = useState(false);
  const [dots, setDots] = useState<{ key: number; top: number; size: number; list: Dot[] } | null>(null);
  const shake = useAnimationControls();
  const isPassword = type === "password";

  // password dots fall out when `drop` changes
  useEffect(() => {
    if (!drop || !input.current) return;
    shake.start({ x: [0, -10, 9, -6, 5, -2, 0], transition: { duration: 0.5 } });
    if (reduce || drop.count === 0) return;
    const el = input.current;
    const cs = getComputedStyle(el);
    const ctx = document.createElement("canvas").getContext("2d");
    let w = 8;
    if (ctx) {
      ctx.font = cs.font;
      w = ctx.measureText("•").width || 8;
    }
    const left = parseFloat(cs.paddingLeft) || 14;
    const n = Math.min(drop.count, 40);
    const list = Array.from({ length: n }, (_, i) => ({
      x: left + i * w,
      dx: (Math.random() - 0.5) * 46,
      fall: 120 + Math.random() * 110,
      spin: (Math.random() - 0.5) * 300,
      delay: i * 0.035 + Math.random() * 0.05,
    }));
    setDots({ key: drop.key, top: el.offsetTop + el.offsetHeight / 2, size: parseFloat(cs.fontSize) * 1.15, list });
    const t = window.setTimeout(() => setDots(null), 1600 + n * 40);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drop?.key]);

  const lvl = level ?? (value ? 1 : focused ? 0.38 : 0);

  return (
    <motion.div animate={shake} className="relative">
      <div
        className={cn("liquid-shell", `is-${tone}`, focused && "is-focused")}
        style={{ "--level": tone === "error" && !value ? 0.22 : lvl } as React.CSSProperties}
      >
        <div className={cn("liquid", reduce && "is-still")} aria-hidden>
          <Wave className="liquid-wave back" />
          <Wave className="liquid-wave" />
          <div className="liquid-body" />
        </div>
        <input
          ref={input}
          value={value}
          type={isPassword && show ? "text" : type}
          className={cn("liquid-input", (isPassword || tone === "valid") && "pr-20", className)}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        <div className="absolute inset-y-0 right-2.5 z-10 flex items-center gap-1.5">
          <AnimatePresence>{tone === "valid" && <Tick key="tick" />}</AnimatePresence>
          {isPassword && (
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="grid size-8 place-items-center rounded-lg text-muted hover:text-fg"
              aria-label={show ? "Hide password" : "Show password"}
              aria-pressed={show}
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          )}
        </div>
      </div>

      {/* falling password dots, outside the clipped shell so they can drop below the field */}
      {dots && (
        <div key={dots.key} className="pointer-events-none absolute inset-0 z-30 overflow-visible" aria-hidden>
          {dots.list.map((d, i) => (
            <motion.span
              key={i}
              className="absolute leading-none text-fg"
              style={{ left: d.x, top: dots.top, fontSize: dots.size, translateY: "-50%" }}
              initial={{ y: 0, x: 0, rotate: 0, opacity: 1, color: "#ffffff" }}
              animate={{ y: [0, -10, d.fall], x: [0, d.dx * 0.3, d.dx], rotate: d.spin, opacity: [1, 1, 0], color: ["#ffffff", "#f0525f", "#f0525f"] }}
              transition={{ duration: 1.05, delay: d.delay, times: [0, 0.18, 1], ease: [0.5, 0, 0.9, 0.5] }}
            >
              •
            </motion.span>
          ))}
        </div>
      )}
    </motion.div>
  );
});
