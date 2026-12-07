import type { Metadata } from "next";

import { PlaceholderNote } from "@/components/placeholder-note";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of Service for Boostersforyou.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-5 py-16">
      <p className="font-mono text-[0.68rem] tracking-[0.18em] text-primary uppercase">Legal</p>
      <h1 className="mt-3 font-heading text-4xl font-medium tracking-tight">Terms of Service</h1>
      <div className="mt-6">
        <PlaceholderNote>
          Placeholder policy for the layout. Have a lawyer review a real set of
          terms before any order is taken or any payment is collected.
        </PlaceholderNote>
      </div>
      <div className="mt-8 space-y-6 text-sm leading-7 text-muted-foreground">
        <p>
          Boostersforyou is operated by the Boostersforyou team. This page
          is sample wording so the footer has somewhere to land. It is not the
          contract. Refunds, where they apply, follow applicable consumer laws.
          Once an order is verified, a refund returns the service subtotal and
          the payment-method fee. The order handling fee is not refunded.
        </p>
        <p>
          A future agreement should cover what is being bought, when a refund
          is due, what happens if a publisher acts against an account, and the
          fact that boosting and account sharing are against most games’ rules.
          The customer keeps that risk.
        </p>
        <p>
          Prices on the website are placeholders. Only a written quote
          that you accept is a price. This demo takes no payment and stores no
          enquiry.
        </p>
        <p>
          Game names belong to their owners. Boostersforyou is not affiliated
          with or endorsed by those publishers.
        </p>
      </div>
    </article>
  );
}
