import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** 600px copy of a bundled catalogue photo, or null for uploads (which have no thumbnail). */
export function thumbFor(url: string) {
  return url.startsWith("/images/products/") && !url.includes("/thumb/") ? url.replace("/images/products/", "/images/products/thumb/") : null;
}

/*
 * Product/category photo.
 *  - serves the 600px copy where it is enough (srcset) and the full file for large views
 *  - shows the dark shimmer until it loads, then fades in, so slow connections never see white slabs
 *  - `light`: sits on warm off-white and multiplies, so photos shot on white blend into it
 *    instead of glaring on the dark page
 */
export function Photo({
  src,
  alt,
  className,
  imgClassName,
  sizes = "(min-width: 1024px) 300px, 50vw",
  light = false,
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  light?: boolean;
  eager?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const thumb = thumbFor(src);

  useEffect(() => {
    setLoaded(!!ref.current?.complete && !!ref.current.naturalWidth);
  }, [src]);

  return (
    <span className={cn("relative block overflow-hidden rounded-[inherit]", loaded && light && "bg-[#efe9df]", className)}>
      {!loaded && <span className="skeleton" style={{ position: "absolute", inset: 0, borderRadius: "inherit" }} aria-hidden />}
      <img
        ref={ref}
        src={thumb ?? src}
        srcSet={thumb ? `${thumb} 600w, ${src} 1200w` : undefined}
        sizes={thumb ? sizes : undefined}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={cn("size-full transition-opacity duration-300", light && "mix-blend-multiply", loaded ? "opacity-100" : "opacity-0", imgClassName)}
      />
    </span>
  );
}
