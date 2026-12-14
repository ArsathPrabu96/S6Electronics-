import { AnimatePresence, motion } from 'framer-motion'
import { Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { formatINR } from '../../lib/format'
import { useShop } from '../../store/ShopContext'
import { ButtonLink } from '../ui/Button'

export const FREE_SHIPPING_THRESHOLD = 499

export function CartDrawer() {
  const { cartOpen, setCartOpen, lines, subtotal, setQuantity, removeFromCart } = useShop()
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)

  useEffect(() => {
    if (!cartOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setCartOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cartOpen, setCartOpen])

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div className="fixed inset-0 z-50 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCartOpen(false)} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-line bg-elevated"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <header className="flex items-center justify-between border-b border-line p-5">
              <h2 className="font-display text-xl font-bold">Your cart</h2>
              <button type="button" aria-label="Close cart" onClick={() => setCartOpen(false)}>
                <X className="size-6" />
              </button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <div className="grid size-16 place-items-center rounded-2xl bg-blue/15">
                  <ShoppingCart className="size-7 text-cyan" />
                </div>
                <p className="font-display text-lg">Your cart is empty</p>
                <p className="text-sm text-fg-2">Find boards, sensors and modules for your next build.</p>
                <ButtonLink to="/shop" arrow>Browse products</ButtonLink>
              </div>
            ) : (
              <>
                <div className="border-b border-line px-5 py-3 text-sm">
                  {remaining > 0 ? (
                    <p className="text-fg-2">Add <span className="font-semibold text-fg">{formatINR(remaining)}</span> more for free shipping (sample offer)</p>
                  ) : (
                    <p className="text-success">You’ve unlocked free shipping (sample offer)</p>
                  )}
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-gradient-to-r from-blue to-cyan transition-all duration-500" style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }} />
                  </div>
                </div>
                <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
                  <AnimatePresence initial={false}>
                    {lines.map(({ product, quantity }) => (
                      <motion.li key={product.id} layout exit={{ opacity: 0, x: 40 }} className="flex gap-4 py-4">
                        <Link to={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-card">
                          <img src={product.image} alt="" className="size-full rounded-xl object-cover" />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <p className="line-clamp-2 text-sm font-medium">{product.name}</p>
                          <p className="font-display text-[11px] text-fg-3">{product.sku}</p>
                          <div className="mt-auto flex items-center justify-between">
                            <div className="flex items-center gap-3 rounded-lg border border-line-strong px-2 py-1">
                              <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(product.id, quantity - 1)}><Minus className="size-3.5" /></button>
                              <span className="w-5 text-center text-sm font-semibold" aria-live="polite">{quantity}</span>
                              <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(product.id, quantity + 1)}><Plus className="size-3.5" /></button>
                            </div>
                            <span className="font-display font-bold">{formatINR(product.price * quantity)}</span>
                          </div>
                        </div>
                        <button type="button" aria-label={`Remove ${product.name}`} onClick={() => removeFromCart(product.id)} className="self-start text-fg-3 hover:text-sale">
                          <Trash2 className="size-4" />
                        </button>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <footer className="space-y-3 border-t border-line p-5">
                  <div className="flex justify-between text-sm"><span className="text-fg-2">Subtotal</span><span className="font-display text-lg font-bold">{formatINR(subtotal)}</span></div>
                  <p className="text-xs text-fg-3">Shipping and coupons are calculated at checkout.</p>
                  <ButtonLink to="/cart" variant="secondary" className="w-full">View cart</ButtonLink>
                  <ButtonLink to="/checkout" arrow className="w-full">Checkout</ButtonLink>
                </footer>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
