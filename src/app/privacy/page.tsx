import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for Boostersforyou.",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-5 py-16 text-sm leading-7 text-[#c5ced6]">
      <p className="font-mono text-[0.68rem] tracking-[0.18em] text-[#c4b5fd] uppercase">Legal</p>
      <h1 className="mt-3 font-heading text-4xl font-medium tracking-tight text-white">Privacy Policy</h1>
      <p className="mt-4">This policy explains what the Boostersforyou team collects when you use the marketplace, why we keep it, and the choices you have. The team is responsible for this site.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">1. Account data</h2>
      <p className="mt-2">When you create an account we store your name, email, and a hashed password. If you sign in with Google or Discord, we store the name and email those services share and the provider you used. We do not store the password from those services. A session cookie keeps you signed in. The cookie is HTTP-only and is removed when you sign out or when it expires.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">2. Orders and sellers</h2>
      <p className="mt-2">Checkout is the listing subtotal, a 2% handling fee with a $0.50 minimum, and a payment-method fee (card 3.99%, Amex 3.49% + $0.30, Apple Pay and Google Pay 4.49% + $0.10). Tips are paid in full to the seller. The seller keeps 92%, or 96% after 100 completed sales in a category and a 90%+ rating. Orders store the buyer and seller emails, the listing, the price, fees, any tip, and the payment status. Sellers who set up payouts have a Stripe connected-account id and the charges and payouts flags Stripe reports. We use this to take payment, hold boosting, currency, and coaching funds until delivery is confirmed or for 24 hours after delivery, hold account sales for 7 days after confirmation, transfer the seller’s share, and handle refunds and disputes.</p>
      <p className="mt-2">Card numbers are entered on Stripe Checkout. We do not store full card numbers on this site.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">3. Quote requests</h2>
      <p className="mt-2">The contact form saves your name, email, optional Discord name, game, service, current rank, goal, server, mode, and notes. Staff with an admin account can read those requests and mark them read or closed. If a mail provider is configured, we may also email the same details to the desk. The save still succeeds if email is not configured. Do not put a game password in that form.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">4. Game credentials</h2>
      <p className="mt-2">Some orders need a login. Share it only inside the order, and only for the work you bought. Sellers may use it to finish that order and must not change your email, password, or recovery options. We do not ask for a password on the public quote form.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">5. Presence and chat</h2>
      <p className="mt-2">A signed-in seller’s browser sends a heartbeat while the tab is visible so buyers can see Online, Away, or Offline. Signed-out visitors are not tracked that way. Site chat, when enabled, is provided by Crisp and follows Crisp’s own terms.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">6. How long we keep it</h2>
      <p className="mt-2">Account and order records are kept while the account is open and for as long as we need them for payments, disputes, and fraud checks. You can ask us to delete an account that has no open order or unpaid dispute. Quote requests are kept until they are closed and no longer needed to answer you.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">7. Who can see it</h2>
      <p className="mt-2">Buyers see their own orders. Sellers see orders placed with them, without the site’s internal fee breakdown shown to buyers. Admins can review seller applications, refunds before transfer, and quote requests. Stripe processes the card payment and seller payout. We do not sell personal information.</p>

      <h2 className="mt-8 text-xl font-extrabold text-white">8. Your requests</h2>
      <p className="mt-2">You can ask for a copy of the account data we hold, a correction, or deletion, using the contact form. We will respond to that request. Some records must stay while a payment, refund, or dispute is unfinished.</p>
    </article>
  );
}
