import { useEffect, useRef } from "react";

/**
 * Electric spark burst on every click/tap, anywhere on the page.
 * One fixed, click-through canvas; the animation loop only runs while sparks are alive.
 * Respects prefers-reduced-motion (then nothing is drawn).
 */

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hot: boolean };
type Arc = { pts: [number, number][]; life: number; max: number };

const GOLD = "247, 215, 116";
const WHITE_HOT = "255, 249, 228";

function makeArc(x: number, y: number): Arc {
  const angle = Math.random() * Math.PI * 2;
  const len = 26 + Math.random() * 38;
  const steps = 6;
  const pts: [number, number][] = [[x, y]];
  for (let i = 1; i <= steps; i++) {
    const d = (len * i) / steps;
    const jitter = (Math.random() - 0.5) * 14;
    pts.push([
      x + Math.cos(angle) * d + Math.cos(angle + Math.PI / 2) * jitter,
      y + Math.sin(angle) * d + Math.sin(angle + Math.PI / 2) * jitter,
    ]);
  }
  return { pts, life: 0, max: 9 + Math.random() * 6 };
}

export function SparkLayer() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let sparks: Spark[] = [];
    let arcs: Arc[] = [];
    let flash = { x: 0, y: 0, life: 0 };
    let raf = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "lighter";

      // central flash
      if (flash.life > 0) {
        const r = 34 * (1 - flash.life / 10) + 6;
        const g = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, r);
        g.addColorStop(0, `rgba(${WHITE_HOT}, ${0.9 * (flash.life / 10)})`);
        g.addColorStop(1, `rgba(${GOLD}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(flash.x, flash.y, r, 0, Math.PI * 2);
        ctx.fill();
        flash.life--;
      }

      // lightning arcs, re-jittered each frame so they crackle
      arcs = arcs.filter((a) => a.life < a.max);
      for (const a of arcs) {
        const alpha = 1 - a.life / a.max;
        ctx.beginPath();
        a.pts.forEach(([px, py], i) => {
          const jx = i === 0 ? 0 : (Math.random() - 0.5) * 5;
          const jy = i === 0 ? 0 : (Math.random() - 0.5) * 5;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px + jx, py + jy);
        });
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = `rgba(${GOLD}, ${alpha * 0.35})`;
        ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = `rgba(${WHITE_HOT}, ${alpha})`;
        ctx.stroke();
        a.life++;
      }

      // flying sparks with gravity and streak trails
      sparks = sparks.filter((s) => s.life < s.max);
      for (const s of sparks) {
        const alpha = 1 - s.life / s.max;
        const px = s.x, py = s.y;
        s.vy += 0.18;
        s.vx *= 0.97;
        s.vy *= 0.97;
        s.x += s.vx;
        s.y += s.vy;
        ctx.beginPath();
        ctx.moveTo(px - s.vx * 1.5, py - s.vy * 1.5);
        ctx.lineTo(s.x, s.y);
        ctx.lineCap = "round";
        ctx.lineWidth = s.size;
        ctx.strokeStyle = `rgba(${s.hot && s.life < s.max * 0.4 ? WHITE_HOT : GOLD}, ${alpha})`;
        ctx.stroke();
        s.life++;
      }

      ctx.globalCompositeOperation = "source-over";
      if (sparks.length || arcs.length || flash.life > 0) raf = requestAnimationFrame(tick);
      else raf = 0;
    };

    const burst = (e: PointerEvent) => {
      if (reduce.matches || e.button > 0) return;
      const x = e.clientX, y = e.clientY;
      // stronger burst on buttons and links
      const target = e.target as Element | null;
      const onControl = !!target?.closest?.("button, a, [role=button], input[type=checkbox], input[type=radio], select, label");
      const count = onControl ? 26 : 14;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = (onControl ? 3 : 2) + Math.random() * (onControl ? 6 : 4);
        sparks.push({
          x, y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 1.5,
          life: 0,
          max: 22 + Math.random() * 22,
          size: 1 + Math.random() * 1.6,
          hot: Math.random() < 0.6,
        });
      }
      const arcCount = onControl ? 3 + Math.floor(Math.random() * 2) : 2;
      for (let i = 0; i < arcCount; i++) arcs.push(makeArc(x, y));
      flash = { x, y, life: 10 };
      if (sparks.length > 400) sparks = sparks.slice(-400);
      if (!raf) raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointerdown", burst, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", burst);
      window.removeEventListener("resize", resize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[300] h-full w-full" />;
}
