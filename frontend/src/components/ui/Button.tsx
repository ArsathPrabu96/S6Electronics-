import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost'
type Size = 'md' | 'lg'

const base =
  'group inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50'
const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-blue to-[#009eff] text-white shadow-glow hover:brightness-110 hover:shadow-[0_10px_36px_-6px_rgb(0_217_255/0.55)]',
  secondary: 'border border-line-strong bg-white/[0.04] text-fg hover:border-blue/70 hover:bg-blue/10',
  ghost: 'text-cyan hover:text-white',
}
const sizes: Record<Size, string> = {
  md: 'px-[18px] py-[11px] text-sm',
  lg: 'px-7 py-4 text-[15px]',
}

interface CommonProps {
  variant?: Variant
  size?: Size
  arrow?: boolean
  icon?: ReactNode
  className?: string
  children: ReactNode
}

export const buttonClass = (variant: Variant = 'primary', size: Size = 'md', className = '') =>
  `${base} ${variants[variant]} ${sizes[size]} ${className}`

function Inner({ icon, arrow, children }: Pick<CommonProps, 'icon' | 'arrow' | 'children'>) {
  return (
    <>
      {icon}
      {children}
      {arrow && <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />}
    </>
  )
}

export function Button({ variant, size, arrow, icon, className, children, ...rest }: CommonProps & ComponentProps<'button'>) {
  return (
    <button className={buttonClass(variant, size, className)} {...rest}>
      <Inner icon={icon} arrow={arrow}>{children}</Inner>
    </button>
  )
}

export function ButtonLink({ variant, size, arrow, icon, className, children, to }: CommonProps & { to: string }) {
  return (
    <Link to={to} className={buttonClass(variant, size, className)}>
      <Inner icon={icon} arrow={arrow}>{children}</Inner>
    </Link>
  )
}
