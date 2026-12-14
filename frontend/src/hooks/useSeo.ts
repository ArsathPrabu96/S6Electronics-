import { useEffect } from 'react'

interface SeoOptions {
  title: string
  description?: string
  /** Structured data object rendered as JSON-LD. */
  jsonLd?: Record<string, unknown>
}

const SITE = 'SYN6 Electronics'

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

/** Client-side SEO tags. Swap for SSR/prerendering before launch for best crawlability. */
export function useSeo({ title, description, jsonLd }: SeoOptions) {
  useEffect(() => {
    const full = `${title} | ${SITE}`
    document.title = full
    setMeta('property', 'og:title', full)
    if (description) {
      setMeta('name', 'description', description)
      setMeta('property', 'og:description', description)
    }
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = window.location.origin + window.location.pathname

    let script: HTMLScriptElement | null = null
    if (jsonLd) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.text = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }
    return () => {
      script?.remove()
    }
  }, [title, description, jsonLd])
}
