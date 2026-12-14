import { Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '../Logo'

const columns = [
  { title: 'Shop', links: [['All products', '/shop'], ['New arrivals', '/new-arrivals'], ['Best sellers', '/best-sellers'], ['Special offers', '/offers'], ['DIY kits', '/category/diy-kits']] },
  { title: 'Categories', links: [['Microcontrollers', '/category/microcontrollers'], ['Sensors', '/category/sensors'], ['Modules', '/category/electronic-modules'], ['Power supply', '/category/power-supply'], ['Robotics', '/category/robotics-automation']] },
  { title: 'Support', links: [['My account', '/account'], ['Order tracking', '/track-order'], ['Shipping policy', '/shipping-policy'], ['Returns & refunds', '/returns'], ['FAQ', '/faq'], ['Contact us', '/contact']] },
  { title: 'Company', links: [['About us', '/about'], ['Privacy policy', '/privacy'], ['Terms & conditions', '/terms'], ['Photo credits', '/credits']] },
] as const

const socials = ['Instagram', 'YouTube', 'LinkedIn', 'GitHub']

export function Footer() {
  return (
    <footer className="border-t border-line bg-elevated pb-24 lg:pb-0">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="max-w-sm space-y-5">
          <Logo />
          <p className="text-sm leading-6 text-fg-2">
            Powering Ideas. Building Innovation. Microcontrollers, sensors, modules and tools for India’s makers, students and hardware teams.
          </p>
          <ul className="flex flex-wrap gap-2">
            {socials.map((s) => (
              <li key={s}>
                {/* Replace # with real profile URLs before launch */}
                <a href="#" className="rounded-lg border border-line px-3 py-1.5 text-xs text-fg-2 transition hover:border-blue/70 hover:text-fg">{s}</a>
              </li>
            ))}
          </ul>
          <ul className="space-y-2 text-sm text-fg-2">
            <li className="flex items-center gap-2"><Mail className="size-4 text-cyan" aria-hidden /> support@your-domain.in (placeholder)</li>
            <li className="flex items-center gap-2"><Phone className="size-4 text-cyan" aria-hidden /> +91 00000 00000 (placeholder)</li>
            <li className="flex items-center gap-2"><MapPin className="size-4 text-cyan" aria-hidden /> Business address — add before launch</li>
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 sm:gap-16">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h3 className="mb-4 text-sm font-semibold">{col.title}</h3>
              <ul className="space-y-3">
                {col.links.map(([label, to]) => (
                  <li key={to}><Link to={to} className="text-sm text-fg-2 transition hover:text-cyan">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="container-x flex flex-col gap-4 border-t border-line py-6 text-sm text-fg-3 md:flex-row md:items-center md:justify-between">
        <p>© {new Date().getFullYear()} SYN6 Electronics. All rights reserved.</p>
        <div className="flex flex-wrap items-center gap-2">
          {['UPI', 'Visa', 'Mastercard', 'RuPay', 'Net Banking'].map((p) => (
            <span key={p} className="rounded-md border border-line px-2.5 py-1 text-xs text-fg-2">{p}</span>
          ))}
          <span className="ml-1">Payments secured by Razorpay</span>
        </div>
      </div>
    </footer>
  )
}
