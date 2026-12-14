import { ButtonLink } from '../components/ui/Button'
import { useSeo } from '../hooks/useSeo'

export default function NotFound() {
  useSeo({ title: 'Page not found' })
  return (
    <section className="container-x flex flex-col items-center gap-5 py-28 text-center">
      <p className="font-display text-7xl font-bold text-gradient">404</p>
      <h1 className="font-display text-2xl font-bold">This circuit is open</h1>
      <p className="max-w-md text-fg-2">We couldn’t find that page. It may have moved, or the link is broken.</p>
      <ButtonLink to="/shop" arrow>Back to the shop</ButtonLink>
    </section>
  )
}
