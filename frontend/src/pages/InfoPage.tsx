import { Construction } from 'lucide-react'
import { ButtonLink } from '../components/ui/Button'
import { useSeo } from '../hooks/useSeo'

/** Placeholder for pages delivered in later phases (accounts, checkout, policies). */
export default function InfoPage({ title, phase, text }: { title: string; phase: string; text: string }) {
  useSeo({ title })
  return (
    <section className="container-x flex flex-col items-center gap-5 py-28 text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-blue/15"><Construction className="size-7 text-cyan" /></div>
      <p className="overline">{phase}</p>
      <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
      <p className="max-w-lg text-fg-2">{text}</p>
      <ButtonLink to="/shop" variant="secondary" arrow>Continue shopping</ButtonLink>
    </section>
  )
}
