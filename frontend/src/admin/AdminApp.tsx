import { lazy, Suspense, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import {
  BarChart3,
  Boxes,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  Mail,
  Megaphone,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Seo } from "@/components/seo/Seo";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/misc";

const Overview = lazy(() => import("./Overview"));
const Products = lazy(() => import("./Products"));
const Categories = lazy(() => import("./Categories"));
const Orders = lazy(() => import("./Orders"));
const OrderDetail = lazy(() => import("./OrderDetail"));
const Customers = lazy(() => import("./Customers"));
const Inventory = lazy(() => import("./Inventory"));
const Marketing = lazy(() => import("./Marketing"));
const Inbox = lazy(() => import("./Inbox"));
const Analytics = lazy(() => import("./Analytics"));
const SettingsPage = lazy(() => import("./Settings"));

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/marketing", label: "Marketing", icon: Megaphone },
  { to: "/admin/inbox", label: "Reviews & messages", icon: Mail },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminApp() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-0.5" aria-label="Admin">
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm", isActive ? "bg-primary/15 text-fg" : "text-muted hover:bg-white/5 hover:text-fg")
          }
        >
          <n.icon className="size-4" aria-hidden />
          {n.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-dvh bg-bg lg:grid lg:grid-cols-[232px_1fr]">
      <Seo title="Admin" noindex />
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-bg-2 p-4 lg:flex">
        <Link to="/admin" className="mb-6 px-2">
          <Logo />
        </Link>
        {nav}
        <div className="mt-auto space-y-2 px-2 text-xs text-muted">
          <Link to="/" className="flex items-center gap-1.5 hover:text-fg">
            <ExternalLink className="size-3.5" aria-hidden /> View store
          </Link>
          <p className="truncate">Signed in as {user?.email}</p>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg-2/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link to="/admin">
          <Logo />
        </Link>
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-white/5" aria-label="Open admin menu">
          <Menu className="size-5" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/70 lg:hidden" onClick={() => setOpen(false)}>
          <div className="h-full w-64 bg-bg-2 p-4" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setOpen(false)} className="mb-4 ml-auto block rounded-lg p-2 hover:bg-white/5" aria-label="Close admin menu">
              <X className="size-5" />
            </button>
            {nav}
            <Link to="/" className="mt-6 flex items-center gap-1.5 px-3 text-sm text-muted hover:text-fg">
              <ExternalLink className="size-3.5" aria-hidden /> View store
            </Link>
          </div>
        </div>
      )}

      <main className="min-w-0 px-4 py-6 md:px-8 md:py-8">
        <Suspense fallback={<Skeleton className="h-64" />}>
          <Routes>
            <Route index element={<Overview />} />
            <Route path="products" element={<Products />} />
            <Route path="categories" element={<Categories />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:orderNumber" element={<OrderDetail />} />
            <Route path="customers" element={<Customers />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="marketing" element={<Marketing />} />
            <Route path="inbox" element={<Inbox />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
