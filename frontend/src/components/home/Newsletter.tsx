import { useState } from "react";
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
          className={cn("field", compact ? "h-10 py-0" : "h-12")}
        />
        <button
          disabled={busy}
          className={cn("inline-flex shrink-0 items-center gap-2 rounded-[10px] bg-primary px-4 font-medium text-white hover:bg-primary-600 disabled:opacity-60", compact ? "h-10 text-sm" : "h-12")}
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
    <section className="container-x mt-24">
      <div className="card relative overflow-hidden px-6 py-12 md:px-14">
        <div className="pcb-grid absolute inset-0 opacity-40" aria-hidden />
        <div className="relative grid items-center gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold md:text-3xl">New parts, restocks and offers</h2>
            <p className="mt-3 max-w-md text-muted">One email when new boards and modules land or a deal goes live. No spam, and you can unsubscribe from any email.</p>
          </div>
          <NewsletterForm />
        </div>
      </div>
    </section>
  );
}
