import { useLocation } from "react-router-dom";

interface SeoProps {
  title: string;
  description?: string;
  image?: string;
  type?: "website" | "product" | "article";
  noindex?: boolean;
  jsonLd?: object | object[];
}

const SITE = "SYN6 Electronics";

/**
 * Per-page metadata. React 19 hoists <title>, <meta> and <link> rendered anywhere
 * in the tree into <head>, so no helmet library is needed.
 */
export function Seo({ title, description, image = "/og-image.png", type = "website", noindex, jsonLd }: SeoProps) {
  const { pathname } = useLocation();
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const canonical = origin + pathname;
  const full = title.includes(SITE) ? title : `${title} | ${SITE}`;
  return (
    <>
      <title>{full}</title>
      {description && <meta name="description" content={description} />}
      <link rel="canonical" href={canonical} />
      {noindex && <meta name="robots" content="noindex,nofollow" />}
      <meta property="og:title" content={full} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={origin + image} />
      <meta name="twitter:card" content="summary_large_image" />
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </>
  );
}
