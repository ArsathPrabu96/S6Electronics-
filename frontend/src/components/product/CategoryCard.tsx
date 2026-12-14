import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { isPhoto } from '../../lib/format'
import type { Category } from '../../types'

export function CategoryCard({ category }: { category: Category }) {
  return (
    <Link
      to={`/category/${category.slug}`}
      className="group flex h-full flex-col gap-3 rounded-2xl border border-line bg-card p-3 transition-all duration-300 hover:-translate-y-1 hover:border-blue/70 hover:bg-card-hover hover:shadow-glow sm:p-5"
    >
      <div className="relative grid aspect-[200/132] place-items-center overflow-hidden rounded-xl bg-gradient-to-b from-blue-soft to-card">
        <img
          src={category.image}
          alt=""
          loading="lazy"
          width={132}
          height={132}
          className={`transition-transform duration-500 group-hover:scale-110 ${isPhoto(category.image) ? 'absolute inset-0 size-full object-cover' : 'h-full w-auto'}`}
        />
      </div>
      <h3 className="font-display text-sm font-medium tracking-tight sm:text-lg">{category.name}</h3>
      <p className="hidden text-[13px] leading-5 text-fg-2 sm:block">{category.description}</p>
      <span className="mt-auto hidden items-center gap-1.5 text-sm font-semibold text-cyan sm:inline-flex">
        Explore <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
      </span>
    </Link>
  )
}
