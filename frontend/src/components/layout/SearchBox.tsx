import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { catalog } from "@/services/catalog";
import { useDebounced } from "@/hooks/useAsync";
import type { Product } from "@/types";
import { cn, inr } from "@/lib/utils";
import { ProductVisual } from "@/components/product/ProductArt";

const POPULAR = ["ESP32", "Arduino UNO", "HC-SR04", "RFID", "OLED", "Servo"];

export function SearchBox({ className, autoFocus, onDone }: { className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Product[]>([]);
  const [active, setActive] = useState(-1);
  const debounced = useDebounced(q, 180);
  const navigate = useNavigate();
  const listId = useId();
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    catalog.suggest(debounced).then((r) => alive && setItems(r));
    return () => {
      alive = false;
    };
  }, [debounced]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const go = (path: string) => {
    setOpen(false);
    setQ("");
    onDone?.();
    navigate(path);
  };

  const submit = (term = q) => {
    if (!term.trim()) return;
    go(`/search?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <div ref={wrap} className={cn("relative", className)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (active >= 0 && items[active]) go(`/product/${items[active].slug}`);
          else submit();
        }}
      >
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search products
        </label>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          id={`${listId}-input`}
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(items.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(-1, a - 1));
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Search parts, SKU or model"
          className="h-10 w-full rounded-xl border border-line/70 bg-bg-2/80 pl-10 pr-10 text-sm text-fg placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-fg" aria-label="Clear search">
            <X className="size-4" />
          </button>
        )}
      </form>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="glass absolute inset-x-0 top-[calc(100%+12px)] z-50 overflow-hidden rounded-2xl md:left-auto md:w-[26rem] shadow-2xl shadow-black/50"
          >
            {q.trim().length < 2 ? (
              <div className="p-4">
                <p className="mb-2 text-xs text-muted">Popular searches</p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR.map((t) => (
                    <button key={t} onClick={() => submit(t)} className="rounded-lg border border-line px-3 py-1.5 text-sm hover:border-accent/50 hover:text-accent">
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            ) : items.length === 0 ? (
              <p className="p-4 text-sm text-muted">No matches for “{q}”. Try a part number like HC-SR04 or a category like sensors.</p>
            ) : (
              <ul id={listId} role="listbox">
                {items.map((p, i) => (
                  <li key={p.slug} role="option" aria-selected={i === active}>
                    <button
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(`/product/${p.slug}`)}
                      className={cn("flex w-full items-center gap-3 px-3 py-2 text-left", i === active && "bg-white/5")}
                    >
                      <ProductVisual product={p} className="size-11 shrink-0 rounded-md bg-bg-2" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{p.name}</span>
                        <span className="font-mono text-[0.7rem] text-muted">{p.sku}</span>
                      </span>
                      <span className="text-sm font-medium">{inr(p.price)}</span>
                    </button>
                  </li>
                ))}
                <li>
                  <button onClick={() => submit()} className="w-full border-t border-line px-4 py-2.5 text-left text-sm text-accent hover:bg-white/5">
                    See all results for “{q}”
                  </button>
                </li>
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
