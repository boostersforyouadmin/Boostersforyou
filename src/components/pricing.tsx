import Link from "next/link";

import { SectionHeading } from "@/components/section-heading";
import { AUTO_RELEASE_HOURS, BUYER_FEES, PAYOUT, feePercent, keepPercent } from "@/lib/marketplace-config";
import { games } from "@/lib/catalog";
import { Price } from "@/components/price";

export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-20 border-y border-white/8 bg-white/2 py-20">
      <div className="mx-auto w-full max-w-6xl px-5">
        <SectionHeading eyebrow="Pricing" title="Typical starting rates.">
          These are starting guides for catalogue services. A seller’s listing price is the subtotal, and checkout adds the handling fee and the payment-method fee.
        </SectionHeading>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-border shadow-sm">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">
              Typical starting rates by game.
            </caption>
            <thead className="bg-white/4 text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Game
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Service
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  From
                </th>
              </tr>
            </thead>
            <tbody>
              {games.map((game) => {
                const lead = game.services[0];
                return (
                  <tr key={game.slug} className="border-t border-white/8">
                    <th scope="row" className="px-4 py-4 font-medium text-foreground">
                      <Link href={`/games/${game.slug}`} className="hover:text-primary">
                        {game.name}
                      </Link>
                    </th>
                    <td className="px-4 py-4 text-muted-foreground">{lead.name}</td>
                    <td className="px-4 py-4">
                      <span className="font-medium text-foreground">
                        <Price aud={lead.exampleFromAud} />
                      </span>{" "}
                      <span className="text-muted-foreground">{lead.unit}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Higher ranks cost more than the starting rate. Checkout adds a {Math.round(BUYER_FEES.handling.rate * 100)}% handling fee (minimum ${BUYER_FEES.handling.minimumUsd.toFixed(2)}) and the payment-method fee: card {Math.round(BUYER_FEES.payments.card.rate * 10000) / 100}%, Amex {Math.round(BUYER_FEES.payments.amex.rate * 10000) / 100}% + ${BUYER_FEES.payments.amex.fixedUsd.toFixed(2)}, Apple Pay and Google Pay {Math.round(BUYER_FEES.payments.apple_pay.rate * 10000) / 100}% + ${BUYER_FEES.payments.apple_pay.fixedUsd.toFixed(2)}. Sellers keep {keepPercent(PAYOUT.seller.keep)}%, or {keepPercent(PAYOUT.seller.topKeep)}% after {PAYOUT.seller.topMinSales} completed sales in a category and a {keepPercent(PAYOUT.seller.topMinPositive)}%+ rating. Tips go entirely to the seller. Boosting, currency, and coaching stay held until you confirm delivery, or for {AUTO_RELEASE_HOURS} hours after it is marked delivered. Account sales stay pending for 7 days after you confirm delivery.
        </p>
      </div>
    </section>
  );
}
