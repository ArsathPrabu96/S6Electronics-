import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, ChevronLeft } from "lucide-react";
import { api } from "@/services/api";
import type { Order } from "@/types";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/misc";
import { OrderDetails, STATUS_LABEL, StatusBadge } from "@/components/account/OrderTimeline";
import { formatDate } from "@/lib/utils";
import { Check, FormError, L, PageHead, Panel, errText, useLoad } from "./ui";

interface AdminOrder extends Order {
  customer: { id: number; name: string } | null;
  stock_issue: boolean;
  payments: {
    provider_order_id: string;
    provider_payment_id: string | null;
    amount: number;
    status: string;
    method: string | null;
    verified_at: string | null;
    failure_reason: string | null;
  }[];
}

// mirrors the server's allowed manual transitions; "paid" is only ever set by payment verification
const NEXT: Record<string, string[]> = {
  pending_payment: ["cancelled"],
  paid: ["processing", "cancelled", "refunded"],
  processing: ["shipped", "cancelled", "refunded"],
  shipped: ["delivered", "refunded"],
  delivered: ["refunded"],
};

export default function OrderDetail() {
  const { orderNumber = "" } = useParams();
  const toast = useToast();
  const { data: o, error, setData } = useLoad(() => api.get<AdminOrder>(`/admin/orders/${encodeURIComponent(orderNumber)}`), [orderNumber]);
  const [next, setNext] = useState("");
  const [note, setNote] = useState("");
  const [ship, setShip] = useState({ carrier: "", tracking_number: "", tracking_url: "", mark_shipped: true });
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (error) return <p className="text-danger">{error}</p>;
  if (!o) return <Skeleton className="h-96" />;

  async function changeStatus() {
    if (!next) return;
    if (next === "refunded" && !confirm("Recording a refund doesn't send money back. Have you issued the refund in the Razorpay dashboard?")) return;
    if (next === "cancelled" && !confirm("Cancel this order? Paid, unshipped items go back into stock.")) return;
    setBusy("status");
    setErr(null);
    try {
      setData(await api.patch<AdminOrder>(`/admin/orders/${o!.order_number}/status`, { status: next, note }));
      toast(`Order marked ${STATUS_LABEL[next].toLowerCase()}`);
      setNext("");
      setNote("");
    } catch (e) {
      setErr(errText(e));
    } finally {
      setBusy(null);
    }
  }

  async function saveShipping(e: React.FormEvent) {
    e.preventDefault();
    setBusy("ship");
    setErr(null);
    try {
      setData(await api.put<AdminOrder>(`/admin/orders/${o!.order_number}/shipping`, ship));
      toast("Shipping details saved");
    } catch (e2) {
      setErr(errText(e2));
    } finally {
      setBusy(null);
    }
  }

  const options = NEXT[o.status] ?? [];
  const canShip = o.payment_status === "paid" && ["paid", "processing"].includes(o.status);

  return (
    <div>
      <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Orders
      </Link>
      <PageHead
        title={o.order_number}
        sub={`Placed ${formatDate(o.created_at)}${o.customer ? ` by ${o.customer.name}` : " as a guest"}, ${o.phone}`}
        actions={<StatusBadge status={o.status} />}
      />
      {o.stock_issue && (
        <p className="card mb-6 flex items-start gap-2 border-warn/40 p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
          This order was paid when there wasn't enough stock for every item. Check inventory before packing, and contact the customer if something can't be sent.
        </p>
      )}
      <FormError msg={err} />

      <div className="mt-2 grid gap-6 xl:grid-cols-[1fr_340px]">
        <OrderDetails order={o} />
        <div className="space-y-6">
          <Panel title="Update status">
            {options.length === 0 ? (
              <p className="text-sm text-muted">This order is {STATUS_LABEL[o.status].toLowerCase()}. No further changes are possible.</p>
            ) : (
              <div className="space-y-3">
                <L label="Move to">
                  <select className="field" value={next} onChange={(e) => setNext(e.target.value)}>
                    <option value="">Choose a status</option>
                    {options.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </L>
                <L label="Note for the timeline (optional)">
                  <input className="field" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
                </L>
                <Button size="sm" onClick={changeStatus} loading={busy === "status"} disabled={!next}>
                  Update status
                </Button>
              </div>
            )}
          </Panel>

          {canShip && (
            <Panel title="Shipping">
              <form onSubmit={saveShipping} className="space-y-3">
                <L label="Courier">
                  <input className="field" required minLength={2} value={ship.carrier} onChange={(e) => setShip({ ...ship, carrier: e.target.value })} placeholder="e.g. Delhivery" />
                </L>
                <L label="Tracking number">
                  <input className="field font-mono" required minLength={3} value={ship.tracking_number} onChange={(e) => setShip({ ...ship, tracking_number: e.target.value })} />
                </L>
                <L label="Tracking link (optional)">
                  <input className="field" type="url" value={ship.tracking_url} onChange={(e) => setShip({ ...ship, tracking_url: e.target.value })} />
                </L>
                <Check label="Mark the order as shipped" checked={ship.mark_shipped} onChange={(v) => setShip({ ...ship, mark_shipped: v })} />
                <Button size="sm" loading={busy === "ship"}>
                  Save shipping
                </Button>
              </form>
            </Panel>
          )}

          <Panel title="Payments">
            {o.payments.length === 0 ? (
              <p className="text-sm text-muted">No payment attempts yet.</p>
            ) : (
              <ul className="space-y-3 text-sm">
                {o.payments.map((p) => (
                  <li key={p.provider_order_id} className="rounded-lg bg-bg-2 p-3">
                    <p className="flex justify-between gap-2">
                      <span className="capitalize">{p.status}</span>
                      <span className="tabular-nums">₹{p.amount.toFixed(2)}</span>
                    </p>
                    <p className="mt-1 break-all font-mono text-xs text-muted">{p.provider_payment_id ?? p.provider_order_id}</p>
                    {p.method && <p className="text-xs text-muted">Method: {p.method}</p>}
                    {p.verified_at && <p className="text-xs text-success">Signature verified {formatDate(p.verified_at)}</p>}
                    {p.failure_reason && <p className="text-xs text-danger">{p.failure_reason}</p>}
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
