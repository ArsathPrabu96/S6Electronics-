import { Heart } from 'lucide-react'
import { ProductCard } from '../components/product/ProductCard'
import { ButtonLink } from '../components/ui/Button'
import { getProductById } from '../data/products'
import { useSeo } from '../hooks/useSeo'
import { useShop } from '../store/ShopContext'

export default function Wishlist() {
  useSeo({ title: 'Wishlist' })
  const { wishlist } = useShop()
  const items = wishlist.map(getProductById).filter((p): p is NonNullable<typeof p> => Boolean(p))
  return (
    <section className="container-x py-12 pb-24">
      <h1 className="mb-8 font-display text-3xl font-bold tracking-tight">Wishlist</h1>
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-line-strong py-20 text-center">
          <Heart className="size-8 text-cyan" />
          <p className="text-fg-2">Tap the heart on any product to save it here.</p>
          <ButtonLink to="/shop" arrow>Browse products</ButtonLink>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </section>
  )
}
