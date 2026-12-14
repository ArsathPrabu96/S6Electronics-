export interface Brand {
  slug: string;
  name: string;
}

export interface Subcategory {
  slug: string;
  name: string;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  icon: string;
  subcategories: Subcategory[];
  product_count?: number;
}

export interface SpecRow {
  group: string;
  label: string;
  value: string;
}

export interface PinRow {
  pin: string;
  function: string;
}

export interface ProductImage {
  url: string;
  alt: string;
}

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export interface ProductFlags {
  new: boolean;
  featured: boolean;
  staff_pick: boolean;
}

export interface Product {
  id?: number;
  slug: string;
  name: string;
  sku: string;
  model: string;
  brand: Brand;
  category: { slug: string; name: string };
  subcategory: { slug: string; name: string } | null;
  price: number;
  mrp: number;
  discount_percent: number;
  stock_status: StockStatus;
  stock_qty: number;
  image_kind: string;
  images: ProductImage[];
  flags: ProductFlags;
  popularity: number;
  short_description: string;
  description: string;
  specs: SpecRow[];
  pinout: PinRow[];
  datasheet_url: string | null;
  compatible: string[];
  tags: string[];
  rating_avg: number | null;
  rating_count: number;
  is_sample: boolean;
  created_at: string;
}

export type SortKey =
  | "relevance"
  | "price_asc"
  | "price_desc"
  | "newest"
  | "best_selling"
  | "popularity"
  | "rating";

export interface ProductQuery {
  q?: string;
  category?: string;
  subcategory?: string;
  brands?: string[];
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  min_rating?: number;
  min_discount?: number;
  flag?: "new" | "featured" | "staff_pick" | "offers";
  sort?: SortKey;
  page?: number;
  page_size?: number;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface Coupon {
  code: string;
  description: string;
  type: "percent" | "flat";
  value: number;
  min_order: number;
  max_discount: number | null;
}

export interface CartLine {
  slug: string;
  qty: number;
}

export interface CartTotals {
  subtotal: number;
  mrp_total: number;
  discount: number;
  coupon_discount: number;
  shipping: number;
  total: number;
  gst_included: number;
  item_count: number;
}

export interface Review {
  id: number;
  rating: number;
  title: string;
  body: string;
  author: string;
  verified_purchase: boolean;
  created_at: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: "customer" | "admin";
  marketing_opt_in?: boolean;
  created_at: string;
}

export interface Address {
  id?: number;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
}

export interface OrderItem {
  product_slug: string;
  name: string;
  sku: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export interface Order {
  id: number;
  order_number: string;
  status: OrderStatus;
  payment_status: "pending" | "paid" | "failed" | "refunded";
  subtotal: number;
  discount: number;
  shipping_fee: number;
  total: number;
  coupon_code: string | null;
  items: OrderItem[];
  shipping_address: Address;
  email: string;
  phone: string;
  carrier: string | null;
  tracking_number: string | null;
  created_at: string;
  history: { status: string; note: string | null; created_at: string }[];
}
