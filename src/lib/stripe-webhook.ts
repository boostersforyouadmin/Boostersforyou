import type Stripe from "stripe";

import { expirePendingCheckout, markStripeDisputed, markStripePaid, markStripeRefunded } from "@/lib/marketplace-store";
import { claimStripeEvent, readSellerConnectByAccount, releaseStripeEvent, saveSellerConnect } from "@/lib/seller-connect";
import { processDuePayouts } from "@/lib/stripe-checkout";

function intentId(value: string | { id: string } | null | undefined) {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

/** Applies one verified Stripe event. A repeated event id is ignored. A thrown error releases the id so Stripe can retry. */
export async function handleStripeEvent(event: Stripe.Event) {
  const claimed = await claimStripeEvent(event.id, event.type);
  if (!claimed) return;
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.payment_status !== "paid") break;
        const paymentIntentId = intentId(session.payment_intent);
        if (!paymentIntentId) break;
        await markStripePaid({ sessionId: session.id, orderId: session.metadata?.orderId }, paymentIntentId, null);
        break;
      }
      case "payment_intent.succeeded": {
        const intent = event.data.object as Stripe.PaymentIntent;
        const charge = intentId(intent.latest_charge);
        await markStripePaid({ paymentIntentId: intent.id, orderId: intent.metadata?.orderId }, intent.id, charge);
        break;
      }
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        await expirePendingCheckout({ sessionId: session.id, orderId: session.metadata?.orderId });
        break;
      }
      case "payment_intent.payment_failed": {
        const intent = event.data.object as Stripe.PaymentIntent;
        await expirePendingCheckout({ paymentIntentId: intent.id, orderId: intent.metadata?.orderId });
        break;
      }
      case "account.updated": {
        const account = event.data.object as Stripe.Account;
        const match = await readSellerConnectByAccount(account.id);
        if (match) {
          await saveSellerConnect({
            email: match.email,
            stripeAccountId: account.id,
            chargesEnabled: Boolean(account.charges_enabled),
            payoutsEnabled: Boolean(account.payouts_enabled),
            detailsSubmitted: Boolean(account.details_submitted),
          });
        }
        break;
      }
      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const paymentIntentId = intentId(charge.payment_intent);
        if (paymentIntentId) await markStripeRefunded(paymentIntentId);
        break;
      }
      case "charge.dispute.created": {
        const dispute = event.data.object as Stripe.Dispute;
        const paymentIntentId = intentId(dispute.payment_intent);
        if (paymentIntentId) await markStripeDisputed(paymentIntentId);
        break;
      }
      default:
        break;
    }
    await processDuePayouts();
  } catch (error) {
    await releaseStripeEvent(event.id);
    throw error;
  }
}
