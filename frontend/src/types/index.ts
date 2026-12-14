export interface Subcategory {
  slug: string
  name: string
}

export interface Category {
  slug: string
  name: string
  description: string
  image: string
  subcategories: Subcategory[]
}

export interface ProductSpec {
  label: string
  value: string
}

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock'

export interface Product {
  id: string
  slug: string
  sku: string
  name: string
  brand: string
  category: string
  subcategory: string
  /** Selling price in INR (whole rupees). */
  price: number
  /** Maximum retail price in INR. */
  mrp: number
  stock: StockStatus
  /** Sample rating used for layout only — replace with real reviews from the API. */
  sampleRating?: number
  image: string
  gallery?: string[]
  highlights: string[]
  description: string
  specs: ProductSpec[]
  specSource?: string
  datasheetUrl?: string
  compatibleWith?: string[]
  isNew?: boolean
  isBestseller?: boolean
  /** ISO date the product was added; drives "Newest" sorting. */
  addedAt: string
  popularity: number
}

export interface CartLine {
  productId: string
  quantity: number
}
