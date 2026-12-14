import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CartLine } from "@/types";

const KEY = "syn6.cart.v1";
const COUPON_KEY = "syn6.cart.coupon";
export const MAX_QTY_PER_LINE = 50;

interface CartState {
  lines: CartLine[];
  count: number;
  couponCode: string | null;
  /** increments on every add; used to bounce the header cart icon */
  bump: number;
  add: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  setCouponCode: (code: string | null) => void;
  replaceAll: (lines: CartLine[]) => void;
}

const Ctx = createContext<CartState | null>(null);

function load(): CartLine[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((l) => typeof l.slug === "string" && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load);
  const [couponCode, setCoupon] = useState<string | null>(() => localStorage.getItem(COUPON_KEY));
  const [bump, setBump] = useState(0);

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(lines)), [lines]);
  useEffect(() => {
    if (couponCode) localStorage.setItem(COUPON_KEY, couponCode);
    else localStorage.removeItem(COUPON_KEY);
  }, [couponCode]);

  const add = useCallback((slug: string, qty = 1) => {
    setLines((ls) => {
      const found = ls.find((l) => l.slug === slug);
      if (found) return ls.map((l) => (l.slug === slug ? { ...l, qty: Math.min(MAX_QTY_PER_LINE, l.qty + qty) } : l));
      return [...ls, { slug, qty: Math.min(MAX_QTY_PER_LINE, qty) }];
    });
    setBump((b) => b + 1);
  }, []);

  const setQty = useCallback((slug: string, qty: number) => {
    setLines((ls) =>
      qty <= 0
        ? ls.filter((l) => l.slug !== slug)
        : ls.map((l) => (l.slug === slug ? { ...l, qty: Math.min(MAX_QTY_PER_LINE, qty) } : l)),
    );
  }, []);

  const value = useMemo<CartState>(
    () => ({
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      couponCode,
      bump,
      add,
      setQty,
      remove: (slug) => setLines((ls) => ls.filter((l) => l.slug !== slug)),
      clear: () => {
        setLines([]);
        setCoupon(null);
      },
      setCouponCode: setCoupon,
      replaceAll: setLines,
    }),
    [lines, couponCode, bump, add, setQty],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}
