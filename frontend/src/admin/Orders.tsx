import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { api, qs } from "@/services/api";
import { useDebounced } from "@/hooks/useAsync";
import { STATUS_LABEL, StatusBadge } from "@/components/account/OrderTimeline";
import { formatDate, inr } from "@/lib/utils";
import { PageHead, Pager, SearchInput, Table, useLoad } from "./ui";

interface Row {
  order_number: string;
  email: string;
  customer: string | null;
  total: number;
  status: string;
  payment_status: string;
  item_count: number;
  stock_issue: boolean;
  created_at: string;
}

export default function Orders() {
  const [sp, setSp] = useSearchParams();
  const status = sp.get("status") ?? "";
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const [page, setPage] = useState(1);
  const { data, error } = useLoad(
    () => api.get<{ items: Row[]; total: number; page_size: number }>(`/admin/orders${qs({ status, q: dq, page })}`),
    [status, dq, page],
  );

  return (
    <div>
      <PageHead title="Orders" sub="Orders are marked paid only after the payment signature is verified." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Order number, email or phone" />
        <select
          className="field h-10 w-auto"
          value={status}
          aria-label="Filter by status"
          onChange={(e) => {
            setPage(1);
            setSp(e.target.value ? { status: e.target.value } : {});
          }}
        >
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="mb-3 text-danger">{error}</p>}
      <Table head={["Order", "Customer", "Placed", "Items", "Status", "Payment", "Total"]} empty={data?.items.length === 0}>
        {data?.items.map((o) => (
          <tr key={o.order_number} className="hover:bg-white/[0.02]">
            <td>
              <Link to={`/admin/orders/${o.order_number}`} className="font-mono text-primary hover:text-accent">
                {o.order_number}
              </Link>
              {o.stock_issue && (
                <span className="mt-1 flex items-center gap-1 text-xs text-warn">
                  <AlertTriangle className="size-3" aria-hidden /> Stock issue
                </span>
              )}
            </td>
            <td>
              <span className="block">{o.customer}</span>
              <span className="text-xs text-muted">{o.email}</span>
            </td>
            <td className="whitespace-nowrap text-muted">{formatDate(o.created_at)}</td>
            <td className="tabular-nums">{o.item_count}</td>
            <td>
              <StatusBadge status={o.status} />
            </td>
            <td className="capitalize text-muted">{o.payment_status}</td>
            <td className="text-right tabular-nums">{inr(o.total)}</td>
          </tr>
        ))}
      </Table>
      {data && <Pager page={page} total={data.total} size={data.page_size} onPage={setPage} />}
    </div>
  );
}
