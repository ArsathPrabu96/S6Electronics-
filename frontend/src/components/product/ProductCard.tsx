import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, ShoppingCart, Check, Plus } from "lucide-react";
import { useState } from "react";
import type { Product } from "@/types";
import { cn, inr } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useToast } from "@/context/ToastContext";
import { ProductVisual } from "./ProductArt";
import { Badge, Rating } from "@/components/ui/misc";

export function StockBadge({ product }: { product: Pick<Product, "stock_status" | "stock_qty"> }) {
  if (product.stock_status === "out_of_stock") return <Badge tone="danger">Out of stock</Badge>;
  if (product.stock_status === "low_stock") return <Badge tone="warn">Only {product.stock_qty} left</Badge>;
  return <Badge tone="success">In stock</Badge>;
}

export function Price({ price, mrp, discount, size = "md" }: { price: number; mrp: number; discount: number; size?: "md" | "lg" }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={cn("font-display font-semibold text-fg", size === "lg" ? "text-3xl" : "text-lg")}>{inr(price)}</span>
      {mrp > price && (
        <>
          <span className={cn("text-muted line-through", size === "lg" ? "text-base" : "text-sm")}>
            <span className="sr-only">MRP </span>
            {inr(mrp)}
          </span>
          <span className={cn("font-medium text-success", size === "lg" ? "text-base" : "text-sm")}>{discount}% off</span>
        </>
      )}
    </div>
  );
}

export function WishlistButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const wl = useWishlist();
  const toast = useToast();
  const active = wl.has(slug);
  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      onClick={(e) => {
        e.preventDefault();
        const added = wl.toggle(slug);
        toast(added ? "Saved to your wishlist" : "Removed from your wishlist", "info");
      }}
      aria-pressed={active}
      aria-label={active ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={cn(
        "grid size-9 place-items-center rounded-full border border-line bg-bg/70 backdrop-blur transition-colors hover:border-accent/50",
        active ? "text-danger" : "text-muted hover:text-fg",
        className,
      )}
    >
      <Heart className={cn("size-4", active && "fill-current")} />
    </motion.button>
  );
}

export function AddToCartButton({ product, qty = 1, className, full, compact }: { product: Product; qty?: number; className?: string; full?: boolean; compact?: boolean }) {
  const cart = useCart();
  const toast = useToast();
  const [done, setDone] = useState(false);
  const disabled = product.stock_status === "out_of_stock";
  const label = disabled ? "Out of stock" : done ? "Added" : "Add to cart";
  return (
    <button
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        cart.add(product.slug, qty);
        setDone(true);
        toast(`${product.name.split("(")[0].trim()} added to cart`);
        setTimeout(() => setDone(false), 1400);
      }}
      aria-label={compact ? `${label}: ${product.name}` : undefined}
      title={compact ? label : undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 text-sm font-medium transition-all active:scale-[0.94] disabled:cursor-not-allowed disabled:opacity-40",
        compact ? "size-10 rounded-full" : "h-10 rounded-full px-4",
        done ? "bg-success/15 text-success" : "bg-primary text-bg font-semibold hover:bg-primary-600",
        full && "w-full",
        className,
      )}
    >
      {done ? <Check className="size-4" aria-hidden /> : compact ? <Plus className="size-5" aria-hidden /> : <ShoppingCart className="size-4" aria-hidden />}
      {!compact && label}
    </button>
  );
}

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  return (
    <article className="group tile flex h-full flex-col p-2 hover:border-primary/50">
      <Link to={`/product/${product.slug}`} className="well relative block aspect-[4/3] overflow-hidden" aria-label={product.name}>
        <ProductVisual
          product={product}
          className="size-full object-contain p-4 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]"
        />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap items-start gap-1.5">
          {product.discount_percent > 0 && <Badge tone="accent" className="bg-bg/85 backdrop-blur-sm">-{product.discount_percent}%</Badge>}
          {product.flags.new && <Badge tone="primary" className="bg-bg/85 backdrop-blur-sm">New</Badge>}
        </div>
        {priority && <span className="sr-only">Featured</span>}
      </Link>
      <WishlistButton slug={product.slug} name={product.name} className="absolute right-4 top-4 size-8" />

      <div className="flex flex-1 flex-col gap-1.5 px-2 pb-1 pt-3 sm:px-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className="font-mono text-[0.68rem] text-muted">{product.sku}</span>
          <StockBadge product={product} />
        </div>
        <h3 className="line-clamp-2 min-h-[2.6em] text-[0.95rem] font-medium leading-snug">
          <Link to={`/product/${product.slug}`} className="hover:text-accent">
            {product.name}
          </Link>
        </h3>
        <Rating value={product.rating_avg} count={product.rating_count} />
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <Price price={product.price} mrp={product.mrp} discount={product.discount_percent} />
          <AddToCartButton product={product} compact />
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="tile p-2">
      <div className="skeleton aspect-[4/3] rounded-[var(--radius-inner)]" />
      <div className="space-y-3 p-2.5">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-2/3" />
        <div className="flex justify-between">
          <div className="skeleton h-6 w-24" />
          <div className="skeleton size-10 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function ProductGrid({ products, loading, count = 8 }: { products: Product[] | null; loading?: boolean; count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {loading || !products
        ? Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />)
        : products.map((p) => <ProductCard key={p.slug} product={p} />)}
    </div>
  );
}
