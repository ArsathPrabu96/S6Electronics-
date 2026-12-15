import { useState } from "react";
import { Link } from "react-router-dom";
import { Send } from "lucide-react";
import { api, ApiError } from "@/services/api";
import { EMAIL_RE, cn } from "@/lib/utils";
import { useToast } from "@/context/ToastContext";

export function NewsletterForm({ compact }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const toast = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) return setErr("Enter a valid email address, like name@example.com.");
    setErr(null);
    setBusy(true);
    try {
      await api.post("/newsletter/subscribe", { email });
      setDone(true);
      toast("Subscribed. Watch your inbox for new arrivals.");
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Subscription failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return <p className={cn("text-sm text-success", compact ? "mt-2" : "mt-4")}>You're subscribed with {email}.</p>;

  return (
    <form onSubmit={submit} noValidate className={cn("w-full", compact ? "mt-2" : "mt-6")}>
      <div className="flex gap-2">
        <label htmlFor={compact ? "nl-footer" : "nl-main"} className="sr-only">
          Email address
        </label>
        <input
          id={compact ? "nl-footer" : "nl-main"}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-invalid={!!err}
          className={cn("field rounded-full px-5", compact ? "h-10 py-0" : "h-12")}
        />
        <button
          disabled={busy}
          className={cn("inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-bg hover:bg-primary-600 disabled:opacity-60", compact ? "h-10 text-sm" : "h-12")}
        >
          <Send className="size-4" aria-hidden />
          Subscribe
        </button>
      </div>
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}
    </form>
  );
}

export function NewsletterSection() {
  return (
    <section className="bento" aria-labelledby="nl-title">
      <div className="tile col-span-12 isolate px-6 py-10 md:col-span-8 md:px-10 md:py-12">
        <div className="pcb-grid absolute inset-0 -z-10 opacity-40 [mask-image:linear-gradient(to_left,black,transparent_70%)]" aria-hidden />
        <h2 id="nl-title" className="text-2xl font-semibold tracking-[-0.02em] md:text-3xl">
          New parts, restocks and offers
        </h2>
        <p className="mt-2 max-w-md text-muted">One email when new boards and modules land or a deal goes live. Unsubscribe from any email.</p>
        <div className="max-w-lg">
          <NewsletterForm />
        </div>
      </div>
      <Link to="/contact" className="tile col-span-12 flex flex-col justify-between bg-gradient-to-br from-primary/20 to-card p-6 md:col-span-4 md:p-8">
        <span className="led text-sm text-muted">Engineers on hand</span>
        <div className="mt-8">
          <p className="font-display text-2xl font-semibold leading-tight">Not sure which module fits your build?</p>
          <p className="mt-2 text-sm text-muted">Ask us about wiring, voltages or compatibility before you order.</p>
          <span className="mt-5 inline-flex rounded-full border border-line px-4 py-2 text-sm">Contact us</span>
        </div>
      </Link>
    </section>
  );
}
