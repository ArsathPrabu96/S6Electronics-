import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CreditCard, Lock, ShoppingCart, AlertTriangle } from "lucide-react";
import { useCartProducts } from "@/hooks/useCartProducts";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/services/api";
import { openRazorpay, type RazorpayParams } from "@/services/razorpay";
import { AddressFields, AddressText, emptyAddress, validateAddress } from "@/components/account/AddressForm";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { ProductVisual } from "@/components/product/ProductArt";
import { Breadcrumbs, EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { Field } from "@/pages/content/ContactPage";
import { Seo } from "@/components/seo/Seo";
import type { Address } from "@/types";
import { EMAIL_RE, MOBILE_RE, cn, inr } from "@/lib/utils";

interface CreatedOrder {
  order_number: string;
  total: number;
  razorpay: RazorpayParams;
}

export const GUEST_ORDER_KEY = "syn6.lastOrder";

export default function CheckoutPage() {
  const { cart, lines, totals, config, loading, quoteError } = useCartProducts();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [addr, setAddr] = useState<Address>(emptyAddress);
  const [saved, setSaved] = useState<Address[]>([]);
  const [chosen, setChosen] = useState<number | "new">("new");
  const [saveAddr, setSaveAddr] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [stage, setStage] = useState<"idle" | "creating" | "paying" | "verifying">("idle");
  const [payErr, setPayErr] = useState<string | null>(null);
  const [pending, setPending] = useState<CreatedOrder | null>(null);

  useEffect(() => {
    if (!user) return;
    setEmail(user.email);
    setPhone(user.phone ?? "");
    api
      .get<Address[]>("/account/addresses")
      .then((a) => {
        setSaved(a);
        const def = a.find((x) => x.is_default) ?? a[0];
        if (def?.id) setChosen(def.id);
      })
      .catch(() => undefined);
  }, [user]);

  const shipping: Address = chosen === "new" ? addr : saved.find((a) => a.id === chosen) ?? addr;

  async function pay(order: CreatedOrder) {
    setStage("paying");
    setPayErr(null);
    const outcome = await openRazorpay(order.razorpay, `Order ${order.order_number}`).catch((e: Error) => ({ kind: "failed" as const, reason: e.message }));
    if (outcome.kind === "success") {
      setStage("verifying");
      try {
        await api.post("/checkout/verify", outcome.data);
        sessionStorage.setItem(GUEST_ORDER_KEY, JSON.stringify({ order_number: order.order_number, email }));
        cart.clear();
        navigate(`/order/${order.order_number}/confirmation`, { replace: true });
      } catch (e) {
        setStage("idle");
        setPayErr(e instanceof ApiError ? e.message : "We couldn't confirm the payment. Contact us with your order number.");
      }
      return;
    }
    setStage("idle");
    if (outcome.kind === "failed") {
      void api.post("/checkout/payment-failed", { razorpay_order_id: order.razorpay.order_id, reason: outcome.reason });
      setPayErr(`Payment failed: ${outcome.reason}. No money was taken for this attempt. You can try again.`);
    } else {
      setPayErr("Payment window closed before payment finished. Your order is saved, so you can pay now.");
    }
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!EMAIL_RE.test(email)) er.email = "Enter a valid email for your order updates.";
    if (!MOBILE_RE.test(phone)) er.contact_phone = "Enter a 10-digit Indian mobile number.";
    Object.assign(er, validateAddress(shipping));
    setErrors(er);
    if (Object.keys(er).length) {
      document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (pending) return pay(pending);

    setStage("creating");
    setPayErr(null);
    try {
      const { id: _id, ...address } = shipping;
      void _id;
      const order = await api.post<CreatedOrder>("/checkout/orders", {
        lines: cart.lines,
        coupon_code: cart.couponCode,
        email,
        phone,
        address,
        save_address: !!user && chosen === "new" && saveAddr,
      });
      setPending(order);
      await pay(order);
    } catch (e) {
      setStage("idle");
      setPayErr(e instanceof ApiError ? e.message : "Couldn't place the order. Try again.");
      if (e instanceof ApiError && e.status === 409) toast(e.message, "error");
    }
  }

  if (!loading && cart.lines.length === 0) {
    return (
      <div className="container-x py-12">
        <Seo title="Checkout" noindex />
        <EmptyState
          icon={<ShoppingCart className="size-6" />}
          title="Nothing to check out"
          body="Your cart is empty. Add parts to your cart first."
          action={
            <Button asChild>
              <Link to="/shop">Browse products</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const paymentsOff = config && !config.payments_enabled;
  const busy = stage !== "idle";

  return (
    <div className="container-x py-8 md:py-10">
      <Seo title="Checkout" noindex />
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Cart", to: "/cart" }, { label: "Checkout" }]} />
      <h1 className="mt-5 flex items-center gap-3 text-3xl font-semibold">
        Checkout <Lock className="size-5 text-success" aria-label="Secure" />
      </h1>

      <form onSubmit={placeOrder} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <section className="card p-5 md:p-6">
            <h2 className="font-display text-lg font-semibold">Contact</h2>
            {!user && (
              <p className="mt-1 text-sm text-muted">
                Checking out as a guest. <Link to="/login?next=/checkout" className="text-accent hover:underline">Sign in</Link> to save addresses and see orders in your account.
              </p>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="co-email" label="Email" error={errors.email}>
                <input id="co-email" type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={!!errors.email} disabled={!!pending} />
              </Field>
              <Field id="co-phone" label="Mobile number" error={errors.contact_phone}>
                <input id="co-phone" inputMode="numeric" maxLength={10} className="field" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel-national" aria-invalid={!!errors.contact_phone} disabled={!!pending} />
              </Field>
            </div>
          </section>

          <section className="card p-5 md:p-6">
            <h2 className="font-display text-lg font-semibold">Shipping address</h2>
            {saved.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Saved addresses">
                {saved.map((a) => (
                  <label key={a.id} className={cn("card cursor-pointer p-4 transition-colors", chosen === a.id ? "border-primary bg-primary/5" : "hover:border-muted/50")}>
                    <input type="radio" name="addr" className="sr-only" checked={chosen === a.id} onChange={() => setChosen(a.id!)} disabled={!!pending} />
                    <span className="mb-1 block text-xs font-medium text-accent">{a.label}</span>
                    <AddressText a={a} />
                  </label>
                ))}
                <label className={cn("card flex cursor-pointer items-center justify-center p-4 text-sm", chosen === "new" ? "border-primary bg-primary/5" : "text-muted hover:border-muted/50")}>
                  <input type="radio" name="addr" className="sr-only" checked={chosen === "new"} onChange={() => setChosen("new")} disabled={!!pending} />
                  Use a new address
                </label>
              </div>
            )}
            {chosen === "new" && (
              <div className="mt-5">
                <fieldset disabled={!!pending}>
                  <AddressFields value={addr} onChange={setAddr} errors={errors} idPrefix="co" showLabel={!!user} />
                </fieldset>
                {user && (
                  <label className="mt-4 flex items-center gap-2 text-sm text-muted">
                    <input type="checkbox" checked={saveAddr} onChange={(e) => setSaveAddr(e.target.checked)} className="accent-[#D4AF37]" />
                    Save this address to my account
                  </label>
                )}
              </div>
            )}
          </section>

          <section className="card p-5 md:p-6">
            <h2 className="font-display text-lg font-semibold">Payment</h2>
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-primary/40 bg-primary/5 p-4">
              <CreditCard className="mt-0.5 size-5 text-accent" aria-hidden />
              <div className="text-sm">
                <p className="font-medium">Pay online with Razorpay</p>
                <p className="mt-1 text-muted">UPI, debit and credit cards, net banking and wallets. Your payment details go directly to Razorpay. SYN6 never sees or stores them.</p>
              </div>
            </div>
            {paymentsOff && (
              <p className="mt-4 flex gap-2 rounded-lg border border-warn/30 bg-warn/10 p-3 text-sm text-warn">
                <AlertTriangle className="size-4 shrink-0" aria-hidden />
                Online payment isn't connected yet. The store owner needs to add Razorpay test keys to the backend before orders can be paid.
              </p>
            )}
          </section>
        </div>

        <div className="space-y-4 lg:sticky lg:top-36 lg:self-start">
          <div className="card p-5">
            <h2 className="font-display text-base font-semibold">Items</h2>
            <ul className="mt-3 max-h-72 space-y-3 overflow-y-auto pr-1">
              {lines.map(({ product: p, qty }) => (
                <li key={p.slug} className="flex items-center gap-3">
                  <div className="relative">
                    <ProductVisual product={p} className="size-12 rounded-lg bg-bg-2" />
                    <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-line text-[0.7rem]">{qty}</span>
                  </div>
                  <span className="line-clamp-2 flex-1 text-sm">{p.name}</span>
                  <span className="text-sm">{inr(p.price * qty)}</span>
                </li>
              ))}
            </ul>
          </div>
          <OrderSummary totals={totals} couponCode={totals.coupon_code} freeAbove={config?.shipping.free_above}>
            {totals.problems.length > 0 && (
              <ul className="mt-4 space-y-1 text-sm text-danger">
                {totals.problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            {(payErr || quoteError) && (
              <p className="mt-4 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger" role="alert">
                {payErr ?? quoteError}
              </p>
            )}
            <Button size="lg" className="mt-5 w-full" loading={busy} disabled={busy || !!paymentsOff || totals.problems.length > 0 || totals.item_count === 0}>
              {stage === "creating" ? "Creating order" : stage === "paying" ? "Waiting for payment" : stage === "verifying" ? "Confirming payment" : pending ? `Pay ${inr(pending.total)}` : `Place order and pay ${inr(totals.total)}`}
            </Button>
            {pending && <p className="mt-2 text-center text-xs text-muted">Order {pending.order_number} is saved and waiting for payment.</p>}
          </OrderSummary>
        </div>
      </form>
    </div>
  );
}
