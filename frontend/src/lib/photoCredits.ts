import { useEffect, useState } from "react";

/** Attribution for photos shipped in /images/products (Wikimedia Commons, free licences). */
export interface PhotoCredit {
  file: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
}

let pending: Promise<PhotoCredit[]> | null = null;

export function loadPhotoCredits() {
  pending ??= fetch("/images/products/credits.json")
    .then((r) => (r.ok ? (r.json() as Promise<PhotoCredit[]>) : []))
    .catch(() => []);
  return pending;
}

/** Credit for a bundled photo URL, or null for admin uploads (the store's own photos). */
export function usePhotoCredit(url: string | undefined) {
  const [credit, setCredit] = useState<PhotoCredit | null>(null);
  useEffect(() => {
    setCredit(null);
    if (!url?.startsWith("/images/products/")) return;
    const file = url.split("/").pop();
    let live = true;
    void loadPhotoCredits().then((list) => live && setCredit(list.find((c) => c.file === file) ?? null));
    return () => {
      live = false;
    };
  }, [url]);
  return credit;
}
