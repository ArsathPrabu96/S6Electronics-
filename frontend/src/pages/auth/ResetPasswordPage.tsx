import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Field } from "@/pages/content/ContactPage";
import { api, ApiError } from "@/services/api";
import { AuthShell } from "./AuthShell";
import { LiquidInput } from "@/components/auth/LiquidField";
import { passwordProblem, passwordStrength } from "./RegisterPage";

export default function ResetPasswordPage() {
  const [sp] = useSearchParams();
  const token = sp.get("token") ?? "";
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = passwordProblem(pw);
    if (p) return setErr(p);
    if (pw !== pw2) return setErr("The two passwords don't match.");
    setBusy(true);
    setErr(null);
    try {
      await api.post("/auth/reset-password", { token, password: pw });
      setDone(true);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Reset failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Set a new password" sub="Choose a password you haven't used here before.">
      {!token ? (
        <p className="text-muted">
          This link is missing its reset code. <Link to="/forgot-password" className="text-accent hover:underline">Request a new link</Link>.
        </p>
      ) : done ? (
        <div className="card p-6">
          <h2 className="text-lg font-semibold">Password updated</h2>
          <p className="mt-2 text-sm text-muted">You've been signed out on other devices.</p>
          <Button asChild className="mt-5">
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <Field id="rp-1" label="New password" hint="At least 8 characters with letters and numbers.">
            <LiquidInput id="rp-1" type="password" maxLength={128} value={pw} onChange={(e) => setPw(e.target.value)} level={passwordStrength(pw)} tone={pw && !passwordProblem(pw) ? "valid" : "idle"} autoComplete="new-password" />
          </Field>
          <Field id="rp-2" label="Confirm new password">
            <LiquidInput id="rp-2" type="password" maxLength={128} value={pw2} onChange={(e) => setPw2(e.target.value)} tone={pw2 && pw2 === pw && !passwordProblem(pw) ? "valid" : "idle"} autoComplete="new-password" />
          </Field>
          {err && (
            <p className="text-sm text-danger" role="alert">
              {err}
            </p>
          )}
          <Button size="lg" className="w-full" loading={busy}>
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
