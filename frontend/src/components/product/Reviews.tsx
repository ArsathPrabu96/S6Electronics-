import { useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, MessageSquare, Star } from "lucide-react";
import { api, ApiError } from "@/services/api";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import type { Review } from "@/types";
import { Button } from "@/components/ui/Button";
import { cn, formatDate } from "@/lib/utils";
import { SectionHeading } from "@/components/ui/misc";

/** Shows only genuine reviews stored by the backend. Nothing is seeded. */
export function Reviews({ slug }: { slug: string }) {
  const [reload, setReload] = useState(0);
  const { data, error } = useAsync(() => api.get<Review[]>(`/products/${slug}/reviews`), [slug, reload]);
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <section className="mt-16" id="reviews">
      <SectionHeading
        title="Customer reviews"
        action={
          user ? (
            <Button variant="outline" size="sm" onClick={() => setOpen((o) => !o)}>
              Write a review
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link to={`/login?next=/product/${slug}%23reviews`}>Sign in to review</Link>
            </Button>
          )
        }
      />
      {open && <ReviewForm slug={slug} onDone={() => { setOpen(false); setReload((r) => r + 1); }} />}
      {error || !data || data.length === 0 ? (
        <div className="card flex items-center gap-4 p-6 text-sm text-muted">
          <MessageSquare className="size-5 text-accent" aria-hidden />
          No reviews yet. Reviews appear here once customers who bought this part share their experience.
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.map((r) => (
            <li key={r.id} className="card p-5">
              <div className="flex items-center justify-between">
                <span className="flex">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className={cn("size-4", i <= r.rating ? "fill-warn text-warn" : "text-line")} aria-hidden />
                  ))}
                  <span className="sr-only">{r.rating} out of 5</span>
                </span>
                <span className="text-xs text-muted">{formatDate(r.created_at)}</span>
              </div>
              <h3 className="mt-3 font-sans text-base font-medium">{r.title}</h3>
              <p className="mt-1 text-sm text-muted">{r.body}</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                {r.author}
                {r.verified_purchase && (
                  <span className="inline-flex items-center gap-1 text-success">
                    <BadgeCheck className="size-3.5" aria-hidden /> Verified purchase
                  </span>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReviewForm({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  return (
    <form
      className="card mb-6 space-y-4 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (title.trim().length < 3 || body.trim().length < 10) return setErr("Add a short title and at least 10 characters of review.");
        setBusy(true);
        setErr(null);
        try {
          await api.post(`/products/${slug}/reviews`, { rating, title, body });
          toast("Review submitted. It will appear after moderation.");
          onDone();
        } catch (e) {
          setErr(e instanceof ApiError ? e.message : "Couldn't submit the review.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset>
        <legend className="label">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <button type="button" key={i} onClick={() => setRating(i)} aria-label={`${i} stars`} aria-pressed={rating === i}>
              <Star className={cn("size-6", i <= rating ? "fill-warn text-warn" : "text-line")} />
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="rv-title">Title</label>
        <input id="rv-title" className="field" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="rv-body">Review</label>
        <textarea id="rv-body" className="field min-h-28" value={body} maxLength={2000} onChange={(e) => setBody(e.target.value)} />
      </div>
      {err && <p className="text-sm text-danger">{err}</p>}
      <Button loading={busy}>Submit review</Button>
    </form>
  );
}
