import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, FileText, ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { api, qs } from "@/services/api";
import { useDebounced } from "@/hooks/useAsync";
import type { Product } from "@/types";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/misc";
import { ART_KINDS, ProductVisual } from "@/components/product/ProductArt";
import { inr } from "@/lib/utils";
import { Check, FormError, L, Modal, PageHead, Pager, SearchInput, Table, errText, slugify, useLoad } from "./ui";

export interface AdminProduct extends Product {
  id: number;
  is_active: boolean;
  low_stock_threshold: number;
  images: { id: number; url: string; alt: string }[];
}
export interface AdminCategory {
  id: number;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
  product_count: number;
  subcategories: { id: number; slug: string; name: string; is_active: boolean }[];
}
type Brand = { id: number; slug: string; name: string };

interface Form {
  name: string;
  slug: string;
  sku: string;
  model: string;
  brand_slug: string;
  category_slug: string;
  subcategory_slug: string;
  price: string;
  mrp: string;
  stock: string;
  low_stock_threshold: string;
  image_kind: string;
  short_description: string;
  description: string;
  is_new: boolean;
  is_featured: boolean;
  is_staff_pick: boolean;
  is_active: boolean;
  popularity: string;
  tags: string;
  compatible: string;
  specs: { group: string; label: string; value: string }[];
  pinout: { pin: string; function: string }[];
}

const blank: Form = {
  name: "", slug: "", sku: "", model: "", brand_slug: "", category_slug: "", subcategory_slug: "",
  price: "", mrp: "", stock: "0", low_stock_threshold: "15", image_kind: "board-esp32",
  short_description: "", description: "", is_new: true, is_featured: false, is_staff_pick: false, is_active: true,
  popularity: "0", tags: "", compatible: "", specs: [], pinout: [],
};

function toForm(p: AdminProduct): Form {
  return {
    name: p.name, slug: p.slug, sku: p.sku, model: p.model, brand_slug: p.brand.slug, category_slug: p.category.slug,
    subcategory_slug: p.subcategory?.slug ?? "", price: String(p.price), mrp: String(p.mrp), stock: String(p.stock_qty),
    low_stock_threshold: String(p.low_stock_threshold), image_kind: p.image_kind, short_description: p.short_description,
    description: p.description, is_new: p.flags.new, is_featured: p.flags.featured, is_staff_pick: p.flags.staff_pick,
    is_active: p.is_active, popularity: String(p.popularity), tags: p.tags.join(", "), compatible: p.compatible.join(", "),
    specs: p.specs.map((s) => ({ ...s })), pinout: p.pinout.map((x) => ({ ...x })),
  };
}

