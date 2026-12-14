const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

export const formatINR = (value: number) => inr.format(value)

export const discountPercent = (price: number, mrp: number) =>
  mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0

/** True for real photos (JPG/PNG/WebP); false for the vector illustrations used as fallbacks. */
export const isPhoto = (src: string) => !src.endsWith('.svg')
