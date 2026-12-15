import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { api } from "@/services/api";
import { StatusBadge } from "@/components/account/OrderTimeline";
import { Skeleton } from "@/components/ui/misc";
import { formatDate, inr } from "@/lib/utils";
import { PageHead, Panel, useLoad } from "./ui";

interface OverviewData {
  total_revenue: number;
  total_orders: number;
  total_products: number;
  total_customers: number;
  pending_orders: number;
  awaiting_payment: number;
  unread_messages: number;
  pending_reviews: number;
  low_stock: { slug: string; name: string; sku: string; quantity: number; threshold: number }[];
  recent_orders: { order_number: string; total: number; status: string; created_at: string; email: string }[];
}

export default function Overview() {
  const { data, error } = useLoad(() => api.get<OverviewData>("/admin/overview"), []);
  if (error) return <p className="text-danger">{error}</p>;
  if (!data) return <Skeleton className="h-80" />;

  const stats = [
    { label: "Revenue from paid orders", value: inr(data.total_revenue) },
    { label: "Paid orders", value: data.total_orders },
    { label: "Customers", value: data.total_customers },
    { label: "Products in store", value: data.total_products },
  ];
  const todo = [
    { n: data.pending_orders, label: "orders to pack or ship", to: "/admin/orders?status=paid" },
    { n: data.awaiting_payment, label: "orders awaiting payment", to: "/admin/orders?status=pending_payment" },
    { n: data.pending_reviews, label: "reviews to moderate", to: "/admin/inbox" },
    { n: data.unread_messages, label: "unread messages", to: "/admin/inbox?tab=messages" },
  ];

  return (
    <div>
      <PageHead title="Overview" sub="Figures come from this store's database. Products seeded from sample data are marked as samples." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Recent orders" actions={<Link to="/admin/orders" className="text-sm text-primary hover:text-accent">All orders</Link>}>
          {data.recent_orders.length === 0 ? (
            <p className="text-sm text-muted">No orders yet. They'll appear here once customers check out.</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {data.recent_orders.map((o) => (
                <li key={o.order_number}>
                  <Link to={`/admin/orders/${o.order_number}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:text-accent">
                    <span className="font-mono text-sm">{o.order_number}</span>
                    <StatusBadge status={o.status} />
                    <span className="min-w-0 flex-1 truncate text-sm text-muted">{o.email}</span>
                    <span className="text-sm text-muted">{formatDate(o.created_at)}</span>
                    <span className="font-medium tabular-nums">{inr(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Needs attention">
            <ul className="space-y-2 text-sm">
              {todo.map((t) => (
                <li key={t.label}>
                  <Link to={t.to} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white/5">
                    <span className={t.n ? "min-w-8 font-display text-lg font-semibold text-fg" : "min-w-8 font-display text-lg text-muted"}>{t.n}</span>
                    <span className="text-muted">{t.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Low stock" actions={<Link to="/admin/inventory" className="text-sm text-primary hover:text-accent">Inventory</Link>}>
            {data.low_stock.length === 0 ? (
              <p className="text-sm text-muted">Every product is above its low-stock level.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {data.low_stock.slice(0, 8).map((p) => (
                  <li key={p.sku} className="flex items-center gap-3">
                    <AlertTriangle className={p.quantity === 0 ? "size-4 shrink-0 text-danger" : "size-4 shrink-0 text-warn"} aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{p.name}</span>
                    <span className="tabular-nums text-muted">{p.quantity === 0 ? "Out of stock" : `${p.quantity} left`}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
