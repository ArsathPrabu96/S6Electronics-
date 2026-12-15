import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingCart, Tag, Trash2, Heart } from "lucide-react";
import { useCartProducts } from "@/hooks/useCartProducts";
import { useWishlist } from "@/context/WishlistContext";
import { useToast } from "@/context/ToastContext";
import { MAX_QTY_PER_LINE } from "@/context/CartContext";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { ProductVisual } from "@/components/product/ProductArt";
import { StockBadge } from "@/components/product/ProductCard";
import { Breadcrumbs, EmptyState, SampleNote, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { Seo } from "@/components/seo/Seo";
import { inr } from "@/lib/utils";

export default function CartPage() {
  const { cart, lines, totals, couponProblem, config, loading, quoteError } = useCartProducts();
  const wl = useWishlist();
  const toast = useToast();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState<string | null>(null);

  const applyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return setCodeErr("Enter a coupon code.");
    setCodeErr(null);
    cart.setCouponCode(c);
    setCode("");
  };
  // server confirms or rejects the code with the next quote
  const applied = cart.couponCode && totals.coupon_code === cart.couponCode;

  const hasOos = lines.some((l) => l.product.stock_status === "out_of_stock");

  return (
    <div className="container-x py-8 md:py-10">
      <Seo title="Your cart" noindex />
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Cart" }]} />
      <h1 className="mt-5 text-3xl font-semibold">Your cart</h1>

      {loading && cart.lines.length > 0 ? (
        <div className="mt-8 space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : lines.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<ShoppingCart className="size-6" />}
            title="Your cart is empty"
            body="Add boards, sensors or modules and they'll wait here while you keep browsing."
            action={
              <Button asChild>
                <Link to="/shop">Start shopping</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <div>
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {lines.map(({ product: p, qty }) => (
                  <motion.li
                    key={p.slug}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, x: -30, height: 0, marginTop: 0 }}
                    transition={{ duration: 0.25 }}
                    className="card flex gap-4 p-3 sm:p-4"
                  >
                    <Link to={`/product/${p.slug}`} className="shrink-0">
                      <ProductVisual product={p} className="size-20 rounded-lg bg-bg-2 object-contain sm:size-24" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <Link to={`/product/${p.slug}`} className="line-clamp-2 font-medium hover:text-accent">
                          {p.name}
                        </Link>
                        <p className="mt-0.5 font-mono text-xs text-muted">{p.sku}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <StockBadge product={p} />
                          <span className="text-sm text-muted">{inr(p.price)} each</span>
                        </div>
                        <div className="mt-2 flex gap-4 text-sm">
                          <button
                            onClick={() => {
                              if (!wl.has(p.slug)) wl.toggle(p.slug);
                              cart.remove(p.slug);
                              toast("Moved to your wishlist", "info");
                            }}
                            className="flex items-center gap-1 text-muted hover:text-fg"
                          >
                            <Heart className="size-3.5" /> Save for later
                          </button>
                          <button onClick={() => cart.remove(p.slug)} className="flex items-center gap-1 text-muted hover:text-danger">
                            <Trash2 className="size-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                        <div className="flex h-9 items-center rounded-lg border border-line" role="group" aria-label={`Quantity for ${p.name}`}>
                          <button className="grid size-9 place-items-center text-muted hover:text-fg" onClick={() => cart.setQty(p.slug, qty - 1)} aria-label="Decrease quantity">
                            <Minus className="size-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm" aria-live="polite">
                            {qty}
                          </span>
                          <button
                            className="grid size-9 place-items-center text-muted hover:text-fg disabled:opacity-40"
                            onClick={() => cart.setQty(p.slug, qty + 1)}
                            disabled={qty >= Math.min(MAX_QTY_PER_LINE, p.stock_qty)}
                            aria-label="Increase quantity"
                          >
                            <Plus className="size-3.5" />
                          </button>
                        </div>
                        <span className="font-display text-lg font-semibold">{inr(p.price * qty)}</span>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <div className="mt-4 flex justify-between">
              <Button asChild variant="ghost" size="sm">
                <Link to="/shop">Continue shopping</Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => cart.clear()}>
                Clear cart
              </Button>
            </div>
            <SampleNote className="mt-4" />
          </div>

          <div className="space-y-4 lg:sticky lg:top-36 lg:self-start">
            <div className="card p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold">
                <Tag className="size-4 text-accent" /> Coupon
              </h2>
              {cart.couponCode ? (
                <div className={`mt-3 flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${applied ? "border-success/30 bg-success/10" : "border-warn/30 bg-warn/10"}`}>
                  <span>
                    <span className="font-mono font-medium">{cart.couponCode}</span>
                    <span className="block text-xs text-muted">{applied ? `You save ${inr(totals.coupon_discount)}` : couponProblem ?? "Checking code"}</span>
                  </span>
                  <button onClick={() => cart.setCouponCode(null)} className="text-muted hover:text-danger">
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={applyCoupon} className="mt-3 flex gap-2">
                  <label htmlFor="coupon" className="sr-only">
                    Coupon code
                  </label>
                  <input id="coupon" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter code" className="field h-10 py-0 uppercase" aria-invalid={!!codeErr} />
                  <Button variant="subtle" className="h-10">
                    Apply
                  </Button>
                </form>
              )}
              {codeErr && <p className="mt-2 text-sm text-danger">{codeErr}</p>}
              {!cart.couponCode && (
                <p className="mt-2 text-xs text-muted">
                  Try <button className="font-mono text-accent" onClick={() => setCode("SYN6WELCOME")}>SYN6WELCOME</button> on orders above ₹499.
                </p>
              )}
            </div>
            <OrderSummary totals={totals} couponCode={totals.coupon_code} freeAbove={config?.shipping.free_above}>
              {hasOos && <p className="mt-4 text-sm text-danger">Remove out-of-stock items to continue.</p>}
              {quoteError && <p className="mt-4 text-sm text-danger">{quoteError}</p>}
              <Button size="lg" className="mt-5 w-full" disabled={hasOos} onClick={() => navigate("/checkout")}>
                Proceed to checkout
              </Button>
            </OrderSummary>
          </div>
        </div>
      )}
    </div>
  );
}
