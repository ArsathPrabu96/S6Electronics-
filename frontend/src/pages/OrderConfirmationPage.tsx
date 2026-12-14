import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import type { Order } from "@/types";
import { OrderDetails } from "@/components/account/OrderTimeline";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/misc";
import { Seo } from "@/components/seo/Seo";
import { GUEST_ORDER_KEY } from "./CheckoutPage";

export default function OrderConfirmationPage() {
  const { orderNumber = "" } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    const guest = JSON.parse(sessionStorage.getItem(GUEST_ORDER_KEY) ?? "null") as { order_number: string; email: string } | null;
    const load = user
      ? api.get<Order>(`/account/orders/${encodeURIComponent(orderNumber)}`).catch(() =>
          guest ? api.post<Order>("/orders/lookup", guest) : Promise.reject(new Error("not found")),
        )
      : guest && guest.order_number === orderNumber
        ? api.post<Order>("/orders/lookup", guest)
        : Promise.reject(new Error("not found"));
    load.then(setOrder).catch(() => setErr("We couldn't load this order here. Use Track order with your order number and email."));
  }, [orderNumber, user, authLoading]);

  // Only a server-verified payment shows the success state.
  const paid = order?.payment_status === "paid";

  return (
    <div className="container-x py-10">
      <Seo title="Order confirmation" noindex />
      {!order && !err && <Skeleton className="h-64 w-full" />}
      {err && (
        <div className="card p-8 text-center">
          <p className="text-muted">{err}</p>
          <Button asChild className="mt-5">
            <Link to="/track-order">Track order</Link>
          </Button>
        </div>
      )}
      {order && (
        <>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center">
            {paid ? (
              <>
                <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="inline-grid size-16 place-items-center rounded-full bg-success/15 text-success">
                  <CheckCircle2 className="size-9" aria-hidden />
                </motion.span>
                <h1 className="mt-4 text-3xl font-semibold">Order placed and paid</h1>
              </>
            ) : (
              <h1 className="text-3xl font-semibold">Order received, payment pending</h1>
            )}
            <p className="mt-2 text-muted">
              Order <span className="font-mono text-fg">{order.order_number}</span>. A confirmation goes to {order.email}.
            </p>
          </motion.div>
          <div className="mx-auto mt-10 max-w-4xl">
            <OrderDetails order={order} />
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {user && (
                <Button asChild variant="outline">
                  <Link to="/account/orders">View my orders</Link>
                </Button>
              )}
              <Button asChild>
                <Link to="/shop">Continue shopping</Link>
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
