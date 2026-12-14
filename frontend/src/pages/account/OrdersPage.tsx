import { Link } from "react-router-dom";
import { Package } from "lucide-react";
import { api } from "@/services/api";
import { useAsync } from "@/hooks/useAsync";
import type { Order } from "@/types";
import { Button } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { StatusBadge } from "@/components/account/OrderTimeline";
import { formatDate, inr } from "@/lib/utils";
import { AccountShell } from "./AccountShell";

export default function OrdersPage() {
  const { data, loading, error } = useAsync(() => api.get<Order[]>("/account/orders"), []);
  return (
    <AccountShell title="My orders" active="orders">
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : error ? (
        <p className="text-danger">{error.message}</p>
      ) : !data?.length ? (
        <EmptyState
          icon={<Package className="size-6" />}
          title="No orders yet"
          body="When you place an order, you can track it here."
          action={
            <Button asChild>
              <Link to="/shop">Start shopping</Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {data.map((o) => (
            <li key={o.order_number}>
              <Link
                to={`/account/orders/${o.order_number}`}
                className="card flex flex-wrap items-center gap-x-6 gap-y-2 p-5 transition-colors hover:border-primary/50"
              >
                <span className="font-mono text-sm">{o.order_number}</span>
                <StatusBadge status={o.status} />
                <span className="text-sm text-muted">{formatDate(o.created_at)}</span>
                <span className="text-sm text-muted">
                  {o.items.reduce((s, i) => s + i.quantity, 0)} item{o.items.reduce((s, i) => s + i.quantity, 0) === 1 ? "" : "s"}
                </span>
                <span className="ml-auto font-display text-lg font-semibold">{inr(o.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
