import { ButtonLink } from './ui/Button'

export function SectionHeader({ overline, title, cta }: { overline: string; title: string; cta?: { label: string; to: string } }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        <p className="overline">{overline}</p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-[36px] sm:leading-[42px]">{title}</h2>
      </div>
      {cta && (
        <ButtonLink to={cta.to} variant="ghost" arrow className="shrink-0 !px-0">
          {cta.label}
        </ButtonLink>
      )}
    </div>
  )
}
