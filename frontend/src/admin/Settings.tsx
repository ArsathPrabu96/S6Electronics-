import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { api } from "@/services/api";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/misc";
import { Check, FormError, L, PageHead, Panel, errText, useLoad } from "./ui";

interface SettingsData {
  store: { name?: string; tagline?: string; email?: string; phone?: string; address?: string; gstin?: string } | null;
  shipping: { flat_rate?: number; free_above?: number } | null;
  tax: { gst_percent?: number; prices_include_gst?: boolean } | null;
  payment: { provider: string; key_id: string | null; mode: string; secret_configured: boolean; webhook_configured: boolean };
}

export default function Settings() {
  const toast = useToast();
  const { data, error, setData } = useLoad(() => api.get<SettingsData>("/admin/settings"), []);
  const [store, setStore] = useState({ name: "", tagline: "", email: "", phone: "", address: "", gstin: "" });
  const [ship, setShip] = useState({ flat_rate: 0, free_above: 0 });
  const [tax, setTax] = useState({ gst_percent: 18, prices_include_gst: true });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data) return;
    setStore((s) => ({ ...s, ...Object.fromEntries(Object.entries(data.store ?? {}).map(([k, v]) => [k, String(v ?? "")])) }));
    setShip((s) => ({ ...s, ...(data.shipping ?? {}) }));
    setTax((t) => ({ ...t, ...(data.tax ?? {}) }));
  }, [data]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      setData(await api.put<SettingsData>("/admin/settings", { store, shipping: ship, tax }));
      toast("Settings saved");
    } catch (e2) {
      setErr(errText(e2));
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p className="text-danger">{error}</p>;
  if (!data) return <Skeleton className="h-96" />;
  const p = data.payment;

  return (
    <form onSubmit={save}>
      <PageHead title="Settings" actions={<Button size="sm" loading={busy}>Save settings</Button>} />
      <FormError msg={err} />
      <div className="mt-2 grid gap-6 xl:grid-cols-2">
        <Panel title="Store details" className="xl:row-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <L label="Store name">
              <input className="field" value={store.name} onChange={(e) => setStore({ ...store, name: e.target.value })} />
            </L>
            <L label="Tagline">
              <input className="field" value={store.tagline} onChange={(e) => setStore({ ...store, tagline: e.target.value })} />
            </L>
            <L label="Support email">
              <input className="field" type="email" value={store.email} onChange={(e) => setStore({ ...store, email: e.target.value })} />
            </L>
            <L label="Support phone">
              <input className="field" value={store.phone} onChange={(e) => setStore({ ...store, phone: e.target.value })} />
            </L>
            <L label="Business address" className="sm:col-span-2">
              <textarea className="field min-h-20" value={store.address} onChange={(e) => setStore({ ...store, address: e.target.value })} />
            </L>
            <L label="GSTIN" hint="Printed on invoices once you add it.">
              <input className="field font-mono uppercase" maxLength={15} value={store.gstin} onChange={(e) => setStore({ ...store, gstin: e.target.value.toUpperCase() })} />
            </L>
          </div>
        </Panel>

        <Panel title="Shipping and tax">
          <div className="grid gap-4 sm:grid-cols-2">
            <L label="Flat shipping fee (₹)">
              <input className="field" type="number" min="0" step="1" value={ship.flat_rate} onChange={(e) => setShip({ ...ship, flat_rate: Number(e.target.value) })} />
            </L>
            <L label="Free shipping on orders over (₹)" hint="Set to 0 to always charge shipping.">
              <input className="field" type="number" min="0" step="1" value={ship.free_above} onChange={(e) => setShip({ ...ship, free_above: Number(e.target.value) })} />
            </L>
            <L label="GST rate (%)">
              <input className="field" type="number" min="0" max="28" step="0.01" value={tax.gst_percent} onChange={(e) => setTax({ ...tax, gst_percent: Number(e.target.value) })} />
            </L>
            <div className="flex items-end pb-2">
              <Check label="Prices include GST" checked={!!tax.prices_include_gst} onChange={(v) => setTax({ ...tax, prices_include_gst: v })} />
            </div>
          </div>
          <p className="mt-4 text-xs text-muted">Check GST rates for each product type with your accountant. Electronics components may fall under different HSN codes.</p>
        </Panel>

        <Panel title="Payments">
          <ul className="space-y-2 text-sm">
            <Status ok={!!p.key_id} label={p.key_id ? `Razorpay key ${p.key_id} (${p.mode} mode)` : "Razorpay key ID not set"} />
            <Status ok={p.secret_configured} label={p.secret_configured ? "Key secret is set" : "Key secret not set"} />
            <Status ok={p.webhook_configured} label={p.webhook_configured ? "Webhook secret is set" : "Webhook secret not set"} />
          </ul>
          <p className="mt-4 text-xs text-muted">
            Payment keys are read from the server's environment file (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET) and are never shown or stored here. Restart
            the API after changing them.
          </p>
        </Panel>
      </div>
    </form>
  );
}

function Status({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2">
      {ok ? <CheckCircle2 className="size-4 text-success" aria-hidden /> : <XCircle className="size-4 text-warn" aria-hidden />}
      <span>{label}</span>
    </li>
  );
}
