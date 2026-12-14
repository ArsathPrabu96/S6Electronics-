import { Hero } from "@/components/home/Hero";
import { OfferBanner, ProductRail, ShopByCategory, WhyChoose } from "@/components/home/Sections";
import { NewsletterSection } from "@/components/home/Newsletter";
import { Seo } from "@/components/seo/Seo";
import { useAsync } from "@/hooks/useAsync";
import { catalog } from "@/services/catalog";
import { STORE } from "@/config/store";

export default function HomePage() {
  const cats = useAsync(() => catalog.categories(), []);
  const featured = useAsync(() => catalog.products({ flag: "featured", page_size: 8 }), []);
  const best = useAsync(() => catalog.products({ sort: "best_selling", page_size: 4 }), []);
  const fresh = useAsync(() => catalog.products({ flag: "new", sort: "newest", page_size: 4 }), []);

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
      <Hero />
      <ShopByCategory categories={cats.data} />
      <ProductRail
        title="Featured products"
        sub="Boards, sensors and modules we'd reach for first."
        to="/shop"
        products={featured.data?.items ?? null}
      />
      <ProductRail
        title="Best sellers"
        sub="The parts makers order again and again."
        to="/best-sellers"
        products={best.data?.items ?? null}
        note="Ranked by our team until live sales data is available."
      />
      <OfferBanner />
      <ProductRail title="New arrivals" sub="Recently added to the catalogue." to="/new-arrivals" products={fresh.data?.items ?? null} />
      <WhyChoose />
      <NewsletterSection />
    </>
  );
}
