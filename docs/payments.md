# Payments

Stripe runs in test mode until live keys are set. If `STRIPE_SECRET_KEY` or `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is missing, the site keeps working and checkout shows "Payments coming soon". Do not commit keys.

## Environment variables

| Name | Where |
| --- | --- |
| `STRIPE_SECRET_KEY` | Server only. Stripe secret key (`sk_test_...` first). |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Browser. Publishable key (`pk_test_...`). |
| `STRIPE_WEBHOOK_SECRET` | Server only. Signing secret for the webhook endpoint (`whsec_...`). |
| `CURRENCY_PAYMENTS_ENABLED` | Default `false`. Currency listings show "Checkout coming soon" until this is `true`. |
| `ACCOUNTS_PAYMENTS_ENABLED` | Default `true`. Set to `false` to show "Checkout coming soon" on account listings. |

Also set `NEXT_PUBLIC_SITE_URL` to `https://www.boostersforyou.com` so Connect return links and Checkout redirects land on the live site.

## Webhook

Register this URL in the Stripe Dashboard (test mode first):

`https://www.boostersforyou.com/api/stripe/webhook`

Subscribe to these events:

- `checkout.session.completed`
- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `account.updated`
- `charge.refunded`
- `charge.dispute.created`

The route checks the `Stripe-Signature` header. A repeated event id is ignored. If handling fails, the id is released so Stripe can retry.

## How money moves

Buyers pay with Stripe Checkout. The charge stays on the platform. The amount is the subtotal, the 2% handling fee (minimum $0.50), the payment-method surcharge, and any tip. Those lines are the same numbers shown before redirect.

After the buyer confirms delivery, or after the 24 hour hold, the seller's share is transferred to their Express account. The seller keeps 92% of the subtotal, or 96% after 100 completed sales and a 90% rating. Tips transfer in full. Handling and payment fees stay with the site.

A seller cannot receive an order until `charges_enabled` and `payouts_enabled` are both true. They start that from **Set up payouts** on the seller desk. Stripe sends them back to `/seller/payouts/return`, or to `/seller/payouts/refresh` if the link expires.

An admin can refund from `/admin/sellers` before the transfer. `charge.dispute.created` marks the order disputed so it is not transferred.
