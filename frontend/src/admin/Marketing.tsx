import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/services/api";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/misc";
import { formatDate, inr } from "@/lib/utils";
import { Check, FormError, L, Modal, PageHead, Panel, errText, useLoad } from "./ui";

interface Coupon {
  id?: number;
  code: string;
  description: string;
  type: "percent" | "flat";
  value: number;
  min_order: number;
  max_discount: number | null;
  is_active: boolean;
  usage_limit: number | null;
  used_count?: number;
}
interface Banner {
  id?: number;
  title: string;
  subtitle: string;
  image_url: string | null;
  link_url: string;
  placement: string;
  is_active: boolean;
  sort_order: number;
}

export default function Marketing() {
  const toast = useToast();
  const coupons = useLoad(() => api.get<Coupon[]>("/admin/coupons"), []);
  const banners = useLoad(() => api.get<Banner[]>("/admin/banners"), []);
  const subs = useLoad(() => api.get<{ count: number; items: { email: string; created_at: string }[] }>("/admin/subscribers"), []);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);

  async function del(path: string, what: string, reload: () => void) {
    if (!confirm(`Delete this ${what}?`)) return;
    try {
      await api.del(path);
      toast(`${what[0].toUpperCase()}${what.slice(1)} deleted`, "info");
      reload();
    } catch (e) {
      toast(errText(e), "error");
    }
  }

  function exportCsv() {
    const rows = ["email,subscribed_at", ...(subs.data?.items ?? []).map((s) => `${s.email},${s.created_at}`)];
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "syn6-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHead title="Marketing" sub="Coupons are checked on the server at checkout, so limits and minimums can't be bypassed." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel
          title="Coupons"
          actions={
            <Button size="sm" variant="subtle" onClick={() => setCoupon({ code: "", description: "", type: "percent", value: 10, min_order: 0, max_discount: null, is_active: true, usage_limit: null })}>
              <Plus className="size-4" aria-hidden /> New coupon
            </Button>
          }
        >
          <ul className="divide-y divide-line/60">
            {coupons.data?.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono font-medium">
                    {c.code} {!c.is_active && <Badge className="ml-1">Off</Badge>}
                  </p>
                  <p className="text-xs text-muted">
                    {c.type === "percent" ? `${c.value}% off` : `${inr(c.value)} off`}
                    {c.min_order > 0 && ` orders over ${inr(c.min_order)}`}
                    {c.max_discount && `, up to ${inr(c.max_discount)}`}. Used {c.used_count}
                    {c.usage_limit ? ` of ${c.usage_limit}` : ""} times.
                  </p>
                </div>
                <button onClick={() => setCoupon(c)} className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-fg" aria-label={`Edit ${c.code}`}>
                  <Pencil className="size-4" />
                </button>
                <button onClick={() => del(`/admin/coupons/${c.id}`, "coupon", coupons.reload)} className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-danger" aria-label={`Delete ${c.code}`}>
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
            {coupons.data?.length === 0 && <li className="py-3 text-sm text-muted">No coupons yet.</li>}
          </ul>
        </Panel>

        <Panel
          title="Home page banners"
          actions={
            <Button size="sm" variant="subtle" onClick={() => setBanner({ title: "", subtitle: "", image_url: null, link_url: "/offers", placement: "home", is_active: true, sort_order: 0 })}>
              <Plus className="size-4" aria-hidden /> New banner
            </Button>
          }
        >
          <ul className="divide-y divide-line/60">
            {banners.data?.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {b.title} {!b.is_active && <Badge className="ml-1">Off</Badge>}
                  </p>
                  <p className="truncate text-xs text-muted">
                    Links to {b.link_url}
                    {b.subtitle && `. ${b.subtitle}`}
                  </p>
                </div>
                <button onClick={() => setBanner(b)} className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-fg" aria-label={`Edit ${b.title}`}>
                  <Pencil className="size-4" />
                </button>
                <button onClick={() => del(`/admin/banners/${b.id}`, "banner", banners.reload)} className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-danger" aria-label={`Delete ${b.title}`}>
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
            {banners.data?.length === 0 && <li className="py-3 text-sm text-muted">No banners. The home page shows its built-in offer section instead.</li>}
          </ul>
        </Panel>

        <Panel
          title={`Newsletter subscribers${subs.data ? ` (${subs.data.count})` : ""}`}
          className="xl:col-span-2"
          actions={
            subs.data?.count ? (
              <Button size="sm" variant="subtle" onClick={exportCsv}>
                Export CSV
              </Button>
            ) : undefined
          }
        >
          {subs.data?.items.length ? (
            <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {subs.data.items.slice(0, 30).map((s) => (
                <li key={s.email} className="flex justify-between gap-2 truncate">
                  <span className="truncate">{s.email}</span>
                  <span className="shrink-0 text-xs text-muted">{formatDate(s.created_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No subscribers yet.</p>
          )}
          <p className="mt-4 text-xs text-muted">Only email people who subscribed, and include an unsubscribe link in every newsletter.</p>
        </Panel>
      </div>

      <Modal open={!!coupon} title={coupon?.id ? "Edit coupon" : "New coupon"} onClose={() => setCoupon(null)}>
        {coupon && <CouponForm initial={coupon} onDone={() => { setCoupon(null); void coupons.reload(); }} />}
      </Modal>
      <Modal open={!!banner} title={banner?.id ? "Edit banner" : "New banner"} onClose={() => setBanner(null)}>
        {banner && <BannerForm initial={banner} onDone={() => { setBanner(null); void banners.reload(); }} />}
      </Modal>
    </div>
  );
}

function CouponForm({ initial, onDone }: { initial: Coupon; onDone: () => void }) {
  const toast = useToast();
  const [c, setC] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const { id, used_count: _u, ...body } = c;
    void _u;
    try {
      if (id) await api.put(`/admin/coupons/${id}`, body);
      else await api.post("/admin/coupons", body);
      toast("Coupon saved");
      onDone();
    } catch (e2) {
      setErr(errText(e2));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <L label="Code" hint="Capital letters, numbers, hyphens and underscores.">
        <input className="field font-mono uppercase" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_\-]+" value={c.code} onChange={(e) => setC({ ...c, code: e.target.value.toUpperCase() })} />
      </L>
      <L label="Description (shown to customers)">
        <input className="field" maxLength={200} value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} />
      </L>
      <div className="grid grid-cols-2 gap-4">
        <L label="Type">
          <select className="field" value={c.type} onChange={(e) => setC({ ...c, type: e.target.value as Coupon["type"] })}>
            <option value="percent">Percent off</option>
            <option value="flat">Flat ₹ off</option>
          </select>
        </L>
        <L label={c.type === "percent" ? "Percent" : "Amount (₹)"}>
          <input className="field" type="number" min="0.01" max={c.type === "percent" ? 100 : undefined} step="0.01" required value={c.value} onChange={(e) => setC({ ...c, value: Number(e.target.value) })} />
        </L>
        <L label="Minimum order (₹)">
          <input className="field" type="number" min="0" step="1" value={c.min_order} onChange={(e) => setC({ ...c, min_order: Number(e.target.value) })} />
        </L>
        <L label="Maximum discount (₹)" hint="Leave empty for no cap.">
          <input className="field" type="number" min="1" step="1" value={c.max_discount ?? ""} onChange={(e) => setC({ ...c, max_discount: e.target.value ? Number(e.target.value) : null })} />
        </L>
        <L label="Total uses allowed" hint="Leave empty for unlimited.">
          <input className="field" type="number" min="1" step="1" value={c.usage_limit ?? ""} onChange={(e) => setC({ ...c, usage_limit: e.target.value ? Number(e.target.value) : null })} />
        </L>
      </div>
      <Check label="Active" checked={c.is_active} onChange={(v) => setC({ ...c, is_active: v })} />
      <FormError msg={err} />
      <Button loading={busy}>Save coupon</Button>
    </form>
  );
}

function BannerForm({ initial, onDone }: { initial: Banner; onDone: () => void }) {
  const toast = useToast();
  const [b, setB] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const { id, ...body } = b;
    try {
      if (id) await api.put(`/admin/banners/${id}`, { ...body, image_url: body.image_url || null });
      else await api.post("/admin/banners", { ...body, image_url: body.image_url || null });
      toast("Banner saved");
      onDone();
    } catch (e2) {
      setErr(errText(e2));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <L label="Headline">
        <input className="field" required minLength={2} maxLength={120} value={b.title} onChange={(e) => setB({ ...b, title: e.target.value })} />
      </L>
      <L label="Supporting text">
        <input className="field" maxLength={300} value={b.subtitle} onChange={(e) => setB({ ...b, subtitle: e.target.value })} />
      </L>
      <L label="Link" hint="A page on this store, e.g. /offers or /category/sensors.">
        <input className="field font-mono" required pattern="/.*" value={b.link_url} onChange={(e) => setB({ ...b, link_url: e.target.value })} />
      </L>
      <div className="grid grid-cols-2 gap-4">
        <L label="Sort order">
          <input className="field" type="number" value={b.sort_order} onChange={(e) => setB({ ...b, sort_order: Number(e.target.value) })} />
        </L>
        <div className="flex items-end pb-2">
          <Check label="Active" checked={b.is_active} onChange={(v) => setB({ ...b, is_active: v })} />
        </div>
      </div>
      <FormError msg={err} />
      <Button loading={busy}>Save banner</Button>
    </form>
  );
}
