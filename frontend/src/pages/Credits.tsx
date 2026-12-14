import { useEffect, useState } from 'react'
import { useSeo } from '../hooks/useSeo'

interface Credit {
  file: string
  title: string
  author: string
  license: string
  licenseUrl?: string
  sourceUrl?: string
}

/** Attribution for photos used on the site. Required by the CC BY / CC BY-SA licences. */
export default function Credits() {
  useSeo({ title: 'Photo credits' })
  const [credits, setCredits] = useState<Credit[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetch('/images/products/credits.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setCredits)
      .catch(() => setFailed(true))
  }, [])

  return (
    <section className="container-x max-w-4xl py-12 pb-24">
      <p className="overline">Attribution</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Photo credits</h1>
      <p className="mt-3 text-fg-2">
        Some product photos are used under Creative Commons licences from Wikimedia Commons. Thank you to the photographers below.
      </p>
      {failed && <p className="mt-8 text-sale">Couldn’t load the credits list.</p>}
      {credits && (
        <ul className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
          {credits.map((c) => (
            <li key={c.file} className="flex gap-4 p-4">
              <img src={new URL(c.file, window.location.origin + '/images/products/').pathname} alt="" loading="lazy" className="size-16 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 text-sm">
                <p className="font-medium">
                  {c.sourceUrl ? <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:text-cyan">{c.title}</a> : c.title}
                </p>
                <p className="text-fg-2">
                  {c.author} ·{' '}
                  {c.licenseUrl ? <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer" className="text-cyan hover:text-white">{c.license}</a> : c.license}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
