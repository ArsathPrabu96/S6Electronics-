import { useState } from "react";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/misc";
import { Seo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/Button";
import { api, ApiError } from "@/services/api";
import { STORE } from "@/config/store";
import { EMAIL_RE, MOBILE_RE } from "@/lib/utils";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "Product question", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "busy" | "sent">("idle");
  const [serverErr, setServerErr] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (form.name.trim().length < 2) er.name = "Enter your name.";
    if (!EMAIL_RE.test(form.email)) er.email = "Enter a valid email address.";
    if (form.phone && !MOBILE_RE.test(form.phone)) er.phone = "Enter a 10-digit Indian mobile number.";
    if (form.message.trim().length < 10) er.message = "Tell us a little more (at least 10 characters).";
    setErrors(er);
    if (Object.keys(er).length) return;
    setStatus("busy");
    setServerErr(null);
    try {
      await api.post("/contact", form);
      setStatus("sent");
    } catch (e) {
      setServerErr(e instanceof ApiError ? e.message : "Your message wasn't sent. Try again.");
      setStatus("idle");
    }
  }

  return (
    <div className="container-x py-8 md:py-10">
      <Seo title="Contact us" description="Questions about a part, an order or bulk pricing? Contact SYN6 Electronics." />
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Contact us" }]} />
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h1 className="text-3xl font-semibold md:text-4xl">Contact us</h1>
          <p className="mt-3 text-muted">Questions about compatibility, an order, or bulk pricing for a lab or startup? Send a message and we'll reply by email.</p>
          <ul className="mt-8 space-y-5">
            {[
              { icon: Mail, label: "Email", value: STORE.email, href: `mailto:${STORE.email}` },
              { icon: Phone, label: "Phone", value: STORE.phone, href: `tel:${STORE.phone.replace(/\s/g, "")}` },
              { icon: Clock, label: "Support hours", value: STORE.hours },
              { icon: MapPin, label: "Address", value: STORE.address },
            ].map((c) => (
              <li key={c.label} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-bg-2 text-accent">
                  <c.icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm text-muted">{c.label}</span>
                  {c.href ? (
                    <a href={c.href} className="hover:text-accent">
                      {c.value}
                    </a>
                  ) : (
                    c.value
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-6 md:p-8">
          {status === "sent" ? (
            <div className="py-10 text-center">
              <h2 className="text-2xl font-semibold">Message sent</h2>
              <p className="mt-2 text-muted">Thanks, {form.name.split(" ")[0]}. We'll reply to {form.email}.</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
              <Field id="c-name" label="Name" error={errors.name}>
                <input id="c-name" className="field" value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
              </Field>
              <Field id="c-email" label="Email" error={errors.email}>
                <input id="c-email" type="email" className="field" value={form.email} onChange={set("email")} autoComplete="email" aria-invalid={!!errors.email} />
              </Field>
              <Field id="c-phone" label="Mobile (optional)" error={errors.phone}>
                <input id="c-phone" inputMode="numeric" maxLength={10} className="field" value={form.phone} onChange={set("phone")} autoComplete="tel-national" aria-invalid={!!errors.phone} />
              </Field>
              <Field id="c-subject" label="Topic">
                <select id="c-subject" className="field" value={form.subject} onChange={set("subject")}>
                  {["Product question", "Order or delivery", "Returns", "Bulk or institutional order", "Other"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field id="c-message" label="Message" error={errors.message}>
                  <textarea id="c-message" className="field min-h-36" value={form.message} onChange={set("message")} maxLength={3000} aria-invalid={!!errors.message} />
                </Field>
              </div>
              {serverErr && <p className="text-sm text-danger sm:col-span-2">{serverErr}</p>}
              <div className="sm:col-span-2">
                <Button size="lg" loading={status === "busy"}>
                  Send message
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function Field({ id, label, error, children, hint }: { id: string; label: string; error?: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && (
        <p className="mt-1.5 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
