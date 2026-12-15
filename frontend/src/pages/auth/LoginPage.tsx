import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { LiquidInput, Tick } from "@/components/auth/LiquidField";
import { ApiError } from "@/services/api";
import { EMAIL_RE } from "@/lib/utils";
import { AuthShell } from "./AuthShell";

export function safeNext(next: string | null, fallback = "/account") {
  // only allow same-site paths (no open redirects)
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

type Phase = "idle" | "checking" | "success" | "wrong";

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [sp] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [drop, setDrop] = useState<{ key: number; count: number } | null>(null);
  const passRef = useRef<HTMLInputElement>(null);
  const leave = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(leave.current), []);

  const emailOk = EMAIL_RE.test(email);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (phase === "checking" || phase === "success") return;
    setEmailErr(emailOk ? null : "Enter a valid email address.");
    if (!emailOk) return;
    if (!password) {
      setErr("Enter your password.");
      setDrop({ key: Date.now(), count: 0 }); // shake only
      passRef.current?.focus();
      return;
    }
    setPhase("checking");
    setErr(null);
    try {
      const u = await login(email, password);
      setPhase("success");
      toast(`Welcome back, ${u.name.split(" ")[0]}`);
      // let the tick land, then go in without another click
      leave.current = window.setTimeout(
        () => navigate(safeNext(sp.get("next"), u.role === "admin" ? "/admin" : "/account"), { replace: true }),
        reduce ? 300 : 1100,
      );
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        // wrong password: the typed dots fall out of the field and it empties for another try
        setDrop({ key: Date.now(), count: password.length });
        setPassword("");
        setPhase("wrong");
        setErr("That email and password don't match. Try again.");
        passRef.current?.focus();
      } else {
        setPhase("idle");
        setErr(e instanceof ApiError ? e.message : "Sign-in failed. Try again.");
      }
    }
  }

  const passTone = phase === "success" ? "valid" : phase === "wrong" && !password ? "error" : "idle";

  return (
    <AuthShell
      title="Sign in"
      sub="Track orders, save addresses and keep your cart across devices."
      status={phase === "success" ? "success" : phase === "wrong" && !password ? "error" : "idle"}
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
        <div>
          <label htmlFor="l-email" className="label">
            Email
          </label>
          <LiquidInput
            id="l-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setEmailErr(null);
            }}
            tone={emailErr ? "error" : phase === "success" || emailOk ? "valid" : "idle"}
            autoComplete="email"
            autoFocus
            disabled={phase === "success"}
            aria-invalid={!!emailErr}
            aria-describedby={emailErr ? "l-email-err" : undefined}
          />
          {emailErr && (
            <p id="l-email-err" className="mt-1.5 text-sm text-danger" role="alert">
              {emailErr}
            </p>
          )}
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="l-pass" className="label">
              Password
            </label>
            <Link to="/forgot-password" className="mb-1.5 text-sm text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
          <LiquidInput
            ref={passRef}
            id="l-pass"
            type="password"
            maxLength={128}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (phase === "wrong") setPhase("idle");
              setErr(null);
            }}
            tone={passTone}
            drop={drop}
            autoComplete="current-password"
            disabled={phase === "success"}
            aria-invalid={phase === "wrong"}
            aria-describedby={err ? "l-pass-err" : undefined}
          />
          <p id="l-pass-err" className="mt-1.5 min-h-5 text-sm text-danger" role="alert">
            {err}
          </p>
        </div>

        {phase === "success" ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            className="flex h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-success/15 font-semibold text-success ring-1 ring-success/50"
            role="status"
          >
            <Tick />
            Signed in. Taking you in…
          </motion.div>
        ) : (
          <Button size="lg" className="w-full" loading={phase === "checking"}>
            Sign in
          </Button>
        )}
      </form>
    </AuthShell>
  );
}
