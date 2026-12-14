import { connection } from "next/server";

import {
  applyToSell,
  coachingSellerStatus,
  isAdminEmail,
  listApplications,
  listCoachingListings,
  addCoachingTip,
  saveCoachingListing,
  updateCoachingOrder,
} from "@/lib/marketplace-store";
import { processDuePayouts, startListingCheckout } from "@/lib/stripe-checkout";
import { mutateStore } from "@/lib/marketplace-db";

function emailOf(request: Request, body?: { email?: string }) {
  return (request.headers.get("x-bfy-email") || body?.email || "").trim().toLowerCase();
}

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const view = url.searchParams.get("view");
  const orderId = url.searchParams.get("order");
  const email = emailOf(request);
  if (orderId) {
    const order = await mutateStore((store) => (store.coachingOrders ?? []).find((item) => item.id === orderId || item.orderId === orderId) ?? null);
    if (!order || (email && (email === order.sellerEmail || isAdminEmail(email)))) return Response.json({ order });
    const { feeRate, feeUsd, netUsd, ...buyer } = order;
    void feeRate;
    void feeUsd;
    void netUsd;
    return Response.json({ order: buyer });
  }
  if (view === "seller") return Response.json(await coachingSellerStatus(email));
  if (view === "admin") {
    if (!isAdminEmail(email)) return Response.json({ error: "Admin only." }, { status: 403 });
    const applications = (await listApplications()).filter((item) => (item.desk ?? "currency") === "coaching");
    return Response.json({ applications });
  }
  return Response.json({ listings: await listCoachingListings(url.searchParams.get("game") ?? undefined) });
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = emailOf(request, { email: typeof body.email === "string" ? body.email : "" });
  const action = typeof body.action === "string" ? body.action : "";
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const num = (value: unknown) => (typeof value === "number" ? value : Number(value));

  if (action === "apply") {
    const name = text(body.name);
    const discord = text(body.discord);
    const games = text(body.games);
    const experience = text(body.experience);
    if (!email || name.length < 2 || discord.length < 2 || games.length < 2 || experience.length < 2) {
      return Response.json({ error: "Fill in name, Discord, games, and experience." }, { status: 400 });
    }
    const result = await applyToSell({ email, name, discord, games, experience, desk: "coaching" });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ application: result.application });
  }

  if (action === "save-listing") {
    const result = await saveCoachingListing(email, {
      id: text(body.id) || undefined,
      gameSlug: text(body.gameSlug),
      title: text(body.title),
      priceUsd: num(body.priceUsd),
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ listing: result.listing });
  }

  if (action === "book") {
    const result = await startListingCheckout({
      kind: "coaching",
      buyerEmail: email,
      buyerName: text(body.buyerName) || email,
      listingId: text(body.listingId),
      tipUsd: body.tipUsd === undefined || body.tipUsd === "" ? undefined : num(body.tipUsd),
      method: body.method,
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ url: result.url });
  }

  if (action === "tip") {
    const result = await addCoachingTip(text(body.id), email, num(body.tipUsd));
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ order: result.order });
  }

  if (action === "sent" || action === "confirm" || action === "dispute") {
    const result = await updateCoachingOrder(text(body.id), email, action);
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    if ("payout" in result && result.payout) await processDuePayouts();
    return Response.json({ order: result.order });
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}
