import { HeroTile } from "@/components/home/Hero";
import { BentoHeading, CategoryBento, OfferBento, ProductBento, ProductRow, ServiceTile, SpotlightTile, WhyBento } from "@/components/home/Sections";
import { NewsletterSection } from "@/components/home/Newsletter";
import { Seo } from "@/components/seo/Seo";
import { useAsync } from "@/hooks/useAsync";
import { catalog } from "@/services/catalog";
import { STORE } from "@/config/store";

export default function HomePage() {
  const cats = useAsync(() => catalog.categories(), []);
  const config = useAsync(() => catalog.config(), []);
  const featured = useAsync(() => catalog.products({ flag: "featured", page_size: 5 }), []);
  const best = useAsync(() => catalog.products({ sort: "best_selling", page_size: 4 }), []);
  const fresh = useAsync(() => catalog.products({ flag: "new", sort: "newest", page_size: 5 }), []);

  const freshItems = fresh.data?.items ?? null;

  return (
    <>
      <Seo
        title="SYN6 Electronics | ESP32, Arduino, IoT Sensors & Robotics Parts in India"
        description="Buy ESP32 development boards, Arduino components, IoT sensors, RFID modules, robotics kits and electronic components online in India. Prices in ₹ with GST, secure UPI and card payments."
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: STORE.name,
          slogan: STORE.tagline,
          url: typeof window !== "undefined" ? window.location.origin : "",
          logo: (typeof window !== "undefined" ? window.location.origin : "") + "/favicon.svg",
        }}
      />
      <div className="container-x space-y-14 pb-6 pt-3 md:space-y-20 md:pt-4">
        <div className="bento">
          <HeroTile className="col-span-12 min-h-[440px] lg:col-span-8 lg:row-span-2 lg:min-h-[600px]" />
          <SpotlightTile product={freshItems?.[0] ?? null} label="New arrival" className="col-span-12 sm:col-span-6 lg:col-span-4" />
          <ServiceTile className="col-span-12 sm:col-span-6 lg:col-span-4" freeAbove={config.data?.shipping.free_above} />
        </div>

        <CategoryBento categories={cats.data} />

        <section aria-label="Featured products">
          <BentoHeading title="Featured products" sub="Boards, sensors and modules we'd reach for first." to="/shop" />
          <ProductBento products={featured.data?.items ?? null} label="Featured" />
        </section>

        <section aria-label="Staff picks">
          <BentoHeading title="Staff picks" sub="Parts our team reaches for first on the bench." to="/staff-picks" />
          <OfferBento products={best.data?.items ?? null} note="Picked by our team. Parts that sell more move up as orders come in." />
        </section>

        <section aria-label="New arrivals">
          <BentoHeading title="New arrivals" sub="Recently added to the catalogue." to="/new-arrivals" />
          <ProductRow products={freshItems ? freshItems.slice(1) : null} />
        </section>

        <WhyBento />
        <NewsletterSection />
      </div>
    </>
  );
}
