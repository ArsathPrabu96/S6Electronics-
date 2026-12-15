import { cn } from "@/lib/utils";

/**
 * SYN6 mark: a hexagon (six) drawn as a chip outline, with a single trace
 * entering and a via at its centre. Wordmark set in Chakra Petch.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden>
      <defs>
        <linearGradient id="syn6-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F7D774" />
          <stop offset="1" stopColor="#D4AF37" />
        </linearGradient>
      </defs>
      <path
        d="M20 3.5 34.3 11.75v16.5L20 36.5 5.7 28.25v-16.5Z"
        fill="none"
        stroke="url(#syn6-g)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* pins */}
      {[11, 20, 29].map((y) => (
        <g key={y} stroke="#263244" strokeWidth="1.6" strokeLinecap="round">
          <path d={`M1.5 ${y}h2.6`} />
          <path d={`M35.9 ${y}h2.6`} />
        </g>
      ))}
      {/* trace into the core */}
      <path d="M10.5 26.5 15 22h5" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="21.5" cy="22" r="2.6" fill="#F7D774" />
      <path d="M17 15.5h8.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[1.32rem] font-bold tracking-[0.06em] text-fg">
            SYN<span className="text-primary">6</span>
          </span>
          <span className="font-display text-[0.6rem] font-medium tracking-[0.42em] text-muted">ELECTRONICS</span>
        </span>
      )}
      <span className="sr-only">SYN6 Electronics</span>
    </span>
  );
}
