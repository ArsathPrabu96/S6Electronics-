import { useEffect, useState } from "react";
import { ContentLayout } from "./ContentLayout";
import { loadPhotoCredits, type PhotoCredit } from "@/lib/photoCredits";

export default function CreditsPage() {
  const [credits, setCredits] = useState<PhotoCredit[] | null>(null);
  useEffect(() => {
    void loadPhotoCredits().then(setCredits);
  }, []);

  return (
    <ContentLayout
      title="Photo credits"
      intro="Some product and category photos on this site come from Wikimedia Commons under free licences. Thank you to the photographers below."
      seoDescription="Attribution for photos used on SYN6 Electronics, with authors, sources and licences."
    >
      <p>
        Product photos are representative: the part you receive may differ in colour, markings or board layout. Photos marked CC BY-SA are shared under the same licence.
      </p>
      <div className="not-prose mt-6 grid gap-3 sm:grid-cols-2">
        {credits?.map((c) => (
          <figure key={c.file} className="tile flex gap-3 p-2">
            <img src={`/images/products/thumb/${c.file}`} alt="" loading="lazy" className="size-20 shrink-0 rounded-[var(--radius-inner)] object-cover" />
            <figcaption className="min-w-0 py-1 text-sm">
              <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="line-clamp-2 font-medium text-fg hover:text-accent">
                {c.title}
              </a>
              <span className="mt-1 block text-muted">by {c.author}</span>
              <span className="block text-muted">
                {c.licenseUrl ? (
                  <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                    {c.license}
                  </a>
                ) : (
                  c.license
                )}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </ContentLayout>
  );
}
