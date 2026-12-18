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

function stripeKeyMode(key: string) {
  if (key.startsWith("sk_test_") || key.startsWith("pk_test_")) return "test" as const;
  if (key.startsWith("sk_live_") || key.startsWith("pk_live_")) return "live" as const;
  return null;
}

/** A test secret cannot be paired with a live publishable key, or the reverse. */
export function stripeModeMismatch() {
  const secret = stripeKeyMode(stripeSecretKey());
  const publishable = stripeKeyMode(stripePublishableKey());
  if (!secret || !publishable || secret === publishable) return null;
  return `Stripe keys do not match. The secret key is ${secret} and the publishable key is ${publishable}.`;
}

/** Card checkout is available only when both keys are set and they use the same mode. The webhook secret is checked separately. */
export function paymentsConfigured() {
  return Boolean(stripeSecretKey() && stripePublishableKey() && !stripeModeMismatch());
}

export function siteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (configured || "https://www.boostersforyou.com").replace(/\/$/, "");
}

let stripeClient: Stripe | null = null;

export function stripe() {
  const mismatch = stripeModeMismatch();
  if (mismatch) throw new Error(mismatch);
  const key = stripeSecretKey();
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set.");
  if (!stripeClient) stripeClient = new Stripe(key);
  return stripeClient;
}
