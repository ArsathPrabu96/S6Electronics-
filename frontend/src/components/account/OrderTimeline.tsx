import { Check, CircleDot, Package, Truck, Home, XCircle } from "lucide-react";
import type { Order } from "@/types";
import { cn, formatDate, inr } from "@/lib/utils";
import { Badge } from "@/components/ui/misc";
import { AddressText } from "./AddressForm";

export const STATUS_LABEL: Record<string, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  processing: "Packing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export function StatusBadge({ status }: { status: string }) {
  const tone = status === "delivered" ? "success" : status === "cancelled" || status === "refunded" ? "danger" : status === "pending_payment" ? "warn" : "accent";
  return <Badge tone={tone}>{STATUS_LABEL[status] ?? status}</Badge>;
}

const STEPS = [
  { key: "paid", label: "Order confirmed", icon: Check },
  { key: "processing", label: "Packing", icon: Package },
  { key: "shipped", label: "Shipped", icon: Truck },
  { key: "delivered", label: "Delivered", icon: Home },
];

export function OrderTimeline({ order }: { order: Order }) {
  if (order.status === "cancelled" || order.status === "refunded") {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm">
        <XCircle className="size-5 text-danger" aria-hidden />
        This order was {order.status}.
      </div>
    );
  }
  if (order.status === "pending_payment") {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/10 p-4 text-sm">
        <CircleDot className="size-5 text-warn" aria-hidden />
        Payment not completed yet. The order will be processed once payment is confirmed.
      </div>
    );
  }
  const reached = STEPS.findIndex((s) => s.key === order.status);
  const when = (k: string) => order.history.find((h) => h.status === k)?.created_at;
  return (
    <ol className="grid grid-cols-4 gap-2">
      {STEPS.map((s, i) => {
        const done = i <= reached;
        return (
          <li key={s.key} className="relative flex flex-col items-center text-center">
            {i > 0 && <span className={cn("absolute right-1/2 top-5 h-0.5 w-full -translate-y-1/2", i <= reached ? "bg-accent" : "bg-line")} aria-hidden />}
            <span className={cn("relative z-10 grid size-10 place-items-center rounded-full border-2", done ? "border-accent bg-accent/15 text-accent" : "border-line bg-bg-2 text-muted")}>
              <s.icon className="size-4" aria-hidden />
            </span>
            <span className={cn("mt-2 text-xs sm:text-sm", done ? "text-fg" : "text-muted")}>{s.label}</span>
            {when(s.key) && <span className="text-[0.7rem] text-muted">{formatDate(when(s.key)!)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

export function OrderDetails({ order }: { order: Order }) {
  return (
    <div className="space-y-6">
      <div className="card p-5 md:p-6">
        <OrderTimeline order={order} />
        {order.tracking_number && (
          <p className="mt-6 rounded-lg bg-bg-2 p-3 text-sm">
            Shipped with <span className="font-medium">{order.carrier}</span>, tracking number <span className="font-mono text-accent">{order.tracking_number}</span>
          </p>
        )}
      </div>
      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-bg-2 text-left text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Item</th>
                <th className="px-4 py-2.5 text-right font-medium">Qty</th>
                <th className="px-4 py-2.5 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.sku} className="border-t border-line/60">
                  <td className="px-4 py-3">
                    {i.name}
                    <span className="block font-mono text-xs text-muted">{i.sku}</span>
                  </td>
                  <td className="px-4 py-3 text-right">{i.quantity}</td>
                  <td className="px-4 py-3 text-right">{inr(i.line_total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-line text-sm">
              <tr>
                <td colSpan={2} className="px-4 pt-3 text-muted">Subtotal</td>
                <td className="px-4 pt-3 text-right">{inr(order.subtotal)}</td>
              </tr>
              {order.discount > 0 && (
                <tr>
                  <td colSpan={2} className="px-4 pt-1 text-muted">Coupon {order.coupon_code}</td>
                  <td className="px-4 pt-1 text-right text-success">-{inr(order.discount)}</td>
                </tr>
              )}
              <tr>
                <td colSpan={2} className="px-4 pt-1 text-muted">Shipping</td>
                <td className="px-4 pt-1 text-right">{order.shipping_fee ? inr(order.shipping_fee) : "Free"}</td>
              </tr>
              <tr>
                <td colSpan={2} className="px-4 pb-3 pt-2 font-medium">{order.payment_status === "paid" ? "Total paid" : "Total"}</td>
                <td className="px-4 pb-3 pt-2 text-right font-display text-lg font-semibold">{inr(order.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="card p-5">
          <h3 className="font-display text-base font-semibold">Delivering to</h3>
          <div className="mt-3">
            <AddressText a={order.shipping_address} />
          </div>
          <p className="mt-4 text-sm text-muted">Updates go to {order.email}</p>
        </div>
      </div>
    </div>
  );
}
