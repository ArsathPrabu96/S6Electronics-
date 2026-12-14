import { Link } from 'react-router-dom'

export function LogoMark({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden>
      <defs>
        <linearGradient id="syn6-g" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1677FF" />
          <stop offset="1" stopColor="#00D9FF" />
        </linearGradient>
      </defs>
      <rect x="7" y="7" width="26" height="26" rx="7" stroke="url(#syn6-g)" strokeWidth="2.5" />
      <path
        d="M2 14h5M2 20h5M2 26h5M33 14h5M33 20h5M33 26h5M14 2v5M20 2v5M26 2v5M14 33v5M20 33v5M26 33v5"
        stroke="#1677FF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M25 13h-6.5a3.5 3.5 0 0 0 0 7h3a3.5 3.5 0 0 1 0 7H15" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="25" cy="13" r="2" fill="#00D9FF" />
      <circle cx="15" cy="27" r="2" fill="#00D9FF" />
    </svg>
  )
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="SYN6 Electronics home">
      <LogoMark className="size-9 transition-transform duration-300 group-hover:rotate-90" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[22px] font-bold tracking-[0.06em]">SYN6</span>
        <span className="mt-0.5 text-[8.5px] font-semibold tracking-[0.38em] text-cyan">ELECTRONICS</span>
      </span>
    </Link>
  )
}
