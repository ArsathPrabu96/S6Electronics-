import { useState } from "react";
import { api, ApiError } from "@/services/api";
import type { Order } from "@/types";
import { Breadcrumbs } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { Seo } from "@/components/seo/Seo";
import { Field } from "@/pages/content/ContactPage";
import { OrderDetails, StatusBadge } from "@/components/account/OrderTimeline";
import { EMAIL_RE, formatDate } from "@/lib/utils";

export default function TrackOrderPage() {
  const [num, setNum] = useState("");
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!num.trim() || !EMAIL_RE.test(email)) return setErr("Enter your order number and the email used for the order.");
    setBusy(true);
    setErr(null);
    try {
      setOrder(await api.post<Order>("/orders/lookup", { order_number: num, email }));
    } catch (e) {
      setOrder(null);
      setErr(e instanceof ApiError ? e.message : "Lookup failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-x py-8 md:py-10">
      <Seo title="Track your order" description="Check the status and tracking number of your SYN6 Electronics order." />
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Track order" }]} />
      <div className="mx-auto mt-6 max-w-4xl">
        <h1 className="text-3xl font-semibold md:text-4xl">Track your order</h1>
        <p className="mt-2 text-muted">Your order number starts with SYN6 and is in your confirmation email.</p>
        <form onSubmit={submit} noValidate className="card mt-8 grid gap-4 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field id="t-num" label="Order number">
            <input id="t-num" className="field uppercase" placeholder="SYN6-261214-ABCDE" value={num} onChange={(e) => setNum(e.target.value)} />
          </Field>
          <Field id="t-email" label="Email">
            <input id="t-email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </Field>
          <Button size="lg" loading={busy}>
            Track
          </Button>
          {err && (
            <p className="text-sm text-danger sm:col-span-3" role="alert">
              {err}
            </p>
          )}
        </form>
        {order && (
          <section className="mt-8">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <h2 className="font-mono text-lg">{order.order_number}</h2>
              <StatusBadge status={order.status} />
              <span className="text-sm text-muted">Placed {formatDate(order.created_at)}</span>
            </div>
            <OrderDetails order={order} />
          </section>
        )}
      </div>
    </div>
  );
}
