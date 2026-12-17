import { connection } from "next/server";

import {
  applyToSell,
  coachingSellerStatus,
  deleteCoachingListing,
  isAdminEmail,
  listApplications,
  listCoachingListings,
  addCoachingTip,
  saveCoachingListing,
  setCoachingListingPaused,
  updateCoachingOrder,
} from "@/lib/marketplace-store";
import type { ListingSpec } from "@/lib/game-schemas";
import { requireActor, requireAdmin, sessionActor } from "@/lib/session-actor";
import { processDuePayouts, startListingCheckout } from "@/lib/stripe-checkout";
import { mutateStore } from "@/lib/marketplace-db";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const view = url.searchParams.get("view");
  const orderId = url.searchParams.get("order");
  const actor = await sessionActor();
  const email = actor?.email ?? "";
  if (orderId) {
    const order = await mutateStore((store) => (store.coachingOrders ?? []).find((item) => item.id === orderId || item.orderId === orderId) ?? null);
    if (!order || (email && (email === order.sellerEmail || isAdminEmail(email)))) return Response.json({ order });
    const { feeRate, feeUsd, netUsd, ...buyer } = order;
    void feeRate;
    void feeUsd;
    void netUsd;
    return Response.json({ order: buyer });
  }
  if (view === "seller") {
    if (!actor) return Response.json({ error: "Sign in required." }, { status: 401 });
    return Response.json(await coachingSellerStatus(email));
  }
  if (view === "admin") {
    const admin = await requireAdmin();
    if (!admin.ok) return Response.json({ error: admin.error }, { status: admin.status });
    if (!isAdminEmail(admin.user.email)) return Response.json({ error: "Admin only." }, { status: 403 });
    const applications = (await listApplications()).filter((item) => (item.desk ?? "currency") === "coaching");
    return Response.json({ applications });
  }
  return Response.json({ listings: await listCoachingListings(url.searchParams.get("game") ?? undefined) });
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const actor = await requireActor();
  if (!actor.ok) return Response.json({ error: actor.error }, { status: actor.status });
  const email = actor.user.email;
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
      description: text(body.description),
      region: text(body.region),
      language: text(body.language),
      rank: text(body.rank),
      availability: text(body.availability),
      screenshots: Array.isArray(body.screenshots) ? body.screenshots.filter((item): item is string => typeof item === "string") : [],
      privateNote: text(body.privateNote),
      spec: body.spec && typeof body.spec === "object" ? (body.spec as ListingSpec) : undefined,
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ listing: result.listing });
  }

  if (action === "pause-listing") {
    const result = await setCoachingListingPaused(email, text(body.id), Boolean(body.paused));
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ listing: result.listing });
  }

  if (action === "delete-listing") {
    const result = await deleteCoachingListing(email, text(body.id));
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ ok: true });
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
