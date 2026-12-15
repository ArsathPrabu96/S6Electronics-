import { useState } from "react";
import { Link } from "react-router-dom";
import { api, qs } from "@/services/api";
import { useDebounced } from "@/hooks/useAsync";
import { useToast } from "@/context/ToastContext";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/account/OrderTimeline";
import { formatDate, inr } from "@/lib/utils";
import { Modal, PageHead, Pager, SearchInput, Table, errText, useLoad } from "./ui";

interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  marketing_opt_in: boolean;
  created_at: string;
  orders: number;
  spent: number;
  is_active: boolean;
}
interface CustomerDetail extends Customer {
  addresses: { label: string; full_name: string; line1: string; line2: string; city: string; state: string; pincode: string; is_default: boolean }[];
  orders: never;
}

export default function Customers() {
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const { data, error, reload } = useLoad(
    () => api.get<{ items: Customer[]; total: number; page_size: number }>(`/admin/customers${qs({ q: dq, page })}`),
    [dq, page],
  );

  return (
    <div>
      <PageHead title="Customers" sub="Orders and spend count paid orders only." />
      <div className="mb-4">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Name, email or phone" />
      </div>
      {error && <p className="mb-3 text-danger">{error}</p>}
      <Table head={["Customer", "Phone", "Joined", "Orders", "Spent", "Status"]} empty={data?.items.length === 0}>
        {data?.items.map((c) => (
          <tr key={c.id}>
            <td>
              <button onClick={() => setOpen(c.id)} className="text-left hover:text-accent">
                <span className="block font-medium">{c.name}</span>
                <span className="text-xs text-muted">{c.email}</span>
              </button>
            </td>
            <td className="text-muted">{c.phone}</td>
            <td className="whitespace-nowrap text-muted">{formatDate(c.created_at)}</td>
            <td className="tabular-nums">{c.orders}</td>
            <td className="tabular-nums">{inr(c.spent)}</td>
            <td>{c.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Blocked</Badge>}</td>
          </tr>
        ))}
      </Table>
      {data && <Pager page={page} total={data.total} size={data.page_size} onPage={setPage} />}
      <Modal open={open !== null} title="Customer" onClose={() => setOpen(null)}>
        {open !== null && <Detail id={open} onChanged={reload} />}
      </Modal>
    </div>
  );
}

function Detail({ id, onChanged }: { id: number; onChanged: () => void }) {
  const toast = useToast();
  const { data: c, setData } = useLoad(
    () => api.get<Omit<CustomerDetail, "orders"> & { orders: { order_number: string; total: number; status: string; created_at: string }[] }>(`/admin/customers/${id}`),
    [id],
  );
  const [busy, setBusy] = useState(false);
  if (!c) return <p className="text-muted">Loading…</p>;

  async function toggle() {
    if (!c) return;
    if (c.is_active && !confirm(`Block ${c.name}? They'll be signed out and can't sign in until unblocked.`)) return;
    setBusy(true);
    try {
      const r = await api.patch<{ is_active: boolean }>(`/admin/customers/${c.id}/active?active=${!c.is_active}`);
      setData({ ...c, is_active: r.is_active });
      toast(r.is_active ? "Customer unblocked" : "Customer blocked", "info");
      onChanged();
    } catch (e) {
      toast(errText(e), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5 text-sm">
      <div>
        <p className="text-lg font-medium">{c.name}</p>
        <p className="text-muted">
          {c.email}, {c.phone}
        </p>
        <p className="text-muted">
          Joined {formatDate(c.created_at)}. {c.marketing_opt_in ? "Subscribed to marketing email." : "Not subscribed to marketing email."}
        </p>
      </div>
      <div>
        <h3 className="mb-2 font-medium">Addresses</h3>
        {c.addresses.length === 0 ? (
          <p className="text-muted">None saved.</p>
        ) : (
          <ul className="space-y-2">
            {c.addresses.map((a, i) => (
              <li key={i} className="rounded-lg bg-bg-2 p-3 text-muted">
                <span className="text-fg">{a.label}</span>: {a.line1}
                {a.line2 && `, ${a.line2}`}, {a.city}, {a.state} {a.pincode}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="mb-2 font-medium">Orders</h3>
        {c.orders.length === 0 ? (
          <p className="text-muted">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-line/60">
            {c.orders.map((o) => (
              <li key={o.order_number}>
                <Link to={`/admin/orders/${o.order_number}`} className="flex flex-wrap items-center gap-3 py-2 hover:text-accent">
                  <span className="font-mono">{o.order_number}</span>
                  <StatusBadge status={o.status} />
                  <span className="ml-auto tabular-nums">{inr(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button size="sm" variant={c.is_active ? "danger" : "subtle"} onClick={toggle} loading={busy}>
        {c.is_active ? "Block customer" : "Unblock customer"}
      </Button>
    </div>
  );
}
