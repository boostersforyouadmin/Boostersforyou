import { connection } from "next/server";

import { handleStripeEvent } from "@/lib/stripe-webhook";
import { paymentsConfigured, stripe, stripeWebhookSecret } from "@/lib/stripe";

export async function POST(request: Request) {
  await connection();
  const secret = stripeWebhookSecret();
  if (!secret || !paymentsConfigured()) return Response.json({ error: "Payments coming soon" }, { status: 503 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing Stripe signature." }, { status: 400 });
  const raw = await request.text();
  let event;
  try {
    event = stripe().webhooks.constructEvent(raw, signature, secret);
  } catch {
    return Response.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }
  await handleStripeEvent(event);
  return Response.json({ received: true });
}
