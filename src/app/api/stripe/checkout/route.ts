import { connection } from "next/server";

import { isCartPriceRef, type CartPriceRef } from "@/lib/cart-ref";
import { requireActor } from "@/lib/session-actor";
import { methodOf, quoteCartCheckout, startCartCheckout, startListingCheckout, type CheckoutKind } from "@/lib/stripe-checkout";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function num(value: unknown) {
  return typeof value === "number" ? value : Number(value);
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const kind = text(body.kind);
  if (kind === "cart") {
    const items = Array.isArray(body.items) ? body.items.filter(isCartPriceRef) : [];
    if (!Array.isArray(body.items) || items.length !== body.items.length) return Response.json({ error: "That cart item is not available." }, { status: 400 });
    const tipUsd = body.tipUsd === undefined || body.tipUsd === "" ? 0 : num(body.tipUsd);
    if (body.quoteOnly === true) {
      const quote = await quoteCartCheckout({ items: items as CartPriceRef[], tipUsd, method: body.method });
      if (!quote.ok) return Response.json({ error: quote.error }, { status: 400 });
      return Response.json({ quote: quote.quote, lines: quote.lines });
    }
    const actor = await requireActor();
    if (!actor.ok) return Response.json({ error: actor.error }, { status: actor.status });
    const result = await startCartCheckout({
      buyerEmail: actor.user.email,
      buyerName: text(body.buyerName) || actor.user.name || actor.user.email,
      items: items as CartPriceRef[],
      tipUsd,
      method: methodOf(body.method),
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ url: result.url });
  }
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: actor.status });
  const email = actor.user.email;
  if (kind !== "boosting" && kind !== "coaching" && kind !== "currency" && kind !== "accounts") {
    return Response.json({ error: "Unknown checkout." }, { status: 400 });
  }
  const result = await startListingCheckout({
    kind: kind as CheckoutKind,
    buyerEmail: email,
    buyerName: text(body.buyerName) || email,
    listingId: text(body.listingId),
    amount: body.amount === undefined ? undefined : num(body.amount),
    tipUsd: body.tipUsd === undefined || body.tipUsd === "" ? undefined : num(body.tipUsd),
    method: body.method,
    currentRank: text(body.currentRank) || undefined,
    desiredRank: text(body.desiredRank) || undefined,
    currentRp: body.currentRp === undefined ? undefined : num(body.currentRp),
    desiredRp: body.desiredRp === undefined ? undefined : num(body.desiredRp),
    rankMode: body.rankMode === "rp" ? "rp" : body.rankMode === "rank" ? "rank" : undefined,
    optionId: text(body.optionId) || undefined,
    quantity: body.quantity === undefined ? undefined : num(body.quantity),
    preferredTime: text(body.preferredTime) || undefined,
    answers: body.answers && typeof body.answers === "object" ? (body.answers as Record<string, string>) : undefined,
  });
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ url: result.url });
}
