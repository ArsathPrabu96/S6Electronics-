import { categories } from '../data/categories'
import type { Product } from '../types'

/** Matches product name, SKU, brand, category and subcategory. Every search word must match. */
export function searchProducts(list: Product[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return list
  return list.filter((p) => {
    const cat = categories.find((c) => c.slug === p.category)
    const sub = cat?.subcategories.find((s) => s.slug === p.subcategory)
    const hay = [p.name, p.sku, p.brand, cat?.name, sub?.name, ...p.highlights].join(' ').toLowerCase()
    return words.every((w) => hay.includes(w))
  })
}
