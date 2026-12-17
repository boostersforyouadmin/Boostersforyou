import { connection } from "next/server";

import { requireActor } from "@/lib/session-actor";
import { methodOf, startCartCheckout, startListingCheckout, type CheckoutKind } from "@/lib/stripe-checkout";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function num(value: unknown) {
  return typeof value === "number" ? value : Number(value);
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: actor.status });
  const email = actor.user.email;
  const kind = text(body.kind);
  if (kind === "cart") {
    const result = await startCartCheckout({
      buyerEmail: email,
      buyerName: text(body.buyerName) || email,
      summary: text(body.summary) || "Boostersforyou order",
      subtotalUsd: num(body.subtotalUsd),
      tipUsd: body.tipUsd === undefined || body.tipUsd === "" ? 0 : num(body.tipUsd),
      method: methodOf(body.method),
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ url: result.url });
  }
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
  });
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ url: result.url });
}
