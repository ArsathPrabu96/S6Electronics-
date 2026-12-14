import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";
import { useAsync } from "@/hooks/useAsync";
import { catalog } from "@/services/catalog";
import { ProductGrid } from "@/components/product/ProductCard";
import { Breadcrumbs, EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { Seo } from "@/components/seo/Seo";

export default function WishlistPage() {
  const wl = useWishlist();
  const { data, loading } = useAsync(() => catalog.productsBySlugs(wl.slugs), [wl.slugs.join(",")]);
  return (
    <div className="container-x py-8 md:py-10">
      <Seo title="Your wishlist" noindex />
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Wishlist" }]} />
      <h1 className="mt-5 text-3xl font-semibold">Your wishlist</h1>
      <p className="mt-2 text-muted">{wl.slugs.length ? `${wl.slugs.length} saved ${wl.slugs.length === 1 ? "part" : "parts"}` : "Parts you save appear here."}</p>
      <div className="mt-8">
        {wl.slugs.length === 0 ? (
          <EmptyState
            icon={<Heart className="size-6" />}
            title="Nothing saved yet"
            body="Tap the heart on any product to keep it here for your next build."
            action={
              <Button asChild>
                <Link to="/shop">Browse products</Link>
              </Button>
            }
          />
        ) : (
          <ProductGrid products={data} loading={loading} count={wl.slugs.length} />
        )}
      </div>
    </div>
  );
}
