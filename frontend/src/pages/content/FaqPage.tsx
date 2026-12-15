import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Breadcrumbs } from "@/components/ui/misc";
import { Seo } from "@/components/seo/Seo";
import { cn } from "@/lib/utils";

const FAQ: { group: string; items: [string, string][] }[] = [
  {
    group: "Orders and payment",
    items: [
      ["Which payment methods do you accept?", "UPI, debit and credit cards, net banking and wallets supported by Razorpay. Payments are processed by Razorpay; we never see or store your card details."],
      ["Do prices include GST?", "Yes. Prices shown include GST. Your invoice shows the GST amount separately."],
      ["My payment went through but the order shows pending. What now?", "We confirm payment with Razorpay before marking an order paid. This usually takes a few seconds. If it stays pending for more than an hour, contact us with your order number and we'll check it. If a payment fails after money is deducted, your bank normally reverses it automatically."],
      ["Can I order in bulk for a college lab or startup?", "Yes. Use the contact form and choose 'Bulk or institutional order' with the parts and quantities you need."],
    ],
  },
  {
    group: "Shipping",
    items: [
      ["How much is shipping?", "Shipping is free on orders above ₹999 after discounts. Below that, a flat shipping fee is shown in your cart before you pay."],
      ["How do I track my order?", "Once your order ships, the tracking number appears in My Orders. You can also use the Track order page with your order number and email."],
    ],
  },
  {
    group: "Products and returns",
    items: [
      ["Are the technical specifications accurate?", "Specifications come from manufacturer datasheets. Low-cost modules from different production runs can vary, so check the datasheet before designing around a limit, and ask us if anything is unclear."],
      ["A part arrived faulty. What should I do?", "Contact us within 7 days of delivery with your order number and a photo or short video of the issue. See the returns policy for details."],
      ["Do you provide datasheets?", "Where available, the datasheet is linked on the product page. If it isn't, contact us and we'll send the manufacturer's PDF."],
    ],
  },
];

export default function FaqPage() {
  const [open, setOpen] = useState<string | null>(FAQ[0].items[0][0]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.flatMap((g) => g.items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } }))),
  };
  return (
    <div className="container-x py-8 md:py-10">
      <Seo title="Frequently asked questions" description="Answers about payment, GST, shipping, order tracking, technical specifications and returns at SYN6 Electronics." jsonLd={jsonLd} />
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "FAQ" }]} />
      <div className="mx-auto mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold md:text-4xl">Frequently asked questions</h1>
        <p className="mt-3 text-muted">
          Can't find your answer? <Link to="/contact" className="text-accent hover:underline">Contact us</Link>.
        </p>
        {FAQ.map((g) => (
          <section key={g.group} className="mt-10">
            <h2 className="text-xl font-semibold">{g.group}</h2>
            <ul className="mt-4 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-card">
              {g.items.map(([q, a]) => {
                const isOpen = open === q;
                return (
                  <li key={q}>
                    <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : q)}>
                      <span className="font-medium">{q}</span>
                      <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform", isOpen && "rotate-180 text-accent")} aria-hidden />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <p className="px-5 pb-5 text-sm leading-relaxed text-muted">{a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
