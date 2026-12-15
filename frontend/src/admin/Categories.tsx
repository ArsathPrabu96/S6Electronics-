import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/services/api";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/misc";
import { CATEGORY_ICONS, CategoryIcon } from "@/components/layout/CategoryIcon";
import { Check, FormError, L, Modal, PageHead, Panel, errText, slugify, useLoad } from "./ui";
import type { AdminCategory } from "./Products";

interface Form {
  id?: number;
  name: string;
  slug: string;
  description: string;
  icon: string;
  parent_slug: string;
  sort_order: number;
  is_active: boolean;
}

export default function Categories() {
  const toast = useToast();
  const { data, error, reload } = useLoad(() => api.get<AdminCategory[]>("/admin/categories"), []);
  const brands = useLoad(() => api.get<{ id: number; slug: string; name: string }[]>("/admin/brands"), []);
  const [form, setForm] = useState<Form | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [brand, setBrand] = useState("");

  function open(f: Partial<Form>) {
    setErr(null);
    setForm({ name: "", slug: "", description: "", icon: "cpu", parent_slug: "", sort_order: 0, is_active: true, ...f });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setErr(null);
    const { id, ...body } = form;
    try {
      const payload = { ...body, parent_slug: body.parent_slug || null };
      if (id) await api.put(`/admin/categories/${id}`, payload);
      else await api.post("/admin/categories", payload);
      toast("Category saved");
      setForm(null);
      void reload();
    } catch (e2) {
      setErr(errText(e2));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number, name: string) {
    if (!confirm(`Delete "${name}"?`)) return;
    try {
      await api.del(`/admin/categories/${id}`);
      toast("Category deleted", "info");
      void reload();
    } catch (e) {
      toast(errText(e), "error");
    }
  }

  async function addBrand(e: React.FormEvent) {
    e.preventDefault();
    if (!brand.trim()) return;
    try {
      await api.post("/admin/brands", { name: brand.trim(), slug: slugify(brand) });
      setBrand("");
      toast("Brand added");
      void brands.reload();
    } catch (e2) {
      toast(errText(e2), "error");
    }
  }

  return (
    <div>
      <PageHead
        title="Categories"
        sub="Hidden categories and subcategories don't appear in the store."
        actions={
          <Button size="sm" onClick={() => open({})}>
            <Plus className="size-4" aria-hidden /> Add category
          </Button>
        }
      />
      {error && <p className="text-danger">{error}</p>}
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          {data?.map((c) => (
            <div key={c.id} className="card p-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-accent">
                  <CategoryIcon name={c.icon} className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {c.name} {!c.is_active && <Badge className="ml-1">Hidden</Badge>}
                  </p>
                  <p className="text-xs text-muted">
                    /{c.slug}, {c.product_count} products
                  </p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => open({ parent_slug: c.slug })}>
                  <Plus className="size-4" aria-hidden /> Subcategory
                </Button>
                <button onClick={() => open({ ...c, parent_slug: "" })} className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-fg" aria-label={`Edit ${c.name}`}>
                  <Pencil className="size-4" />
                </button>
                <button onClick={() => remove(c.id, c.name)} className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-danger" aria-label={`Delete ${c.name}`}>
                  <Trash2 className="size-4" />
                </button>
              </div>
              {c.subcategories.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2 border-t border-line/60 pt-3">
                  {c.subcategories.map((s) => (
                    <li key={s.id} className="flex items-center gap-1 rounded-lg bg-bg-2 py-1 pl-3 pr-1 text-sm">
                      <span className={s.is_active ? "" : "text-muted line-through"}>{s.name}</span>
                      <button
                        onClick={() => open({ id: s.id, name: s.name, slug: s.slug, is_active: s.is_active, parent_slug: c.slug })}
                        className="rounded p-1 text-muted hover:text-fg"
                        aria-label={`Edit ${s.name}`}
                      >
                        <Pencil className="size-3" />
                      </button>
                      <button onClick={() => remove(s.id, s.name)} className="rounded p-1 text-muted hover:text-danger" aria-label={`Delete ${s.name}`}>
                        <Trash2 className="size-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
        <Panel title="Brands">
          <ul className="mb-4 flex flex-wrap gap-2 text-sm">
            {brands.data?.map((b) => (
              <li key={b.id} className="rounded-lg bg-bg-2 px-3 py-1">
                {b.name}
              </li>
            ))}
          </ul>
          <form onSubmit={addBrand} className="flex gap-2">
            <input className="field h-9" placeholder="New brand name" aria-label="New brand name" value={brand} onChange={(e) => setBrand(e.target.value)} />
            <Button size="sm" variant="subtle">
              Add
            </Button>
          </form>
        </Panel>
      </div>

      <Modal open={!!form} title={form?.id ? "Edit category" : form?.parent_slug ? "Add subcategory" : "Add category"} onClose={() => setForm(null)}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <L label="Name">
              <input className="field" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: form.id ? form.slug : slugify(e.target.value) })} />
            </L>
            <L label="URL slug">
              <input className="field font-mono" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </L>
            <L label="Parent category">
              <select className="field" value={form.parent_slug} onChange={(e) => setForm({ ...form, parent_slug: e.target.value })}>
                <option value="">None (top-level category)</option>
                {data?.filter((c) => c.id !== form.id).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </L>
            {!form.parent_slug && (
              <>
                <L label="Description">
                  <textarea className="field min-h-20" maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </L>
                <div className="grid grid-cols-2 gap-4">
                  <L label="Icon">
                    <select className="field" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
                      {Object.keys(CATEGORY_ICONS).map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </L>
                  <L label="Sort order">
                    <input className="field" type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
                  </L>
                </div>
              </>
            )}
            <Check label="Visible in store" checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} />
            <FormError msg={err} />
            <Button loading={busy}>Save category</Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
