import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Heart, Menu, ShoppingCart, User, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { categories } from '../../data/categories'
import { useShop } from '../../store/ShopContext'
import { Logo } from '../Logo'
import { SearchBox } from './SearchBox'

const links = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/new-arrivals', label: 'New Arrivals' },
  { to: '/best-sellers', label: 'Best Sellers' },
  { to: '/about', label: 'About Us' },
]

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-semibold transition-colors ${isActive ? 'text-fg' : 'text-fg-2 hover:text-fg'}`

function IconButton({ label, to, onClick, children, badge }: { label: string; to?: string; onClick?: () => void; children: React.ReactNode; badge?: number }) {
  const cls = 'relative grid size-10 place-items-center rounded-[10px] border border-line transition hover:border-blue/70 hover:bg-blue/10'
  const content = (
    <>
      {children}
      {badge ? (
        <motion.span
          key={badge}
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-cyan px-1 text-center text-[11px] font-bold leading-[18px] text-base"
        >
          {badge}
        </motion.span>
      ) : null}
    </>
  )
  return to ? (
    <Link to={to} aria-label={label} className={cls}>{content}</Link>
  ) : (
    <button type="button" aria-label={label} onClick={onClick} className={cls}>{content}</button>
  )
}

export function Navbar() {
  const { cartCount, wishlist, setCartOpen } = useShop()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => setMenuOpen(false), [location.pathname])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
  }, [menuOpen])

  return (
    <header className={`sticky top-0 z-40 border-b transition-colors duration-300 ${scrolled ? 'border-line bg-base/85 backdrop-blur-xl' : 'border-transparent bg-base/60 backdrop-blur-md'}`}>
      <nav className="container-x flex items-center justify-between gap-4 py-3 lg:py-4" aria-label="Main">
        <div className="flex items-center gap-3">
          <button type="button" className="lg:hidden" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Menu className="size-6" />
          </button>
          <Logo />
        </div>

        <ul className="hidden items-center gap-7 lg:flex">
          <li><NavLink to="/" end className={linkCls}>Home</NavLink></li>
          <li><NavLink to="/shop" className={linkCls}>Shop</NavLink></li>
          <li className="group relative">
            <NavLink to="/categories" className={(s) => `${linkCls(s)} inline-flex items-center gap-1`}>
              Categories <ChevronDown className="size-3.5 transition-transform group-hover:rotate-180" aria-hidden />
            </NavLink>
            <div className="invisible absolute left-1/2 top-full z-50 w-[560px] -translate-x-1/2 pt-4 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-elevated p-3 shadow-card">
                {categories.map((c) => (
                  <Link key={c.slug} to={`/category/${c.slug}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-card">
                    <img src={c.image} alt="" className="size-10 rounded-lg bg-card object-cover" />
                    <span>
                      <span className="block text-sm font-semibold">{c.name}</span>
                      <span className="block text-xs text-fg-3">{c.description}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </li>
          {links.slice(2).map((l) => (
            <li key={l.to}><NavLink to={l.to} className={linkCls}>{l.label}</NavLink></li>
          ))}
        </ul>

        <div className="flex items-center gap-2 sm:gap-3">
          <SearchBox className="hidden w-[300px] xl:block" />
          <span className="hidden sm:block">
            <IconButton label="Account" to="/account"><User className="size-[18px]" /></IconButton>
          </span>
          <IconButton label="Wishlist" to="/wishlist" badge={wishlist.length}><Heart className="size-[18px]" /></IconButton>
          <IconButton label="Open cart" onClick={() => setCartOpen(true)} badge={cartCount}><ShoppingCart className="size-[18px]" /></IconButton>
        </div>
      </nav>
      <div className="container-x pb-3 xl:hidden">
        <SearchBox />
      </div>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-black/60 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-sm flex-col overflow-y-auto border-r border-line bg-elevated p-5 lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              aria-label="Mobile menu"
            >
              <div className="mb-6 flex items-center justify-between">
                <Logo />
                <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
                  <X className="size-6" />
                </button>
              </div>
              <ul className="space-y-1">
                {links.map((l) => (
                  <li key={l.to}>
                    <NavLink to={l.to} end className={({ isActive }) => `block rounded-xl px-3 py-3 text-base font-semibold ${isActive ? 'bg-blue/15 text-cyan' : 'text-fg'}`}>
                      {l.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <p className="overline mb-2 mt-6 px-3">Categories</p>
              <ul className="space-y-1">
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link to={`/category/${c.slug}`} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-fg-2 hover:bg-card hover:text-fg">
                      <img src={c.image} alt="" className="size-8 rounded-md object-cover" />
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}
