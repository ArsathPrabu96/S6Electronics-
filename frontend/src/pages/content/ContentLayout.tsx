import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/ui/misc";
import { Seo } from "@/components/seo/Seo";

export function ContentLayout({
  title,
  intro,
  seoDescription,
  updated,
  children,
  draft,
}: {
  title: string;
  intro?: string;
  seoDescription: string;
  updated?: string;
  children: ReactNode;
  draft?: boolean;
}) {
  return (
    <div className="container-x py-8 md:py-10">
      <Seo title={title} description={seoDescription} />
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: title }]} />
      <div className="mx-auto mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold md:text-4xl">{title}</h1>
        {intro && <p className="mt-3 text-lg text-muted">{intro}</p>}
        {updated && <p className="mt-2 text-sm text-muted">Last updated {updated}</p>}
        {draft && (
          <p className="mt-5 rounded-lg border border-warn/30 bg-warn/10 px-4 py-3 text-sm text-warn">
            Draft policy for the preview store. Have it reviewed against your registered business details and current Indian law before launch.
          </p>
        )}
        <div className="prose-syn mt-6">{children}</div>
      </div>
    </div>
  );
}
