import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FREE_SHIPPING_THRESHOLD } from '../components/layout/CartDrawer'
import { ButtonLink } from '../components/ui/Button'
import { useSeo } from '../hooks/useSeo'
import { formatINR } from '../lib/format'
import { useShop } from '../store/ShopContext'

/** Sample flat shipping fee below the free-shipping threshold. Final rules come from shipping settings in Phase 4. */
const SAMPLE_SHIPPING_FEE = 49

export default function Cart() {
  useSeo({ title: 'Shopping cart' })
  const { lines, subtotal, setQuantity, removeFromCart } = useShop()
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SAMPLE_SHIPPING_FEE
  const total = subtotal + shipping

  if (lines.length === 0) {
    return (
      <section className="container-x flex flex-col items-center gap-4 py-28 text-center">
        <ShoppingCart className="size-10 text-cyan" />
        <h1 className="font-display text-2xl font-bold">Your cart is empty</h1>
        <ButtonLink to="/shop" arrow>Browse products</ButtonLink>
      </section>
    )
  }

  return (
    <section className="container-x grid gap-8 py-12 pb-24 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div>
        <h1 className="mb-6 font-display text-3xl font-bold tracking-tight">Shopping cart</h1>
        <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
          {lines.map(({ product, quantity }) => (
            <li key={product.id} className="flex gap-4 p-4 sm:p-5">
              <Link to={`/product/${product.slug}`} className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-elevated">
                <img src={product.image} alt="" className="size-full object-cover" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Link to={`/product/${product.slug}`} className="line-clamp-2 font-medium hover:text-cyan">{product.name}</Link>
                <p className="font-display text-xs text-fg-3">{product.sku} · {formatINR(product.price)} each</p>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="flex items-center gap-3 rounded-lg border border-line-strong px-2.5 py-1.5">
                    <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(product.id, quantity - 1)}><Minus className="size-4" /></button>
                    <span className="w-6 text-center font-semibold">{quantity}</span>
                    <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(product.id, quantity + 1)}><Plus className="size-4" /></button>
                  </div>
                  <span className="font-display text-lg font-bold">{formatINR(product.price * quantity)}</span>
                </div>
              </div>
              <button type="button" aria-label={`Remove ${product.name}`} onClick={() => removeFromCart(product.id)} className="self-start text-fg-3 hover:text-sale"><Trash2 className="size-5" /></button>
            </li>
          ))}
        </ul>
      </div>
      <aside className="h-fit space-y-4 rounded-2xl border border-line bg-elevated p-6 lg:sticky lg:top-28">
        <h2 className="font-display text-xl font-bold">Order summary</h2>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between"><dt className="text-fg-2">Subtotal</dt><dd>{formatINR(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-fg-2">Shipping (sample rule)</dt><dd>{shipping ? formatINR(shipping) : 'Free'}</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-base font-semibold"><dt>Total</dt><dd className="font-display text-xl">{formatINR(total)}</dd></div>
        </dl>
        <p className="text-xs text-fg-3">Prices include GST. Coupons are validated on the server and arrive with checkout in Phase 3.</p>
        <ButtonLink to="/checkout" size="lg" arrow className="w-full">Proceed to checkout</ButtonLink>
      </aside>
    </section>
  )
}
