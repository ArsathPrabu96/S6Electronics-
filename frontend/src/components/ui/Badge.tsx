import type { ReactNode } from 'react'
import type { StockStatus } from '../../types'

const tones = {
  sale: 'bg-sale text-white',
  new: 'bg-cyan text-base',
  best: 'bg-blue text-white',
}

export function Badge({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return <span className={`rounded-md px-2 py-1 text-[11px] font-semibold leading-none ${tones[tone]}`}>{children}</span>
}

const stock: Record<StockStatus, { label: string; cls: string }> = {
  in_stock: { label: 'In stock', cls: 'bg-success/15 text-success' },
  low_stock: { label: 'Low stock', cls: 'bg-warning/15 text-warning' },
  out_of_stock: { label: 'Out of stock', cls: 'bg-fg-3/20 text-fg-2' },
}

export function StockBadge({ status }: { status: StockStatus }) {
  const s = stock[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold leading-none ${s.cls}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {s.label}
    </span>
  )
}
