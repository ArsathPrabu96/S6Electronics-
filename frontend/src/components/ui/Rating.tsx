import { Star } from 'lucide-react'

/** Shows the sample rating used for layout; real ratings arrive with verified reviews in Phase 2. */
export function Rating({ value, compact = false }: { value?: number; compact?: boolean }) {
  if (value === undefined) {
    return <span className="text-xs text-fg-3">No reviews yet</span>
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-fg-2">
      <Star className="size-3.5 fill-warning text-warning" aria-hidden />
      {value.toFixed(1)}
      {!compact && <span className="text-fg-3">· sample rating</span>}
    </span>
  )
}
