import type { Metadata } from "next";

import { AUTO_RELEASE_HOURS, BUYER_FEES, PAYOUT, feePercent, keepPercent } from "@/lib/marketplace-config";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of Service for Boostersforyou.",
};

export default function TermsPage() {
  const sellerKeep = keepPercent(PAYOUT.seller.keep);
  const sellerTop = keepPercent(PAYOUT.seller.topKeep);
  const fee = feePercent(PAYOUT.seller.keep);
  const feeTop = feePercent(PAYOUT.seller.topKeep);
  const card = BUYER_FEES.payments.card;
  const amex = BUYER_FEES.payments.amex;
  const apple = BUYER_FEES.payments.apple_pay;
  const google = BUYER_FEES.payments.google_pay;

  return (
    <article className="mx-auto w-full max-w-3xl px-5 py-16 text-sm leading-7 text-[#c5ced6]">
      <p className="font-mono text-[0.68rem] tracking-[0.18em] text-[#22d3ee] uppercase">Legal</p>
      <h1 className="mt-3 font-heading text-4xl font-medium tracking-tight text-white">Terms of Service</h1>
      <p className="mt-4">These terms govern use of Boostersforyou, operated by the Boostersforyou team. By creating an account, listing an offer, or paying for an order, you agree to them.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">1. The marketplace</h2>
      <p className="mt-2">Boostersforyou is a marketplace. Independent sellers list boosting, accounts, currency, and coaching. The site provides the listing pages, checkout, and payment hold. A seller is not an employee of the site. Buyers contract with the seller for the listed service, and with the site for the checkout fees described below.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">2. Accounts</h2>
      <p className="mt-2">You must give a real email and keep your password private. You are responsible for orders placed from your account. We may suspend an account that is used for fraud, chargebacks, harassment, or stolen goods.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">3. Orders and delivery</h2>
      <p className="mt-2">An order starts when Stripe confirms the payment. The seller then performs the listed service. Funds stay with the platform until you confirm delivery, or until {AUTO_RELEASE_HOURS} hours after the seller marks the order delivered if you do not respond. After that, the seller’s share is transferred to their connected account.</p>
      <p className="mt-2">Do not send a game password in a public form. Share login details only through the order, and only when the service requires it.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">4. Buyer fees</h2>
      <p className="mt-2">The price on a listing is the subtotal. Checkout adds:</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>An order handling fee of {Math.round(BUYER_FEES.handling.rate * 100)}% of the subtotal, with a minimum of ${BUYER_FEES.handling.minimumUsd.toFixed(2)}. {BUYER_FEES.handling.note}</li>
        <li>A payment-method fee: card {Math.round(card.rate * 10000) / 100}%, Amex {Math.round(amex.rate * 10000) / 100}% plus ${amex.fixedUsd.toFixed(2)}, Apple Pay {Math.round(apple.rate * 10000) / 100}% plus ${apple.fixedUsd.toFixed(2)}, Google Pay {Math.round(google.rate * 10000) / 100}% plus ${google.fixedUsd.toFixed(2)}.</li>
      </ul>
      <p className="mt-2">Tips are optional. A tip is added after those fees and is paid in full to the seller. Seller earnings are calculated from the subtotal only.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">5. Seller fees</h2>
      <p className="mt-2">Sellers set their own prices. The site fee is {fee}% of a completed order, so the seller keeps {sellerKeep}%. After {PAYOUT.seller.topMinSales} completed sales in a category and a {keepPercent(PAYOUT.seller.topMinPositive)}% or better positive rating, the fee drops to {feeTop}% and the seller keeps {sellerTop}%. There is no fee to post a listing. Tips are not charged a site fee. Payment stays with the site until the buyer confirms delivery, or for {AUTO_RELEASE_HOURS} hours after the seller marks it delivered.</p>
      <p className="mt-2">A seller cannot receive paid orders until Stripe reports that charges and payouts are both enabled on their connected account. Withdrawals follow the clearing rules in the seller agreement: {PAYOUT.withdraw.minCompletedOrders} completed orders, an account at least {PAYOUT.withdraw.minAccountAgeDays} days old, and {PAYOUT.withdraw.clearingDays} days after completion before a weekly payout.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">6. Refunds and disputes</h2>
      <p className="mt-2">Before the seller is paid, an admin can refund the card charge. Once an order is verified, a refund returns the subtotal and the payment-method fee. The handling fee is not refunded. If you open a card dispute, the order is flagged and the seller is not paid while it is open.</p>
      <p className="mt-2">Cancel before work starts and the unfinished service can be refunded under this section. If work has started and cannot be finished, the unfinished portion of the subtotal is what can be returned.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">7. Game rules</h2>
      <p className="mt-2">Boosting, account trading, and sharing a login can breach a game publisher’s terms. That can lead to a suspension, a rank reset, or a ban. You accept that risk. The site does not control publisher enforcement and is not affiliated with or endorsed by those publishers. Game names belong to their owners.</p>
      <p className="mt-2">Sellers must play by hand. Cheats, bots, stolen accounts, and off-site payment are prohibited.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">8. Quotes</h2>
      <p className="mt-2">A quote request is not an order. Work starts only after you accept a written price and checkout succeeds. Catalogue figures are starting guides. A seller’s listing price is the subtotal for that offer.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">9. Liability</h2>
      <p className="mt-2">The site is provided as a marketplace. To the extent the law allows, the Boostersforyou team is not liable for publisher penalties, lost ranks, or indirect losses. Nothing in these terms limits liability that cannot legally be limited.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">10. Changes</h2>
      <p className="mt-2">We may update these terms. The version on this page applies to new orders. An order already paid follows the terms in force when it was paid.</p>
    </article>
  );
}
