import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

const KEY = "syn6.wishlist.v1";

interface WishlistState {
  slugs: string[];
  has: (slug: string) => boolean;
  toggle: (slug: string) => boolean; // returns true when added
  remove: (slug: string) => void;
  replaceAll: (slugs: string[]) => void;
}

const Ctx = createContext<WishlistState | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      return Array.isArray(v) ? v.filter((s) => typeof s === "string") : [];
    } catch {
      return [];
    }
  });

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(slugs)), [slugs]);

  const value = useMemo<WishlistState>(
    () => ({
      slugs,
      has: (s) => slugs.includes(s),
      toggle: (s) => {
        const adding = !slugs.includes(s);
        setSlugs((cur) => (adding ? [...cur, s] : cur.filter((x) => x !== s)));
        return adding;
      },
      remove: (s) => setSlugs((cur) => cur.filter((x) => x !== s)),
      replaceAll: setSlugs,
    }),
    [slugs],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWishlist() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useWishlist must be used inside WishlistProvider");
  return c;
}
