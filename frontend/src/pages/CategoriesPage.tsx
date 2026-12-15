import { Link } from "react-router-dom";
import { catalog } from "@/services/catalog";
import { useAsync } from "@/hooks/useAsync";
import { CategoryCard } from "@/components/home/Sections";
import { Breadcrumbs } from "@/components/ui/misc";
import { Seo } from "@/components/seo/Seo";

export default function CategoriesPage() {
  const { data } = useAsync(() => catalog.categories(), []);
  return (
    <div className="container-x py-8 md:py-10">
      <Seo title="All categories: microcontrollers, sensors, modules and more" description="Browse every SYN6 Electronics category: microcontrollers, sensors, modules, components, wires, power, development boards, robotics, DIY kits and tools." />
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Categories" }]} />
      <h1 className="mt-5 text-3xl font-semibold md:text-4xl">All categories</h1>
      <p className="mt-2 max-w-2xl text-muted">Ten departments covering everything from a single resistor to a complete robotics kit.</p>

      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {data ? data.map((c) => <CategoryCard key={c.slug} c={c} size="md" />) : Array.from({ length: 10 }).map((_, i) => <div key={i} className="skeleton aspect-[4/5] rounded-[var(--radius-panel)]" />)}
      </div>

      <section className="mt-16">
        <h2 className="text-2xl font-semibold">Browse by type</h2>
        <div className="mt-6 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {data?.map((c) => (
            <div key={c.slug}>
              <h3 className="font-display text-base font-semibold">
                <Link to={`/category/${c.slug}`} className="hover:text-accent">
                  {c.name}
                </Link>
                <span className="ml-2 text-sm font-normal text-muted">{c.product_count} products</span>
              </h3>
              <ul className="mt-2 space-y-1.5">
                {c.subcategories.map((s) => (
                  <li key={s.slug}>
                    <Link to={`/category/${c.slug}?sub=${s.slug}`} className="text-sm text-muted hover:text-fg">
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
