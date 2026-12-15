import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { Field } from "@/pages/content/ContactPage";
import { LiquidInput, Tick, type LiquidTone } from "@/components/auth/LiquidField";
import { motion, useReducedMotion } from "framer-motion";
import { ApiError } from "@/services/api";
import { EMAIL_RE, MOBILE_RE } from "@/lib/utils";
import { AuthShell } from "./AuthShell";
import { safeNext } from "./LoginPage";

export function passwordProblem(p: string) {
  if (p.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return "Include both letters and numbers.";
  return null;
}

/** 0..1 strength used as the liquid level: length up to 12 plus letters, numbers and symbols */
export function passwordStrength(p: string) {
  if (!p) return 0;
  const len = Math.min(p.length, 12) / 12;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length / 4;
  return Math.max(0.12, Math.min(1, len * 0.6 + kinds * 0.4));
}

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const reduce = useReducedMotion();
  const leave = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(leave.current), []);
  const valid = {
    name: f.name.trim().length >= 2,
    email: EMAIL_RE.test(f.email),
    phone: MOBILE_RE.test(f.phone),
    password: !passwordProblem(f.password),
  };
  const tone = (k: keyof typeof valid): LiquidTone => (errors[k] && !valid[k] ? "error" : valid[k] ? "valid" : "idle");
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
      setDone(true);
      toast("Account created. Welcome to SYN6.");
      leave.current = window.setTimeout(() => navigate(safeNext(sp.get("next")), { replace: true }), reduce ? 300 : 1100);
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
      status={done ? "success" : errors.form ? "error" : "idle"}
      footer={
        <>
          Already have an account? <Link to="/login" className="text-accent hover:underline">Sign in</Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="r-name" label="Full name" error={errors.name}>
          <LiquidInput id="r-name" value={f.name} onChange={set("name")} tone={tone("name")} autoComplete="name" aria-invalid={!!errors.name && !valid.name} />
        </Field>
        <Field id="r-email" label="Email" error={errors.email}>
          <LiquidInput id="r-email" type="email" value={f.email} onChange={set("email")} tone={tone("email")} autoComplete="email" aria-invalid={!!errors.email && !valid.email} />
        </Field>
        <Field id="r-phone" label="Mobile number" error={errors.phone} hint="For delivery updates. 10 digits, no +91.">
          <LiquidInput id="r-phone" inputMode="numeric" maxLength={10} value={f.phone} onChange={set("phone")} tone={tone("phone")} autoComplete="tel-national" aria-invalid={!!errors.phone && !valid.phone} />
        </Field>
        <Field id="r-pass" label="Password" error={errors.password} hint="At least 8 characters with letters and numbers.">
          <LiquidInput id="r-pass" type="password" maxLength={128} value={f.password} onChange={set("password")} tone={tone("password")} level={passwordStrength(f.password)} autoComplete="new-password" aria-invalid={!!errors.password && !valid.password} />
        </Field>
        {errors.form && (
          <p className="text-sm text-danger" role="alert">
            {errors.form}
          </p>
        )}
        {done ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            className="flex h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-success/15 font-semibold text-success ring-1 ring-success/50"
            role="status"
          >
            <Tick />
            Account created. Taking you in…
          </motion.div>
        ) : (
          <Button size="lg" className="w-full" loading={busy}>
            Create account
          </Button>
        )}
      </form>
    </AuthShell>
  );
}
