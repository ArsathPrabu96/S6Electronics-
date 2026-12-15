import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Field } from "@/pages/content/ContactPage";
import { api, ApiError } from "@/services/api";
import { EMAIL_RE } from "@/lib/utils";
import { AuthShell } from "./AuthShell";
import { LiquidInput } from "@/components/auth/LiquidField";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) return setErr("Enter the email you signed up with.");
    setBusy(true);
    setErr(null);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Request failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      sub="Enter your account email and we'll send a link to set a new password."
      footer={
        <Link to="/login" className="text-accent hover:underline">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="card p-6">
          <h2 className="text-lg font-semibold">Check your email</h2>
          <p className="mt-2 text-sm text-muted">
            If an account exists for {email}, a reset link is on its way. It expires in 30 minutes.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <Field id="f-email" label="Email" error={err ?? undefined}>
            <LiquidInput id="f-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} tone={err && !EMAIL_RE.test(email) ? "error" : EMAIL_RE.test(email) ? "valid" : "idle"} autoComplete="email" autoFocus aria-invalid={!!err} />
          </Field>
          <Button size="lg" className="w-full" loading={busy}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
