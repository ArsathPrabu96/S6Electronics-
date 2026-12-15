import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { Field } from "@/pages/content/ContactPage";
import { ApiError } from "@/services/api";
import { EMAIL_RE, MOBILE_RE } from "@/lib/utils";
import { AuthShell, PasswordInput } from "./AuthShell";
import { safeNext } from "./LoginPage";

export function passwordProblem(p: string) {
  if (p.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return "Include both letters and numbers.";
  return null;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = "Enter your full name.";
    if (!EMAIL_RE.test(f.email)) er.email = "Enter a valid email address.";
    if (!MOBILE_RE.test(f.phone)) er.phone = "Enter a 10-digit Indian mobile number.";
    const pp = passwordProblem(f.password);
    if (pp) er.password = pp;
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      await register(f);
      toast("Account created. Welcome to SYN6.");
      navigate(safeNext(sp.get("next")), { replace: true });
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.fields ?? { form: e.message });
      else setErrors({ form: "Couldn't create the account. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      sub="Faster checkout, saved addresses and order tracking."
      footer={
        <>
          Already have an account? <Link to="/login" className="text-accent hover:underline">Sign in</Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="r-name" label="Full name" error={errors.name}>
          <input id="r-name" className="field" value={f.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
        </Field>
        <Field id="r-email" label="Email" error={errors.email}>
          <input id="r-email" type="email" className="field" value={f.email} onChange={set("email")} autoComplete="email" aria-invalid={!!errors.email} />
        </Field>
        <Field id="r-phone" label="Mobile number" error={errors.phone} hint="For delivery updates. 10 digits, no +91.">
          <input id="r-phone" inputMode="numeric" maxLength={10} className="field" value={f.phone} onChange={set("phone")} autoComplete="tel-national" aria-invalid={!!errors.phone} />
        </Field>
        <Field id="r-pass" label="Password" error={errors.password} hint="At least 8 characters with letters and numbers.">
          <PasswordInput id="r-pass" value={f.password} onChange={set("password")} autoComplete="new-password" aria-invalid={!!errors.password} />
        </Field>
        {errors.form && (
          <p className="text-sm text-danger" role="alert">
            {errors.form}
          </p>
        )}
        <Button size="lg" className="w-full" loading={busy}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
