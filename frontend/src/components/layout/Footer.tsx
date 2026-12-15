import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { NewsletterForm } from "@/components/home/Newsletter";
import { STORE } from "@/config/store";

const COLS = [
  {
    title: "Shop",
    links: [
      ["All products", "/shop"],
      ["Categories", "/categories"],
      ["New arrivals", "/new-arrivals"],
      ["Best sellers", "/best-sellers"],
      ["Offers", "/offers"],
    ],
  },
  {
    title: "Categories",
    links: [
      ["Microcontrollers", "/category/microcontrollers"],
      ["Sensors", "/category/sensors"],
      ["Electronic modules", "/category/electronic-modules"],
      ["Development boards", "/category/development-boards"],
      ["Robotics & automation", "/category/robotics-automation"],
      ["DIY kits", "/category/diy-kits"],
    ],
  },
  {
    title: "Support",
    links: [
      ["My account", "/account"],
      ["Track an order", "/track-order"],
      ["FAQ", "/faq"],
      ["Contact us", "/contact"],
      ["About SYN6", "/about"],
    ],
  },
  {
    title: "Policies",
    links: [
      ["Shipping policy", "/shipping-policy"],
      ["Returns & refunds", "/returns"],
      ["Privacy policy", "/privacy"],
      ["Terms & conditions", "/terms"],
      ["Photo credits", "/credits"],
    ],
  },
];

const SOCIAL = [
  { label: "Instagram", href: STORE.social.instagram, d: "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm5 5.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9Zm0 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Zm5.25-3.25a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" },
  { label: "YouTube", href: STORE.social.youtube, d: "M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3Z" },
  { label: "LinkedIn", href: STORE.social.linkedin, d: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3Zm7 0h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4 0 4.74 2.64 4.74 6.07V21h-4v-5.2c0-1.24-.02-2.84-1.73-2.84-1.73 0-2 1.35-2 2.75V21h-4Z" },
  { label: "X", href: STORE.social.x, d: "M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77Zm-1.08 16.2h1.7L7.4 4.73H5.58Z" },
];

export function Footer() {
  return (
    <footer className="container-x mt-16 pb-4 md:mt-20">
      <div className="bento">
        <div className="tile col-span-12 p-6 md:p-8 lg:col-span-4">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Microcontrollers, sensors, modules and tools for engineers, students and makers across India. Powering ideas. Building innovation.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-muted">
            <li className="flex gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              {STORE.address}
            </li>
            <li className="flex gap-2">
              <Phone className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <a href={`tel:${STORE.phone.replace(/\s/g, "")}`} className="hover:text-fg">{STORE.phone}</a>
            </li>
            <li className="flex gap-2">
              <Mail className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <a href={`mailto:${STORE.email}`} className="hover:text-fg">{STORE.email}</a>
            </li>
          </ul>
          <div className="mt-5 flex gap-2">
            {SOCIAL.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`SYN6 on ${s.label}`} className="grid size-9 place-items-center rounded-full border border-line text-muted hover:border-accent/50 hover:text-accent">
                <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                  <path d={s.d} />
                </svg>
              </a>
            ))}
          </div>
        </div>

        <div className="tile col-span-12 grid grid-cols-2 gap-8 p-6 sm:grid-cols-4 md:p-8 lg:col-span-8">
          {COLS.map((c) => (
            <div key={c.title}>
              <h3 className="mb-3 font-display text-sm font-semibold">{c.title}</h3>
              <ul className="space-y-2">
                {c.links.map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="text-sm text-muted hover:text-fg">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="tile col-span-12 flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between md:px-8">
          <div className="w-full max-w-md">
            <p className="text-sm font-medium">Get new arrivals and offers by email</p>
            <NewsletterForm compact />
          </div>
          <div className="text-xs text-muted md:text-right">
            <p>© {new Date().getFullYear()} SYN6 Electronics. All rights reserved.</p>
            <p className="mt-1">Preview build: product prices, MRPs and stock are sample data.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
