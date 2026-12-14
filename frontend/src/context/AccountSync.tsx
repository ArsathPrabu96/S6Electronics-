import { useEffect, useRef } from "react";
import { useAuth } from "./AuthContext";
import { useCart } from "./CartContext";
import { useWishlist } from "./WishlistContext";
import { api } from "@/services/api";
import type { CartLine } from "@/types";

/**
 * Keeps the signed-in user's cart and wishlist saved on the server.
 * On sign-in, the guest cart is merged with the saved one (higher quantity wins).
 */
export function AccountSync() {
  const { user } = useAuth();
  const cart = useCart();
  const wl = useWishlist();
  const merged = useRef<number | null>(null);

  useEffect(() => {
    if (!user) {
      merged.current = null;
      return;
    }
    if (merged.current === user.id) return;
    merged.current = user.id;
    (async () => {
      try {
        const [sc, sw] = await Promise.all([api.get<{ lines: CartLine[] }>("/account/cart"), api.get<{ slugs: string[] }>("/account/wishlist")]);
        const map = new Map<string, number>();
        for (const l of [...sc.lines, ...cart.lines]) map.set(l.slug, Math.max(map.get(l.slug) ?? 0, l.qty));
        cart.replaceAll([...map].map(([slug, qty]) => ({ slug, qty })));
        wl.replaceAll([...new Set([...sw.slugs, ...wl.slugs])]);
      } catch {
        /* offline: keep local copies */
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // push changes (debounced) after the initial merge
  useEffect(() => {
    if (!user || merged.current !== user.id) return;
    const t = setTimeout(() => void api.put("/account/cart", { lines: cart.lines }).catch(() => undefined), 600);
    return () => clearTimeout(t);
  }, [cart.lines, user]);

  useEffect(() => {
    if (!user || merged.current !== user.id) return;
    const t = setTimeout(() => void api.put("/account/wishlist", { slugs: wl.slugs }).catch(() => undefined), 600);
    return () => clearTimeout(t);
  }, [wl.slugs, user]);

  return null;
}
