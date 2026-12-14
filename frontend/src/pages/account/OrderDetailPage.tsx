import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { api, ApiError } from "@/services/api";
import { openRazorpay, type RazorpayParams } from "@/services/razorpay";
import { useAsync } from "@/hooks/useAsync";
import type { Order } from "@/types";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/misc";
import { OrderDetails, StatusBadge } from "@/components/account/OrderTimeline";
import { formatDate } from "@/lib/utils";
import { AccountShell } from "./AccountShell";

export default function OrderDetailPage() {
  const { orderNumber = "" } = useParams();
  const [nonce, setNonce] = useState(0);
  const { data: order, loading, error } = useAsync(() => api.get<Order>(`/account/orders/${encodeURIComponent(orderNumber)}`), [orderNumber, nonce]);
  const [payMsg, setPayMsg] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  async function payNow() {
    if (!order) return;
    setPaying(true);
    setPayMsg(null);
    try {
      const created = await api.post<{ razorpay: RazorpayParams }>(`/checkout/orders/${encodeURIComponent(order.order_number)}/retry`);
      const outcome = await openRazorpay(created.razorpay, `Order ${order.order_number}`);
      if (outcome.kind === "success") {
        await api.post("/checkout/verify", outcome.data);
        setNonce((n) => n + 1);
      } else if (outcome.kind === "failed") {
        void api.post("/checkout/payment-failed", { razorpay_order_id: created.razorpay.order_id, reason: outcome.reason });
        setPayMsg(`Payment failed: ${outcome.reason}. No money was taken for this attempt.`);
      } else {
        setPayMsg("Payment window closed before payment finished.");
      }
    } catch (e) {
      setPayMsg(e instanceof ApiError ? e.message : "Couldn't start the payment. Try again.");
    } finally {
      setPaying(false);
    }
  }

  return (
    <AccountShell title={`Order ${orderNumber}`} active="orders">
      <Link to="/account/orders" className="mb-5 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> All orders
      </Link>
      {loading && !order ? (
        <Skeleton className="h-64" />
      ) : error ? (
        <p className="text-danger">{error instanceof ApiError && error.status === 404 ? "We couldn't find that order on your account." : error.message}</p>
      ) : order ? (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <StatusBadge status={order.status} />
            <span className="text-sm text-muted">Placed {formatDate(order.created_at)}</span>
          </div>
          {order.status === "pending_payment" && order.payment_status !== "paid" && (
            <div className="card mb-6 flex flex-wrap items-center justify-between gap-4 border-warn/40 p-5">
              <div>
                <p className="font-medium">This order hasn't been paid yet</p>
                <p className="text-sm text-muted">Unpaid orders can be paid for up to 24 hours after they're placed. We only ship after payment is confirmed.</p>
                {payMsg && <p className="mt-2 text-sm text-danger" role="alert">{payMsg}</p>}
              </div>
              <Button onClick={payNow} loading={paying}>
                Pay now
              </Button>
            </div>
          )}
          <OrderDetails order={order} />
        </>
      ) : null}
    </AccountShell>
  );
}
