import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getProductById } from '../data/products'
import type { CartLine, Product } from '../types'

interface ShopState {
  cart: CartLine[]
  wishlist: string[]
  cartOpen: boolean
  cartCount: number
  subtotal: number
  lines: { product: Product; quantity: number }[]
  addToCart: (productId: string, quantity?: number) => void
  setQuantity: (productId: string, quantity: number) => void
  removeFromCart: (productId: string) => void
  toggleWishlist: (productId: string) => void
  isWishlisted: (productId: string) => boolean
  setCartOpen: (open: boolean) => void
}

const ShopContext = createContext<ShopState | null>(null)

const MAX_QTY = 99

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

/**
 * Guest cart and wishlist kept in localStorage.
 * Phase 3 syncs these with the server-side carts / wishlists tables once the user signs in.
 * Prices are always re-read from the catalogue, never trusted from storage.
 */
export function ShopProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>(() => load('syn6.cart', []))
  const [wishlist, setWishlist] = useState<string[]>(() => load('syn6.wishlist', []))
  const [cartOpen, setCartOpen] = useState(false)

  useEffect(() => localStorage.setItem('syn6.cart', JSON.stringify(cart)), [cart])
  useEffect(() => localStorage.setItem('syn6.wishlist', JSON.stringify(wishlist)), [wishlist])

  const addToCart = useCallback((productId: string, quantity = 1) => {
    const product = getProductById(productId)
    if (!product || product.stock === 'out_of_stock') return
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === productId)
      if (existing) {
        return prev.map((l) =>
          l.productId === productId ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + quantity) } : l,
        )
      }
      return [...prev, { productId, quantity: Math.min(MAX_QTY, quantity) }]
    })
    setCartOpen(true)
  }, [])

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.productId !== productId)
        : prev.map((l) => (l.productId === productId ? { ...l, quantity: Math.min(MAX_QTY, quantity) } : l)),
    )
  }, [])

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((l) => l.productId !== productId))
  }, [])

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) => (prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]))
  }, [])

  const value = useMemo<ShopState>(() => {
    const lines = cart
      .map((l) => ({ product: getProductById(l.productId), quantity: l.quantity }))
      .filter((l): l is { product: Product; quantity: number } => Boolean(l.product))
    return {
      cart,
      wishlist,
      cartOpen,
      lines,
      cartCount: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0),
      addToCart,
      setQuantity,
      removeFromCart,
      toggleWishlist,
      isWishlisted: (id) => wishlist.includes(id),
      setCartOpen,
    }
  }, [cart, wishlist, cartOpen, addToCart, setQuantity, removeFromCart, toggleWishlist])

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>
}

export function useShop() {
  const ctx = useContext(ShopContext)
  if (!ctx) throw new Error('useShop must be used inside ShopProvider')
  return ctx
}
