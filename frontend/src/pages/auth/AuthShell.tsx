import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Seo } from "@/components/seo/Seo";
import { ProductArt } from "@/components/product/ProductArt";
import { Logo } from "@/components/brand/Logo";

export function AuthShell({ title, sub, children, footer }: { title: string; sub: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="container-x grid min-h-[72vh] items-center gap-10 py-12 lg:grid-cols-2">
      <Seo title={title} noindex />
      <div className="hidden lg:block">
        <div className="card pcb-grid relative overflow-hidden p-10">
          <Logo />
          <p className="mt-6 max-w-sm font-display text-2xl font-semibold leading-snug">Your parts, orders and saved builds in one place.</p>
          <ProductArt kind="board-esp32s3" className="mt-6 w-full" title="ESP32-S3 board" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="mt-2 text-muted">{sub}</p>
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-6 text-sm text-muted">{footer}</div>}
        <p className="mt-10 text-xs text-muted">
          By continuing you agree to our <Link to="/terms" className="text-cyan hover:underline">terms</Link> and{" "}
          <Link to="/privacy" className="text-cyan hover:underline">privacy policy</Link>.
        </p>
      </div>
    </div>
  );
}

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input type="password" className="field" maxLength={128} {...props} />;
}
