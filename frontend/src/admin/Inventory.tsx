import { useState } from "react";
import { api, qs } from "@/services/api";
import { useDebounced } from "@/hooks/useAsync";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";
import { FormError, L, Modal, PageHead, Pager, Panel, SearchInput, Table, errText, useLoad } from "./ui";
import type { AdminProduct } from "./Products";

interface Movement {
  id: number;
  product: string;
  sku: string;
  change: number;
  quantity_after: number;
  reason: string;
  note: string;
  created_at: string;
}

const REASONS = { restock: "Restock", adjustment: "Stock count correction", return: "Customer return", damaged: "Damaged or lost" };

export default function Inventory() {
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const [stock, setStock] = useState("");
  const [page, setPage] = useState(1);
  const [hPage, setHPage] = useState(1);
  const [adjusting, setAdjusting] = useState<AdminProduct | null>(null);
  const products = useLoad(
    () => api.get<{ items: AdminProduct[]; total: number; page_size: number }>(`/admin/products${qs({ q: dq, stock, page })}`),
    [dq, stock, page],
  );
  const history = useLoad(() => api.get<{ items: Movement[]; total: number }>(`/admin/inventory/history${qs({ page: hPage })}`), [hPage]);

  return (
    <div>
      <PageHead title="Inventory" sub="Every stock change is recorded with a reason. Paid orders reduce stock automatically." />
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Name, SKU or model" />
        <select className="field h-10 w-auto" value={stock} onChange={(e) => { setStock(e.target.value); setPage(1); }} aria-label="Filter by stock">
          <option value="">All stock levels</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
      </div>
      <Table head={["Product", "SKU", "On hand", "Alert at", ""]} empty={products.data?.items.length === 0}>
        {products.data?.items.map((p) => (
          <tr key={p.id}>
            <td>{p.name}</td>
            <td className="font-mono text-xs">{p.sku}</td>
            <td className={p.stock_qty === 0 ? "tabular-nums font-medium text-danger" : p.stock_qty <= p.low_stock_threshold ? "tabular-nums font-medium text-warn" : "tabular-nums"}>
              {p.stock_qty}
            </td>
            <td className="tabular-nums text-muted">{p.low_stock_threshold}</td>
            <td className="text-right">
              <Button size="sm" variant="subtle" onClick={() => setAdjusting(p)}>
                Adjust
              </Button>
            </td>
          </tr>
        ))}
      </Table>
      {products.data && <Pager page={page} total={products.data.total} size={products.data.page_size} onPage={setPage} />}

      <Panel title="Stock history" className="mt-8">
        {history.data?.items.length === 0 ? (
          <p className="text-sm text-muted">No stock changes recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs text-muted">
                <tr>
                  <th className="py-2 font-medium">When</th>
                  <th className="py-2 font-medium">Product</th>
                  <th className="py-2 text-right font-medium">Change</th>
                  <th className="py-2 text-right font-medium">After</th>
                  <th className="py-2 pl-4 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody>
                {history.data?.items.map((m) => (
                  <tr key={m.id} className="border-t border-line/60">
                    <td className="whitespace-nowrap py-2 text-muted">{formatDate(m.created_at)}</td>
                    <td className="py-2">
                      {m.product} <span className="font-mono text-xs text-muted">{m.sku}</span>
                    </td>
                    <td className={m.change > 0 ? "py-2 text-right tabular-nums text-success" : "py-2 text-right tabular-nums text-danger"}>
                      {m.change > 0 ? `+${m.change}` : m.change}
                    </td>
                    <td className="py-2 text-right tabular-nums">{m.quantity_after}</td>
                    <td className="py-2 pl-4 text-muted">
                      {REASONS[m.reason as keyof typeof REASONS] ?? m.reason}
                      {m.note && `: ${m.note}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {history.data && <Pager page={hPage} total={history.data.total} size={30} onPage={setHPage} />}
      </Panel>

      <Modal open={!!adjusting} title="Adjust stock" onClose={() => setAdjusting(null)}>
        {adjusting && (
          <Adjust
            product={adjusting}
            onDone={() => {
              setAdjusting(null);
              void products.reload();
              void history.reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function Adjust({ product, onDone }: { product: AdminProduct; onDone: () => void }) {
  const toast = useToast();
  const [change, setChange] = useState("");
  const [reason, setReason] = useState<keyof typeof REASONS>("restock");
  const [note, setNote] = useState("");
  const [threshold, setThreshold] = useState(String(product.low_stock_threshold));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const after = product.stock_qty + (Number(change) || 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (after < 0) return setErr("Stock can't go below zero.");
    setBusy(true);
    setErr(null);
    try {
      await api.post(`/admin/inventory/${product.id}/adjust`, { change: Number(change) || 0, reason, note, low_stock_threshold: Number(threshold) });
      toast("Stock updated");
      onDone();
    } catch (e2) {
      setErr(errText(e2));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm">
        {product.name} <span className="font-mono text-xs text-muted">{product.sku}</span>
      </p>
      <div className="grid grid-cols-2 gap-4">
        <L label="Change" hint="Use a minus sign to remove stock.">
          <input className="field" type="number" step="1" value={change} onChange={(e) => setChange(e.target.value)} placeholder="+10 or -2" autoFocus />
        </L>
        <L label="Low-stock alert at">
          <input className="field" type="number" min="0" step="1" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
        </L>
      </div>
      <L label="Reason">
        <select className="field" value={reason} onChange={(e) => setReason(e.target.value as keyof typeof REASONS)}>
          {Object.entries(REASONS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </L>
      <L label="Note (optional)">
        <input className="field" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Supplier invoice number" />
      </L>
      <p className="text-sm text-muted">
        On hand: {product.stock_qty} → <span className={after < 0 ? "text-danger" : "text-fg"}>{after}</span>
      </p>
      <FormError msg={err} />
      <Button loading={busy}>Save stock change</Button>
    </form>
  );
}
