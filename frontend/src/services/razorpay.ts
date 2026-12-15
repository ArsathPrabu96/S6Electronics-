/** Loads Razorpay Checkout and opens it for a server-created order. */
const SRC = "https://checkout.razorpay.com/v1/checkout.js";

type RazorpaySuccess = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RazorpayParams {
  key_id: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  prefill: { name: string; email: string; contact: string };
}

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (ev: string, cb: (r: { error: { description: string } }) => void) => void };
  }
}

let loading: Promise<void> | null = null;

export function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        loading = null;
        reject(new Error("Couldn't load the payment window. Check your connection and try again."));
      };
      document.body.appendChild(s);
    });
  }
  return loading;
}

export type PayOutcome = { kind: "success"; data: RazorpaySuccess } | { kind: "dismissed" } | { kind: "failed"; reason: string };

export async function openRazorpay(p: RazorpayParams, description: string): Promise<PayOutcome> {
  await loadRazorpay();
  return new Promise((resolve) => {
    let settled = false;
    const done = (o: PayOutcome) => {
      if (!settled) {
        settled = true;
        resolve(o);
      }
    };
    const rzp = new window.Razorpay!({
      key: p.key_id,
      order_id: p.order_id,
      amount: p.amount,
      currency: p.currency,
      name: p.name,
      description,
      prefill: p.prefill,
      theme: { color: "#D4AF37" },
      handler: (data: RazorpaySuccess) => done({ kind: "success", data }),
      modal: { ondismiss: () => done(lastFailure ? { kind: "failed", reason: lastFailure } : { kind: "dismissed" }) },
    });
    // Razorpay keeps its window open after a failed attempt so the customer can retry
    let lastFailure: string | null = null;
    rzp.on("payment.failed", (r) => {
      lastFailure = r.error.description;
    });
    rzp.open();
  });
}
