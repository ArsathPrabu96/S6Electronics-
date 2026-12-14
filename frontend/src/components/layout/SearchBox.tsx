import { Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { products } from '../../data/products'
import { formatINR } from '../../lib/format'
import { searchProducts } from '../../lib/search'

export function SearchBox({ className = '', autoFocus = false, onDone }: { className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const suggestions = useMemo(() => (q.trim().length > 1 ? searchProducts(products, q).slice(0, 5) : []), [q])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!q.trim()) return
    navigate(`/search?q=${encodeURIComponent(q.trim())}`)
    setOpen(false)
    onDone?.()
  }

  return (
    <form role="search" onSubmit={submit} className={`relative ${className}`}>
      <label className="flex items-center gap-2.5 rounded-[10px] border border-line bg-card px-3.5 py-2.5 transition focus-within:border-blue">
        <Search className="size-4 shrink-0 text-fg-3" aria-hidden />
        <span className="sr-only">Search products</span>
        <input
          ref={inputRef}
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Search ESP32, sensors, SKU…"
          className="w-full min-w-0 bg-transparent text-sm text-fg placeholder:text-fg-3 focus:outline-none"
        />
        <kbd className="hidden rounded-[5px] border border-line-strong px-1.5 py-0.5 font-display text-[11px] text-fg-3 lg:block">⌘K</kbd>
      </label>
      {open && suggestions.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-line bg-elevated shadow-card">
          {suggestions.map((p) => (
            <li key={p.id}>
              <Link
                to={`/product/${p.slug}`}
                onClick={onDone}
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-card"
              >
                <img src={p.image} alt="" className="size-10 rounded-md bg-card object-contain" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{p.name}</span>
                  <span className="font-display text-[11px] text-fg-3">{p.sku}</span>
                </span>
                <span className="font-display text-sm font-bold">{formatINR(p.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
