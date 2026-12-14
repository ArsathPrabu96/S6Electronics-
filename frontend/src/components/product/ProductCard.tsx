import { motion, useReducedMotion } from 'framer-motion'
import { Heart, ShoppingCart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { discountPercent, formatINR, isPhoto } from '../../lib/format'
import { useShop } from '../../store/ShopContext'
import type { Product } from '../../types'
import { Badge, StockBadge } from '../ui/Badge'
import { Rating } from '../ui/Rating'

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, toggleWishlist, isWishlisted } = useShop()
  const reduce = useReducedMotion()
  const off = discountPercent(product.price, product.mrp)
  const wished = isWishlisted(product.id)
  const soldOut = product.stock === 'out_of_stock'

  return (
    <motion.article
      whileHover={reduce ? undefined : { y: -6 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-card transition-colors duration-300 hover:border-blue/70 hover:bg-card-hover hover:shadow-glow"
    >
      <Link
        to={`/product/${product.slug}`}
        className="relative block aspect-[302/236] overflow-hidden bg-[radial-gradient(circle_at_50%_50%,#17294a_0%,#121a26_75%)]"
        aria-label={product.name}
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          width={240}
          height={240}
          className={
            isPhoto(product.image)
              ? 'absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105'
              : 'absolute inset-0 m-auto h-[84%] w-auto object-contain transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105'
          }
        />
        {isPhoto(product.image) && <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card/70 via-transparent to-base/30" aria-hidden />}
      </Link>
      <div className="absolute left-3.5 top-3.5 flex gap-1.5">
        {product.isBestseller ? <Badge tone="best">BESTSELLER</Badge> : product.isNew ? <Badge tone="new">NEW</Badge> : off > 0 && <Badge tone="sale">-{off}%</Badge>}
      </div>
      <button
        type="button"
        onClick={() => toggleWishlist(product.id)}
        aria-pressed={wished}
        aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
        className="absolute right-3.5 top-3.5 grid size-9 place-items-center rounded-full border border-line-strong bg-base/60 backdrop-blur-xl transition hover:border-sale/60"
      >
        <Heart className={`size-[18px] transition ${wished ? 'fill-sale text-sale' : 'text-white'}`} />
      </button>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-2.5 sm:p-4">
        <p className="truncate font-display text-[11px] font-medium tracking-wide text-fg-3 sm:text-xs">SKU: {product.sku}</p>
        <Link to={`/product/${product.slug}`} className="line-clamp-2 min-h-10 font-display text-[15px] font-medium leading-5 tracking-tight hover:text-cyan sm:min-h-12 sm:text-lg sm:leading-6">
          {product.name}
        </Link>
        <Rating value={product.sampleRating} />
        <div className="mt-auto flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-bold sm:text-xl">{formatINR(product.price)}</span>
            {off > 0 && <span className="text-[13px] text-fg-3 line-through">{formatINR(product.mrp)}</span>}
            {off > 0 && <span className="hidden text-xs font-semibold text-success sm:inline">{off}% off</span>}
          </div>
          <span className="hidden sm:inline-flex"><StockBadge status={product.stock} /></span>
        </div>
        <button
          type="button"
          disabled={soldOut}
          onClick={() => addToCart(product.id)}
          className="mt-1 inline-flex items-center justify-center gap-2 rounded-[10px] text-[13px] sm:text-sm border border-blue/50 bg-blue/10 py-2.5 font-semibold text-cyan sm:py-[11px] transition-all duration-200 hover:border-transparent hover:bg-gradient-to-r hover:from-blue hover:to-[#009eff] hover:text-white active:scale-[0.97] disabled:cursor-not-allowed disabled:border-line disabled:bg-transparent disabled:text-fg-3 group-hover:border-transparent group-hover:bg-gradient-to-r group-hover:from-blue group-hover:to-[#009eff] group-hover:text-white"
        >
          <ShoppingCart className="size-4" aria-hidden />
          {soldOut ? 'Out of stock' : 'Add to Cart'}
        </button>
      </div>
    </motion.article>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-card" aria-hidden>
      <div className="aspect-[302/236] bg-elevated" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/2 rounded bg-elevated" />
        <div className="h-5 w-5/6 rounded bg-elevated" />
        <div className="h-5 w-1/3 rounded bg-elevated" />
        <div className="h-10 rounded-[10px] bg-elevated" />
      </div>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.6s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
    </div>
  )
}
