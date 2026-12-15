import { Link } from "react-router-dom";
import { ChevronRight, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function Badge({ children, tone = "default", className }: { children: ReactNode; tone?: "default" | "accent" | "primary" | "success" | "warn" | "danger"; className?: string }) {
  const tones = {
    default: "bg-white/5 text-muted border-line",
    accent: "bg-accent/10 text-accent border-accent/30",
    primary: "bg-primary/15 text-primary border-primary/30",
    success: "bg-success/10 text-success border-success/30",
    warn: "bg-warn/10 text-warn border-warn/30",
    danger: "bg-danger/10 text-danger border-danger/30",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-[var(--radius-chip)] border px-2 py-0.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.to ? { item: origin + c.to } : {}),
    })),
  };
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((c, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 opacity-50" aria-hidden />}
            {c.to && i < items.length - 1 ? (
              <Link to={c.to} className="hover:text-fg">
                {c.label}
              </Link>
            ) : (
              <span aria-current={i === items.length - 1 ? "page" : undefined} className="text-fg/80 line-clamp-1">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
      <script type="application/ld+json">{JSON.stringify(ld)}</script>
    </nav>
  );
}

export function Rating({ value, count, size = "sm" }: { value: number | null; count: number; size?: "sm" | "md" }) {
  if (!count || value == null) {
    return <span className="text-xs text-muted">No reviews yet</span>;
  }
  const s = size === "sm" ? "size-3.5" : "size-4";
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`Rated ${value.toFixed(1)} out of 5 from ${count} reviews`}>
      <span className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={cn(s, i <= Math.round(value) ? "fill-warn text-warn" : "text-line")} aria-hidden />
        ))}
      </span>
      <span className="text-xs text-muted">
        {value.toFixed(1)} ({count})
      </span>
    </span>
  );
}

export function SectionHeading({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
      <div className="max-w-2xl">
        <h2 className="text-2xl font-semibold md:text-[2rem]">{title}</h2>
        {sub && <p className="mt-2 text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl border border-line bg-bg-2 text-accent">{icon}</div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-muted">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function SampleNote({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs text-muted", className)}>
      Preview store: prices, MRPs and stock shown are sample data, not live listings.
    </p>
  );
}
