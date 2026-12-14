import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Heart, ShoppingCart, Check } from "lucide-react";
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
        "grid size-9 place-items-center rounded-full border border-line bg-bg/70 backdrop-blur transition-colors hover:border-cyan/50",
        active ? "text-danger" : "text-muted hover:text-fg",
        className,
      )}
    >
      <Heart className={cn("size-4", active && "fill-current")} />
    </motion.button>
  );
}

export function AddToCartButton({ product, qty = 1, className, full }: { product: Product; qty?: number; className?: string; full?: boolean }) {
  const cart = useCart();
  const toast = useToast();
  const [done, setDone] = useState(false);
  const disabled = product.stock_status === "out_of_stock";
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
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-medium transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
        done ? "bg-success/15 text-success" : "bg-primary text-white hover:bg-primary-600",
        full && "w-full",
        className,
      )}
    >
      {done ? <Check className="size-4" /> : <ShoppingCart className="size-4" />}
      {disabled ? "Out of stock" : done ? "Added" : "Add to cart"}
    </button>
  );
}

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className="group card relative flex flex-col overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-primary/50 hover:shadow-[0_18px_40px_-18px_rgba(22,119,255,.45)]"
    >
      <Link to={`/product/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-bg-2 pcb-grid" aria-label={product.name}>
        <ProductVisual
          product={product}
          className="size-full object-contain p-3 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]"
        />
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.discount_percent > 0 && <Badge tone="cyan">-{product.discount_percent}%</Badge>}
          {product.flags.new && <Badge tone="blue">New</Badge>}
        </div>
        {priority && <span className="sr-only">Featured</span>}
      </Link>
      <WishlistButton slug={product.slug} name={product.name} className="absolute right-3 top-3" />

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[0.7rem] text-muted">{product.sku}</span>
          <StockBadge product={product} />
        </div>
        <h3 className="line-clamp-2 min-h-[2.6em] font-sans text-[0.95rem] font-medium leading-snug">
          <Link to={`/product/${product.slug}`} className="hover:text-cyan">
            {product.name}
          </Link>
        </h3>
        <Rating value={product.rating_avg} count={product.rating_count} />
        <div className="mt-auto pt-2">
          <Price price={product.price} mrp={product.mrp} discount={product.discount_percent} />
        </div>
        <AddToCartButton product={product} full className="mt-2" />
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-2/3" />
        <div className="skeleton h-6 w-28" />
        <div className="skeleton h-10 w-full" />
      </div>
    </div>
  );
}

export function ProductGrid({ products, loading, count = 8 }: { products: Product[] | null; loading?: boolean; count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {loading || !products
        ? Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />)
        : products.map((p) => <ProductCard key={p.slug} product={p} />)}
    </div>
  );
}
