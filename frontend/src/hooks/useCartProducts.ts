import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/context/CartContext";
import { useAsync } from "./useAsync";
import { catalog } from "@/services/catalog";
import { api } from "@/services/api";
import type { CartTotals, Product } from "@/types";

export interface ServerQuote extends CartTotals {
  coupon_code: string | null;
  coupon_message: string | null;
  problems: string[];
}

const EMPTY: ServerQuote = {
  subtotal: 0, mrp_total: 0, discount: 0, coupon_discount: 0, shipping: 0, total: 0, gst_included: 0, item_count: 0,
  coupon_code: null, coupon_message: null, problems: [],
};

/**
 * Joins cart lines with live product data, and asks the server to price the cart.
 * Totals shown in the UI come from the same code that prices the real order.
 */
export function useCartProducts() {
  const cart = useCart();
  const key = cart.lines.map((l) => `${l.slug}:${l.qty}`).join(",");
  const products = useAsync(() => catalog.productsBySlugs(cart.lines.map((l) => l.slug)), [cart.lines.map((l) => l.slug).join(",")]);
  const config = useAsync(() => catalog.config(), []);
  const [quote, setQuote] = useState<ServerQuote>(EMPTY);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);

  useEffect(() => {
    if (!cart.lines.length) {
      setQuote(EMPTY);
      return;
    }
    let alive = true;
    setQuoting(true);
    const t = setTimeout(() => {
      api
        .post<ServerQuote>("/checkout/quote", { lines: cart.lines, coupon_code: cart.couponCode })
        .then((q) => {
          if (!alive) return;
          setQuote(q);
          setQuoteError(null);
        })
        .catch((e: Error) => alive && setQuoteError(e.message))
        .finally(() => alive && setQuoting(false));
    }, 150);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [key, cart.couponCode, cart.lines]);

  const lines = useMemo(() => {
    if (!products.data) return [] as { product: Product; qty: number }[];
    return cart.lines
      .map((l) => ({ product: products.data!.find((p) => p.slug === l.slug)!, qty: l.qty }))
      .filter((l) => l.product);
  }, [products.data, cart.lines]);

  return {
    cart,
    lines,
    totals: quote,
    quoteError,
    quoting,
    couponProblem: cart.couponCode && quote.coupon_code !== cart.couponCode ? quote.coupon_message : null,
    config: config.data,
    loading: products.loading,
  };
}
