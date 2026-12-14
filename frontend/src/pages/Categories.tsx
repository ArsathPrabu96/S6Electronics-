import { Link } from 'react-router-dom'
import { CategoryCard } from '../components/product/CategoryCard'
import { Reveal } from '../components/Reveal'
import { categories } from '../data/categories'
import { useSeo } from '../hooks/useSeo'

export default function Categories() {
  useSeo({ title: 'All categories', description: 'Microcontrollers, sensors, modules, components, wires, power, robotics, kits and tools.' })
  return (
    <section className="container-x py-12 pb-24">
      <p className="overline">Catalogue</p>
      <h1 className="mt-2 mb-10 font-display text-3xl font-bold tracking-tight sm:text-[36px]">All categories</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
        {categories.map((c, i) => (
          <Reveal key={c.slug} delay={(i % 5) * 0.05}>
            <CategoryCard category={c} />
          </Reveal>
        ))}
      </div>
      <div className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <div key={c.slug}>
            <Link to={`/category/${c.slug}`} className="font-display text-lg font-medium hover:text-cyan">{c.name}</Link>
            <ul className="mt-3 space-y-2">
              {c.subcategories.map((s) => (
                <li key={s.slug}>
                  <Link to={`/category/${c.slug}?sub=${s.slug}`} className="text-sm text-fg-2 hover:text-cyan">{s.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
