/** Catalogue data from the FastAPI backend. */
import { api, qs } from "./api";
import type { Brand, Category, Paged, Product, ProductQuery } from "@/types";

export interface StoreConfig {
  shipping: { flat_rate: number; free_above: number };
  tax: { gst_percent: number; prices_include_gst: boolean };
  store: { name: string; email: string; phone: string; address: string };
  razorpay_key_id: string | null;
  payments_enabled: boolean;
}

// small in-memory cache for data that rarely changes during a visit
const cache = new Map<string, Promise<unknown>>();
function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!cache.has(key)) {
    const p = load().catch((e) => {
      cache.delete(key);
      throw e;
    });
    cache.set(key, p);
  }
  return cache.get(key) as Promise<T>;
}

export const catalog = {
  config: () => cached("config", () => api.get<StoreConfig>("/config")),
  categories: () => cached("categories", () => api.get<Category[]>("/categories")),
  category: async (slug: string) => (await catalog.categories()).find((c) => c.slug === slug) ?? null,
  brands: () => cached("brands", () => api.get<Brand[]>("/brands")),

  async product(slug: string): Promise<Product | null> {
    try {
      return await api.get<Product>(`/products/${encodeURIComponent(slug)}`);
    } catch (e) {
      if ((e as { status?: number }).status === 404) return null;
      throw e;
    }
  },
  related: (slug: string, limit = 4) => api.get<Product[]>(`/products/${encodeURIComponent(slug)}/related?limit=${limit}`),

  async productsBySlugs(slugs: string[]): Promise<Product[]> {
    if (!slugs.length) return [];
    const res = await api.get<Paged<Product>>(`/products${qs({ slugs, page_size: 60 })}`);
    // keep the caller's order
    return slugs.map((s) => res.items.find((p) => p.slug === s)).filter(Boolean) as Product[];
  },

  async suggest(q: string): Promise<Product[]> {
    if (q.trim().length < 2) return [];
    return (await api.get<Paged<Product>>(`/products${qs({ q, page_size: 6 })}`)).items;
  },

  products: (query: ProductQuery = {}) =>
    api.get<Paged<Product>>(
      `/products${qs({
        q: query.q,
        category: query.category,
        subcategory: query.subcategory,
        brand: query.brands,
        min_price: query.min_price,
        max_price: query.max_price,
        in_stock: query.in_stock,
        min_rating: query.min_rating,
        min_discount: query.min_discount,
        flag: query.flag,
        sort: query.sort,
        page: query.page,
        page_size: query.page_size,
      })}`,
    ),
};
