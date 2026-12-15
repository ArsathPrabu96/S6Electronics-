import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { Field } from "@/pages/content/ContactPage";
import { ApiError } from "@/services/api";
import { EMAIL_RE } from "@/lib/utils";
import { AuthShell, PasswordInput } from "./AuthShell";

export function safeNext(next: string | null, fallback = "/account") {
  // only allow same-site paths (no open redirects)
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email) || !password) return setErr("Enter your email and password.");
    setBusy(true);
    setErr(null);
    try {
      const u = await login(email, password);
      toast(`Welcome back, ${u.name.split(" ")[0]}`);
      navigate(safeNext(sp.get("next"), u.role === "admin" ? "/admin" : "/account"), { replace: true });
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Sign-in failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Sign in"
      sub="Track orders, save addresses and keep your cart across devices."
      footer={
        <>
          New to SYN6?{" "}
          <Link to={`/register${sp.get("next") ? `?next=${encodeURIComponent(sp.get("next")!)}` : ""}`} className="text-accent hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="l-email" label="Email">
          <input id="l-email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus />
        </Field>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="l-pass" className="label">
              Password
            </label>
            <Link to="/forgot-password" className="mb-1.5 text-sm text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="l-pass" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
        {err && (
          <p className="text-sm text-danger" role="alert">
            {err}
          </p>
        )}
        <Button size="lg" className="w-full" loading={busy}>
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}