const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export default function Products() {
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 300);
  const [stock, setStock] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null);
  const toast = useToast();
  const { data, error, reload } = useLoad(
    () => api.get<{ items: AdminProduct[]; total: number; page_size: number }>(`/admin/products${qs({ q: dq, stock, page })}`),
    [dq, stock, page],
  );

  async function remove(p: AdminProduct) {
    if (!confirm(`Delete "${p.name}"? Products that appear in orders are hidden instead of deleted.`)) return;
    try {
      const r = await api.del<{ deleted: boolean; message?: string }>(`/admin/products/${p.id}`);
      toast(r.deleted ? "Product deleted" : r.message ?? "Product hidden", "info");
      void reload();
    } catch (e) {
      toast(errText(e), "error");
    }
  }

  return (
    <div>
      <PageHead
        title="Products"
        sub="Seeded products are sample data. Check every spec against the manufacturer's datasheet before you sell."
        actions={
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus className="size-4" aria-hidden /> Add product
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Name, SKU or model" />
        <select className="field h-10 w-auto" value={stock} onChange={(e) => { setStock(e.target.value); setPage(1); }} aria-label="Filter by stock">
          <option value="">All stock levels</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>
      </div>
      {error && <p className="mb-3 text-danger">{error}</p>}
      <Table head={["Product", "SKU", "Category", "Price", "Stock", "Status", ""]} empty={data?.items.length === 0}>
        {data?.items.map((p) => (
          <tr key={p.id}>
            <td>
              <div className="flex items-center gap-3">
                <div className="size-10 shrink-0 overflow-hidden rounded-lg bg-bg-2">
                  <ProductVisual product={p} className="size-full" />
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-1 font-medium">{p.name}</p>
                  {p.is_sample && <span className="text-xs text-muted">Sample data</span>}
                </div>
              </div>
            </td>
            <td className="font-mono text-xs">{p.sku}</td>
            <td className="text-muted">{p.category.name}</td>
            <td className="tabular-nums">
              {inr(p.price)}
              {p.mrp > p.price && <span className="block text-xs text-muted line-through">{inr(p.mrp)}</span>}
            </td>
            <td className={p.stock_qty === 0 ? "tabular-nums text-danger" : p.stock_qty <= p.low_stock_threshold ? "tabular-nums text-warn" : "tabular-nums"}>{p.stock_qty}</td>
            <td>{p.is_active ? <Badge tone="success">Live</Badge> : <Badge>Hidden</Badge>}</td>
            <td>
              <div className="flex justify-end gap-1">
                <Link to={`/product/${p.slug}`} target="_blank" className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-fg" aria-label={`View ${p.name} in store`}>
                  <ExternalLink className="size-4" />
                </Link>
                <button onClick={() => setEditing(p)} className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-fg" aria-label={`Edit ${p.name}`}>
                  <Pencil className="size-4" />
                </button>
                <button onClick={() => remove(p)} className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-danger" aria-label={`Delete ${p.name}`}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
      {data && <Pager page={page} total={data.total} size={data.page_size} onPage={setPage} />}
      <Modal open={!!editing} wide title={editing === "new" ? "Add product" : "Edit product"} onClose={() => setEditing(null)}>
        {editing && (
          <ProductEditor
            product={editing === "new" ? null : editing}
            onSaved={(p, close) => {
              void reload();
              if (close) setEditing(null);
              else setEditing(p);
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function ProductEditor({ product, onSaved }: { product: AdminProduct | null; onSaved: (p: AdminProduct, close: boolean) => void }) {
  const toast = useToast();
  const [f, setF] = useState<Form>(product ? toForm(product) : blank);
  const [current, setCurrent] = useState<AdminProduct | null>(product);
  const [cats, setCats] = useState<AdminCategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    api.get<AdminCategory[]>("/admin/categories").then(setCats).catch(() => undefined);
    api.get<Brand[]>("/admin/brands").then(setBrands).catch(() => undefined);
  }, []);
  const subs = cats.find((c) => c.slug === f.category_slug)?.subcategories ?? [];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (Number(f.mrp) < Number(f.price)) return setErr("MRP can't be lower than the selling price.");
    setBusy(true);
    setErr(null);
    const body = {
      ...f,
      sku: f.sku.toUpperCase(),
      subcategory_slug: f.subcategory_slug || null,
      price: Number(f.price),
      mrp: Number(f.mrp),
      stock: f.stock === "" ? null : Number(f.stock),
      low_stock_threshold: Number(f.low_stock_threshold),
      popularity: Number(f.popularity),
      tags: list(f.tags),
      compatible: list(f.compatible),
      specs: f.specs.filter((s) => s.label.trim() && s.value.trim()),
      pinout: f.pinout.filter((p) => p.pin.trim()),
    };
    try {
      const p = current ? await api.put<AdminProduct>(`/admin/products/${current.id}`, body) : await api.post<AdminProduct>("/admin/products", body);
      toast(current ? "Product saved" : "Product created. You can add photos now.");
      setCurrent(p);
      onSaved(p, !!current);
    } catch (e2) {
      setErr(errText(e2));
    } finally {
      setBusy(false);
    }
  }

  async function upload(kind: "images" | "datasheet", file: File | undefined) {
    if (!file || !current) return;
    const fd = new FormData();
    fd.append("file", file);
    if (kind === "images") fd.append("alt", current.name);
    setUploading(true);
    try {
      const p = await api.post<AdminProduct>(`/admin/products/${current.id}/${kind}`, fd);
      setCurrent(p);
      onSaved(p, false);
      toast(kind === "images" ? "Photo uploaded" : "Datasheet uploaded");
    } catch (e) {
      toast(errText(e), "error");
    } finally {
      setUploading(false);
    }
  }

  async function removeImage(id: number) {
    if (!current) return;
    const p = await api.del<AdminProduct>(`/admin/products/${current.id}/images/${id}`);
    setCurrent(p);
    onSaved(p, false);
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <L label="Name" className="sm:col-span-2">
          <input className="field" required minLength={3} value={f.name} onChange={(e) => { set("name", e.target.value); if (!current) set("slug", slugify(e.target.value)); }} />
        </L>
        <L label="URL slug" hint="Lowercase letters, numbers and hyphens.">
          <input className="field font-mono" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={f.slug} onChange={(e) => set("slug", e.target.value)} />
        </L>
        <L label="SKU">
          <input className="field font-mono uppercase" required minLength={3} value={f.sku} onChange={(e) => set("sku", e.target.value)} />
        </L>
        <L label="Model or part number">
          <input className="field" value={f.model} onChange={(e) => set("model", e.target.value)} />
        </L>
        <L label="Brand">
          <select className="field" required value={f.brand_slug} onChange={(e) => set("brand_slug", e.target.value)}>
            <option value="">Choose a brand</option>
            {brands.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
          </select>
        </L>
        <L label="Category">
          <select className="field" required value={f.category_slug} onChange={(e) => { set("category_slug", e.target.value); set("subcategory_slug", ""); }}>
            <option value="">Choose a category</option>
            {cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </L>
        <L label="Subcategory">
          <select className="field" value={f.subcategory_slug} onChange={(e) => set("subcategory_slug", e.target.value)} disabled={!subs.length}>
            <option value="">None</option>
            {subs.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
          </select>
        </L>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-4">
        <L label="Price (₹, incl. GST)">
          <input className="field" type="number" min="0.01" step="0.01" required value={f.price} onChange={(e) => set("price", e.target.value)} />
        </L>
        <L label="MRP (₹)">
          <input className="field" type="number" min="0.01" step="0.01" required value={f.mrp} onChange={(e) => set("mrp", e.target.value)} />
        </L>
        <L label="Stock on hand" hint={current ? "Changes are logged in inventory history." : undefined}>
          <input className="field" type="number" min="0" step="1" value={f.stock} onChange={(e) => set("stock", e.target.value)} />
        </L>
        <L label="Low-stock alert at">
          <input className="field" type="number" min="0" step="1" value={f.low_stock_threshold} onChange={(e) => set("low_stock_threshold", e.target.value)} />
        </L>
      </fieldset>

      <fieldset className="grid gap-4">
        <L label="Short description" hint="Shown on product cards. Up to 300 characters.">
          <input className="field" maxLength={300} value={f.short_description} onChange={(e) => set("short_description", e.target.value)} />
        </L>
        <L label="Full description">
          <textarea className="field min-h-28" maxLength={10000} value={f.description} onChange={(e) => set("description", e.target.value)} />
        </L>
        <div className="grid gap-4 sm:grid-cols-2">
          <L label="Search tags" hint="Comma-separated.">
            <input className="field" value={f.tags} onChange={(e) => set("tags", e.target.value)} />
          </L>
          <L label="Compatible product slugs" hint="Comma-separated, e.g. esp32-devkit-v1.">
            <input className="field font-mono text-sm" value={f.compatible} onChange={(e) => set("compatible", e.target.value)} />
          </L>
        </div>
      </fieldset>

      <RowEditor
        title="Specifications"
        hint="Copy values from the manufacturer's datasheet. Don't estimate."
        rows={f.specs}
        cols={[{ k: "group", label: "Group", w: "sm:w-32" }, { k: "label", label: "Label", w: "sm:w-48" }, { k: "value", label: "Value", w: "flex-1" }]}
        blankRow={{ group: "General", label: "", value: "" }}
        onChange={(r) => set("specs", r)}
      />
      <RowEditor
        title="Pinout"
        rows={f.pinout}
        cols={[{ k: "pin", label: "Pin", w: "sm:w-32" }, { k: "function", label: "Function", w: "flex-1" }]}
        blankRow={{ pin: "", function: "" }}
        onChange={(r) => set("pinout", r)}
      />

      <fieldset className="grid gap-4 sm:grid-cols-[1fr_auto]">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Check label="Visible in store" checked={f.is_active} onChange={(v) => set("is_active", v)} />
          <Check label="New arrival" checked={f.is_new} onChange={(v) => set("is_new", v)} />
          <Check label="Featured on home page" checked={f.is_featured} onChange={(v) => set("is_featured", v)} />
          <Check label="Staff pick" checked={f.is_staff_pick} onChange={(v) => set("is_staff_pick", v)} />
        </div>
        <L label="Illustration when no photo">
          <select className="field h-10" value={f.image_kind} onChange={(e) => set("image_kind", e.target.value)}>
            {ART_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </L>
      </fieldset>

      <fieldset className="rounded-xl border border-line p-4">
        <legend className="px-1 text-sm font-medium">Photos and datasheet</legend>
        {!current ? (
          <p className="text-sm text-muted">Save the product first, then add photos and a datasheet.</p>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              {current.images.map((img) => (
                <div key={img.id} className="group relative size-24 overflow-hidden rounded-lg border border-line">
                  <img src={img.url} alt={img.alt} className="size-full object-cover" />
                  <button type="button" onClick={() => removeImage(img.id)} className="absolute right-1 top-1 rounded-md bg-black/70 p-1 text-white hover:text-danger" aria-label="Remove photo">
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
              {current.images.length < 8 && (
                <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line text-xs text-muted hover:border-primary hover:text-fg">
                  <ImagePlus className="size-5" aria-hidden />
                  Add photo
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading} onChange={(e) => { void upload("images", e.target.files?.[0]); e.target.value = ""; }} />
                </label>
              )}
            </div>
            <p className="text-xs text-muted">JPEG, PNG or WebP, up to 5 MB, 8 photos max. Use your own photos or ones you have permission to use.</p>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {current.datasheet_url ? (
                <a href={current.datasheet_url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-primary hover:text-accent">
                  <FileText className="size-4" aria-hidden /> Current datasheet
                </a>
              ) : (
                <span className="text-muted">No datasheet uploaded.</span>
              )}
              <label className="cursor-pointer rounded-lg border border-line px-3 py-1.5 hover:border-primary">
                {current.datasheet_url ? "Replace PDF" : "Upload PDF"}
                <input type="file" accept="application/pdf" className="sr-only" disabled={uploading} onChange={(e) => { void upload("datasheet", e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </div>
          </div>
        )}
      </fieldset>

      <FormError msg={err} />
      <div className="flex gap-3">
        <Button loading={busy}>{current ? "Save product" : "Create product"}</Button>
      </div>
    </form>
  );
}

type Col<T> = { k: keyof T & string; label: string; w: string };
function RowEditor<T extends Record<string, string>>({
  title,
  hint,
  rows,
  cols,
  blankRow,
  onChange,
}: {
  title: string;
  hint?: string;
  rows: T[];
  cols: Col<T>[];
  blankRow: T;
  onChange: (r: T[]) => void;
}) {
  return (
    <fieldset className="rounded-xl border border-line p-4">
      <legend className="px-1 text-sm font-medium">{title}</legend>
      {hint && <p className="mb-3 text-xs text-muted">{hint}</p>}
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="flex flex-col gap-2 sm:flex-row">
            {cols.map((c) => (
              <input
                key={c.k}
                className={`field h-9 text-sm ${c.w}`}
                placeholder={c.label}
                aria-label={`${title} row ${i + 1} ${c.label}`}
                value={r[c.k]}
                onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, [c.k]: e.target.value } : x)))}
              />
            ))}
            <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="self-start rounded-lg p-2 text-muted hover:text-danger" aria-label={`Remove ${title} row ${i + 1}`}>
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange([...rows, { ...blankRow }])} className="mt-3 flex items-center gap-1 text-sm text-primary hover:text-accent">
        <Plus className="size-4" aria-hidden /> Add row
      </button>
    </fieldset>
  );
}
