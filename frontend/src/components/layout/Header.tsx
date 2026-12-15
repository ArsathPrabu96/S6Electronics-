import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Heart, Menu, Search, ShoppingCart, User, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { SearchBox } from "./SearchBox";
import { CategoryIcon } from "./CategoryIcon";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { catalog } from "@/services/catalog";
import { cn } from "@/lib/utils";

const ANNOUNCEMENTS = [
  { text: "Free shipping on orders above ₹999", to: "/shipping-policy" },
  { text: "New: ESP32-S3 and Raspberry Pi Pico boards are in", to: "/new-arrivals" },
  { text: "Use code SYN6WELCOME for 10% off your first order", to: "/offers" },
  { text: "Starter kits for students and makers", to: "/category/diy-kits" },
];

const NAV = [
  { to: "/", label: "Home", end: true, mobileOnly: true },
  { to: "/shop", label: "Shop" },
  { to: "/categories", label: "Categories", mega: true },
  { to: "/new-arrivals", label: "New Arrivals" },
  { to: "/best-sellers", label: "Best Sellers" },
  { to: "/offers", label: "Offers" },
  { to: "/about", label: "About" },
];

function AnnouncementBar() {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((x) => (x + 1) % ANNOUNCEMENTS.length), 4500);
    return () => clearInterval(t);
  }, [reduce]);
  const a = ANNOUNCEMENTS[i];
  return (
    <div className="relative z-50 text-[0.8rem]">
      <div className="container-x flex h-9 items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Link to={a.to} className="text-muted hover:text-accent">
              <span className="mr-2 inline-block size-1.5 rounded-full bg-accent align-middle" aria-hidden />
              {a.text}
            </Link>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function CountBubble({ n, bump }: { n: number; bump?: number }) {
  if (!n) return null;
  return (
    <motion.span
      key={bump}
      initial={{ scale: 0.4 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 15 }}
      className="absolute -right-1 -top-1 grid min-w-[1.15rem] place-items-center rounded-full bg-accent px-1 text-[0.68rem] font-bold leading-[1.15rem] text-bg"
    >
      {n > 99 ? "99+" : n}
    </motion.span>
  );
}

export function Header() {
  const { count, bump } = useCart();
  const wl = useWishlist();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const { data: categories } = useAsync(() => catalog.categories(), []);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMegaOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
  }, [mobileOpen]);

  const iconBtn = "relative grid size-10 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-white/5 hover:text-fg";

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-primary focus:text-bg focus:px-4 focus:py-2">
        Skip to content
      </a>
      <AnnouncementBar />
      <header className="sticky top-0 z-40 pt-2 md:pt-3">
        <div className="container-x" onMouseLeave={() => setMegaOpen(false)}>
          <div
            className={cn(
              "relative flex h-14 items-center gap-2 rounded-2xl border px-2 transition-[background,border-color,box-shadow] duration-300 md:h-16 md:gap-3 md:px-3",
              scrolled || megaOpen ? "glass shadow-[0_12px_40px_-12px_rgba(0,0,0,.7)]" : "border-line/60 bg-card/60",
            )}
          >
            <button className={cn(iconBtn, "lg:hidden")} onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu className="size-5" />
            </button>
            <Link to="/" aria-label="SYN6 Electronics home" className="shrink-0 px-1">
              <Logo />
            </Link>

            <nav aria-label="Primary" className="ml-2 hidden lg:block">
              <ul className="flex items-center gap-0.5">
                {NAV.filter((n) => !n.mobileOnly).map((n) => (
                  <li key={n.to} onMouseEnter={() => setMegaOpen(!!n.mega)}>
                    <NavLink
                      to={n.to}
                      end={n.end}
                      onFocus={() => setMegaOpen(!!n.mega)}
                      aria-expanded={n.mega ? megaOpen : undefined}
                      className={({ isActive }) =>
                        cn(
                          "relative flex items-center gap-1 rounded-xl px-3 py-2 text-sm transition-colors",
                          isActive ? "text-fg" : "text-muted hover:text-fg",
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-xl bg-white/[0.06]" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                          {n.label}
                          {n.mega && <ChevronDown className={cn("size-3.5 transition-transform", megaOpen && "rotate-180")} aria-hidden />}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            <SearchBox className="ml-auto hidden w-full max-w-[17rem] md:block lg:max-w-[14rem] xl:max-w-[19rem]" />

            <div className="ml-auto flex items-center gap-0.5 md:ml-0">
              <button className={cn(iconBtn, "md:hidden")} onClick={() => setSearchOpen((s) => !s)} aria-label="Search" aria-expanded={searchOpen}>
                <Search className="size-5" />
              </button>
              <Link to={user ? (user.role === "admin" ? "/admin" : "/account") : "/login"} className={cn(iconBtn, "hidden sm:grid")} aria-label={user ? "My account" : "Sign in"}>
                <User className="size-5" />
              </Link>
              <Link to="/wishlist" className={iconBtn} aria-label={`Wishlist, ${wl.slugs.length} items`}>
                <Heart className="size-5" />
                <CountBubble n={wl.slugs.length} />
              </Link>
              <Link to="/cart" className={cn(iconBtn, "bg-primary text-bg hover:bg-primary-600 hover:text-bg")} aria-label={`Cart, ${count} items`}>
                <motion.span key={bump} animate={bump ? { rotate: [0, -14, 10, 0] } : undefined} transition={{ duration: 0.45 }}>
                  <ShoppingCart className="size-5" />
                </motion.span>
                <CountBubble n={count} bump={bump} />
              </Link>
            </div>
          </div>

          <AnimatePresence>
            {searchOpen && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="pt-2 md:hidden">
                <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* mega menu: a bento of categories */}
          <AnimatePresence>
            {megaOpen && categories && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="absolute inset-x-4 top-full hidden pt-2 md:inset-x-6 lg:block"
              >
                <div className="glass grid grid-cols-5 gap-2 rounded-2xl p-2 shadow-2xl shadow-black/60">
                  {categories.map((c) => (
                    <div key={c.slug} className="rounded-xl p-3 transition-colors hover:bg-white/[0.04]">
                      <Link to={`/category/${c.slug}`} className="mb-2 flex items-center gap-2 text-sm font-semibold hover:text-accent">
                        <span className="grid size-7 place-items-center rounded-lg bg-primary/15 text-accent">
                          <CategoryIcon name={c.icon} className="size-3.5" />
                        </span>
                        {c.name}
                      </Link>
                      <ul className="space-y-1 pl-9">
                        {c.subcategories.slice(0, 4).map((s) => (
                          <li key={s.slug}>
                            <Link to={`/category/${c.slug}?sub=${s.slug}`} className="text-[0.8rem] text-muted hover:text-fg">
                              {s.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div className="fixed inset-0 z-[60] bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="fixed inset-y-0 left-0 z-[61] flex w-[86%] max-w-sm flex-col border-r border-line bg-bg-2"
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-4">
                <Logo />
                <button className={iconBtn} onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <X className="size-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <ul className="space-y-1">
                  {NAV.map((n) => (
                    <li key={n.to}>
                      <NavLink
                        to={n.to}
                        end={n.end}
                        className={({ isActive }) => cn("block rounded-lg px-3 py-3 text-base", isActive ? "bg-primary/15 text-fg" : "text-muted")}
                      >
                        {n.label}
                      </NavLink>
                    </li>
                  ))}
                  <li>
                    <NavLink to={user ? "/account" : "/login"} className="block rounded-lg px-3 py-3 text-base text-muted">
                      {user ? "My account" : "Sign in or create account"}
                    </NavLink>
                  </li>
                </ul>
                <p className="mb-2 mt-6 px-3 text-xs text-muted">Categories</p>
                <ul className="grid grid-cols-2 gap-2">
                  {categories?.map((c) => (
                    <li key={c.slug}>
                      <Link to={`/category/${c.slug}`} className="flex h-full items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm">
                        <CategoryIcon name={c.icon} className="size-4 shrink-0 text-accent" />
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
