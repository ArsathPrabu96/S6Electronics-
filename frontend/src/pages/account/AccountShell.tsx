import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, LogOut, MapPin, Package, Shield, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Breadcrumbs } from "@/components/ui/misc";
import { Seo } from "@/components/seo/Seo";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/account", label: "Profile", icon: User, key: "profile" },
  { to: "/account?tab=addresses", label: "Addresses", icon: MapPin, key: "addresses" },
  { to: "/account/orders", label: "My orders", icon: Package, key: "orders" },
  { to: "/wishlist", label: "Wishlist", icon: Heart, key: "wishlist" },
  { to: "/account?tab=security", label: "Password & security", icon: Shield, key: "security" },
];

export function AccountShell({ title, children, active }: { title: string; children: ReactNode; active: string }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="container-x py-8 md:py-10">
      <Seo title={title} noindex />
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "My account", to: "/account" }, { label: title }]} />
      <div className="mt-6 grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="min-w-0">
          <div className="card p-4">
            <p className="font-display text-lg font-semibold">{user?.name}</p>
            <p className="truncate text-sm text-muted">{user?.email}</p>
          </div>
          <nav className="mt-4 flex gap-1 overflow-x-auto pb-1 lg:flex-col" aria-label="Account">
            {NAV.map((n) => (
              <Link
                key={n.key}
                to={n.to}
                aria-current={active === n.key ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm",
                  active === n.key ? "bg-primary/15 text-fg" : "text-muted hover:bg-white/5 hover:text-fg",
                )}
              >
                <n.icon className="size-4" aria-hidden />
                {n.label}
              </Link>
            ))}
            <button
              onClick={async () => {
                await logout();
                navigate("/");
              }}
              className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-muted hover:bg-white/5 hover:text-danger"
            >
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </nav>
        </aside>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold md:text-3xl">{title}</h1>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
