import type { CartTotals } from "@/types";
import { inr } from "@/lib/utils";
import type { ReactNode } from "react";

export function OrderSummary({
  totals,
  couponCode,
  freeAbove,
  children,
}: {
  totals: CartTotals;
  couponCode?: string | null;
  freeAbove?: number;
  children?: ReactNode;
}) {
  const toFree = freeAbove != null ? freeAbove - (totals.subtotal - totals.coupon_discount) : 0;
  return (
    <div className="glass rounded-[var(--radius-panel)] p-5 md:p-6">
      <h2 className="font-display text-lg font-semibold">Order summary</h2>
      <dl className="mt-4 space-y-2.5 text-sm">
        <Row label={`Items (${totals.item_count})`} value={inr(totals.mrp_total)} />
        {totals.discount > 0 && <Row label="Discount on MRP" value={`-${inr(totals.discount)}`} tone="text-success" />}
        {totals.coupon_discount > 0 && <Row label={`Coupon ${couponCode ?? ""}`} value={`-${inr(totals.coupon_discount)}`} tone="text-success" />}
        <Row label="Shipping" value={totals.shipping === 0 ? (totals.item_count ? "Free" : inr(0)) : inr(totals.shipping)} />
        <div className="my-3 border-t border-line" />
        <div className="flex items-baseline justify-between">
          <dt className="font-medium">Total</dt>
          <dd className="font-display text-2xl font-semibold">{inr(totals.total)}</dd>
        </div>
        <p className="text-xs text-muted">Includes {inr(totals.gst_included)} GST.</p>
      </dl>
      {totals.item_count > 0 && freeAbove != null && toFree > 0 && (
        <div className="mt-4">
          <p className="text-xs text-muted">Add {inr(toFree)} more for free shipping.</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: `${Math.min(100, ((freeAbove - toFree) / freeAbove) * 100)}%` }} />
          </div>
        </div>
      )}
      {totals.discount + totals.coupon_discount > 0 && (
        <p className="mt-4 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">You save {inr(totals.discount + totals.coupon_discount)} on this order.</p>
      )}
      {children}
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className={tone}>{value}</dd>
    </div>
  );
}
