import Stripe from "stripe";

export function stripeSecretKey() {
  return process.env.STRIPE_SECRET_KEY?.trim() || "";
}

export function stripePublishableKey() {
  return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() || "";
}

export function stripeWebhookSecret() {
  return process.env.STRIPE_WEBHOOK_SECRET?.trim() || "";
}

/** Card checkout is available only when both keys are set. The webhook secret is checked separately. */
export function paymentsConfigured() {
  return Boolean(stripeSecretKey() && stripePublishableKey());
}

export function siteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (configured || "https://www.boostersforyou.com").replace(/\/$/, "");
}

let stripeClient: Stripe | null = null;

export function stripe() {
  const key = stripeSecretKey();
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set.");
  if (!stripeClient) stripeClient = new Stripe(key);
  return stripeClient;
}
