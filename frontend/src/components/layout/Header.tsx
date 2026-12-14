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
  { to: "/", label: "Home", end: true },
  { to: "/shop", label: "Shop" },
  { to: "/categories", label: "Categories", mega: true },
  { to: "/new-arrivals", label: "New Arrivals" },
  { to: "/best-sellers", label: "Best Sellers" },
  { to: "/offers", label: "Offers" },
  { to: "/about", label: "About Us" },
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
    <div className="relative z-50 border-b border-line bg-bg-2 text-[0.8rem]">
      <div className="container-x flex h-9 items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Link to={a.to} className="text-muted hover:text-cyan">
              <span className="mr-2 inline-block size-1.5 rounded-full bg-cyan align-middle" aria-hidden />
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
      className="absolute -right-1 -top-1 grid min-w-[1.15rem] place-items-center rounded-full bg-cyan px-1 text-[0.68rem] font-bold leading-[1.15rem] text-bg"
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

  const iconBtn = "relative grid size-10 place-items-center rounded-xl text-muted transition-colors hover:bg-white/5 hover:text-fg";

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2">
        Skip to content
      </a>
      <AnnouncementBar />
      <header className={cn("sticky top-0 z-40 transition-[background,box-shadow] duration-300", scrolled ? "glass border-x-0 border-t-0 shadow-lg shadow-black/30" : "bg-bg")}>
        <div className="container-x flex h-16 items-center gap-4 md:h-[72px]">
          <button className={cn(iconBtn, "lg:hidden")} onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <Link to="/" aria-label="SYN6 Electronics home" className="shrink-0">
            <Logo />
          </Link>

          <SearchBox className="mx-6 hidden max-w-xl flex-1 md:block" />

          <div className="ml-auto flex items-center gap-1">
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
            <Link to="/cart" className={iconBtn} aria-label={`Cart, ${count} items`}>
              <motion.span key={bump} animate={bump ? { rotate: [0, -14, 10, 0] } : undefined} transition={{ duration: 0.45 }}>
                <ShoppingCart className="size-5" />
              </motion.span>
              <CountBubble n={count} bump={bump} />
            </Link>
          </div>
        </div>

        <AnimatePresence>
          {searchOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="container-x pb-3 md:hidden">
              <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* desktop nav row */}
        <nav aria-label="Primary" className="relative hidden border-t border-line/60 lg:block" onMouseLeave={() => setMegaOpen(false)}>
          <ul className="container-x flex h-11 items-center gap-1">
            {NAV.map((n) => (
              <li key={n.to} onMouseEnter={() => setMegaOpen(!!n.mega)}>
                <NavLink
                  to={n.to}
                  end={n.end}
                  onFocus={() => setMegaOpen(!!n.mega)}
                  className={({ isActive }) =>
                    cn(
                      "relative flex items-center gap-1 rounded-lg px-3 py-2 text-sm transition-colors",
                      isActive ? "text-fg" : "text-muted hover:text-fg",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {n.label}
                      {n.mega && <ChevronDown className="size-3.5" aria-hidden />}
                      {isActive && <motion.span layoutId="nav-underline" className="absolute inset-x-3 -bottom-[5px] h-[2px] rounded bg-cyan" />}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
            <li className="ml-auto text-xs text-muted">Shipping across India</li>
          </ul>
          <AnimatePresence>
            {megaOpen && categories && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="glass absolute inset-x-0 top-full border-x-0 shadow-2xl shadow-black/50"
              >
                <div className="container-x grid grid-cols-5 gap-x-6 gap-y-6 py-7">
                  {categories.map((c) => (
                    <div key={c.slug}>
                      <Link to={`/category/${c.slug}`} className="group mb-2 flex items-center gap-2 text-sm font-semibold hover:text-cyan">
                        <CategoryIcon name={c.icon} className="size-4 text-cyan" />
                        {c.name}
                      </Link>
                      <ul className="space-y-1">
                        {c.subcategories.slice(0, 5).map((s) => (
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
        </nav>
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
                        <CategoryIcon name={c.icon} className="size-4 shrink-0 text-cyan" />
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
