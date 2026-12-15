import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "@/services/api";
import { Skeleton } from "@/components/ui/misc";
import { cn, inr } from "@/lib/utils";
import { PageHead, Panel, useLoad } from "./ui";

interface Month {
  month: string;
  revenue: number;
  orders: number;
  customers: number;
}
interface AnalyticsData {
  monthly: Month[];
  best_sellers: { name: string; sku: string; quantity: number; revenue: number }[];
}

// one series per chart: brand blue on the dark card surface (validated: contrast >= 3:1)
const MARK = "#D4AF37";
const GRID = "#263244";
const INK = "#A0AEC0";

const monthLabel = (k: string) => {
  const [y, m] = k.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
};
const compactInr = (v: number) =>
  v >= 1e7 ? `₹${(v / 1e7).toFixed(1)}Cr` : v >= 1e5 ? `₹${(v / 1e5).toFixed(1)}L` : v >= 1e3 ? `₹${(v / 1e3).toFixed(0)}k` : `₹${v}`;

function MonthChart({ data, k, label, fmt }: { data: Month[]; k: keyof Omit<Month, "month">; label: string; fmt: (v: number) => string }) {
  const total = data.reduce((s, d) => s + d[k], 0);
  return (
    <Panel title={label} actions={<span className="font-display text-lg font-semibold tabular-nums">{fmt(total)}</span>}>
      <div className="h-56" role="img" aria-label={`${label} by month. Total ${fmt(total)}. A table view is available below.`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="0" strokeOpacity={0.6} />
            <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fill: INK, fontSize: 11 }} axisLine={{ stroke: GRID }} tickLine={false} interval="preserveStartEnd" minTickGap={12} />
            <YAxis
              tickFormatter={k === "revenue" ? compactInr : (v: number) => String(v)}
              allowDecimals={false}
              tick={{ fill: INK, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={k === "revenue" ? 52 : 32}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              contentStyle={{ background: "#110F0B", border: `1px solid ${GRID}`, borderRadius: 10, fontSize: 13 }}
              labelStyle={{ color: "#FFFFFF", marginBottom: 2 }}
              itemStyle={{ color: INK }}
              labelFormatter={(l) => monthLabel(String(l))}
              formatter={(v) => [fmt(Number(v)), label]}
            />
            <Bar dataKey={k} fill={MARK} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

export default function Analytics() {
  const [months, setMonths] = useState(12);
  const [view, setView] = useState<"charts" | "table">("charts");
  const { data, error } = useLoad(() => api.get<AnalyticsData>(`/admin/analytics?months=${months}`), [months]);

  return (
    <div>
      <PageHead
        title="Analytics"
        sub="Built from paid orders and customer sign-ups in this store's database. Unpaid and failed orders aren't counted."
        actions={
          <div className="flex gap-2">
            <select className="field h-9 w-auto text-sm" value={months} onChange={(e) => setMonths(Number(e.target.value))} aria-label="Time range">
              <option value={3}>Last 3 months</option>
              <option value={6}>Last 6 months</option>
              <option value={12}>Last 12 months</option>
              <option value={24}>Last 24 months</option>
            </select>
            <div className="flex rounded-lg border border-line p-0.5 text-sm" role="group" aria-label="View">
              {(["charts", "table"] as const).map((v) => (
                <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={cn("rounded-md px-3 py-1 capitalize", view === v ? "bg-primary/20 text-fg" : "text-muted hover:text-fg")}>
                  {v}
                </button>
              ))}
            </div>
          </div>
        }
      />
      {error && <p className="text-danger">{error}</p>}
      {!data ? (
        <Skeleton className="h-80" />
      ) : (
        <>
          {view === "charts" ? (
            <div className="grid gap-6 xl:grid-cols-3">
              <MonthChart data={data.monthly} k="revenue" label="Revenue" fmt={inr} />
              <MonthChart data={data.monthly} k="orders" label="Paid orders" fmt={(v) => String(v)} />
              <MonthChart data={data.monthly} k="customers" label="New customers" fmt={(v) => String(v)} />
            </div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead className="bg-bg-2 text-left text-xs text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Month</th>
                    <th className="px-4 py-3 text-right font-medium">Revenue</th>
                    <th className="px-4 py-3 text-right font-medium">Paid orders</th>
                    <th className="px-4 py-3 text-right font-medium">New customers</th>
                  </tr>
                </thead>
                <tbody>
                  {data.monthly.map((m) => (
                    <tr key={m.month} className="border-t border-line/60">
                      <td className="px-4 py-2.5">{monthLabel(m.month)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{inr(m.revenue)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{m.orders}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{m.customers}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Panel title="Best sellers (all time, paid orders)" className="mt-6">
            {data.best_sellers.length === 0 ? (
              <p className="text-sm text-muted">No paid orders yet, so there's nothing to rank.</p>
            ) : (
              <ol className="space-y-3">
                {data.best_sellers.map((b) => {
                  const max = data.best_sellers[0].quantity || 1;
                  return (
                    <li key={b.sku} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 text-sm sm:grid-cols-[minmax(0,16rem)_1fr_auto]">
                      <span className="truncate">{b.name}</span>
                      <span className="order-3 col-span-2 h-2 rounded-full bg-bg-2 sm:order-none sm:col-span-1">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${(b.quantity / max) * 100}%` }} />
                      </span>
                      <span className="text-right tabular-nums text-muted">
                        {b.quantity} sold, {inr(b.revenue)}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
