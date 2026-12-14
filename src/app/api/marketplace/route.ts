import { connection } from "next/server";

import { notifyDiscordSellerApplication } from "@/lib/discord-order";
import {
  applyToSell,
  getBoostOrder,
  getMarketplaceOrder,
  registerSeller,
  saveAccountListing,
  setAccountListingPaused,
  isAdminEmail,
  listApplications,
  listPublicListings,
  addCurrencyTip,
  reviewApplication,
  saveBoostListing,
  saveListing,
  sellerStatus,
  setBoostListingPaused,
  setListingPaused,
  updateBoostOrder,
  updateOrder,
} from "@/lib/marketplace-store";
import { processDuePayouts, startListingCheckout } from "@/lib/stripe-checkout";

function emailOf(request: Request, body?: { email?: string }) {
  return (request.headers.get("x-bfy-email") || body?.email || "").trim().toLowerCase();
}

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const game = url.searchParams.get("game") ?? undefined;
  const orderId = url.searchParams.get("order");
  const view = url.searchParams.get("view");
  const email = emailOf(request);

  const boostOrderId = url.searchParams.get("boostOrder");
  if (boostOrderId) return Response.json({ order: await getBoostOrder(boostOrderId, email) });
  if (orderId) return Response.json({ order: await getMarketplaceOrder(orderId, email) });
  if (view === "seller") return Response.json(await sellerStatus(email));
  if (view === "admin") {
    if (!isAdminEmail(email)) return Response.json({ error: "Admin only." }, { status: 403 });
    return Response.json({ applications: await listApplications() });
  }
  return Response.json({ listings: await listPublicListings(game) });
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = emailOf(request, { email: typeof body.email === "string" ? body.email : "" });
  const action = typeof body.action === "string" ? body.action : "";
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const num = (value: unknown) => (typeof value === "number" ? value : Number(value));

  if (action === "register-seller") {
    if (!email) return Response.json({ error: "Sign in first." }, { status: 401 });
    if (body.agreed !== true) return Response.json({ error: "Agree to the seller agreement first." }, { status: 400 });
    const result = await registerSeller(email, text(body.name));
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ ok: true });
  }

  if (action === "apply") {
    const name = text(body.name);
    const discord = text(body.discord);
    const games = text(body.games);
    const experience = text(body.experience);
    if (!email || name.length < 2 || discord.length < 2 || games.length < 2 || experience.length < 2) {
      return Response.json({ error: "Fill in name, Discord, games, and experience." }, { status: 400 });
    }
    const result = await applyToSell({ email, name, discord, games, experience });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    await notifyDiscordSellerApplication({ name, discord, games });
    return Response.json({ application: result.application });
  }

  if (action === "review") {
    if (!isAdminEmail(email)) return Response.json({ error: "Admin only." }, { status: 403 });
    const status = body.status === "approved" || body.status === "rejected" ? body.status : null;
    if (!status || !text(body.id)) return Response.json({ error: "Choose approve or reject." }, { status: 400 });
    const result = await reviewApplication(text(body.id), status);
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ application: result.application });
  }

  if (action === "save-listing") {
    const result = await saveListing(email, {
      id: text(body.id) || undefined,
      gameSlug: text(body.gameSlug),
      server: text(body.server),
      faction: text(body.faction),
      rateUsd: num(body.rateUsd),
      stock: num(body.stock),
      minOrder: num(body.minOrder),
      deliveryMethod: text(body.deliveryMethod),
      deliveryTime: text(body.deliveryTime),
      paused: typeof body.paused === "boolean" ? body.paused : undefined,
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ listing: result.listing });
  }

  if (action === "save-account") {
    const result = await saveAccountListing(email, {
      id: text(body.id) || undefined,
      gameSlug: text(body.gameSlug),
      title: text(body.title),
      rank: text(body.rank),
      region: text(body.region),
      priceUsd: num(body.priceUsd),
      skins: text(body.skins),
      agents: text(body.agents),
      deliveryMethod: text(body.deliveryMethod),
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ listing: result.listing });
  }

  if (action === "pause-account") {
    const result = await setAccountListingPaused(email, text(body.id), Boolean(body.paused));
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ listing: result.listing });
  }

  if (action === "save-boost") {
    const result = await saveBoostListing(email, {
      id: text(body.id) || undefined,
      gameSlug: text(body.gameSlug),
      title: text(body.title),
      priceUsd: num(body.priceUsd),
      server: text(body.server),
      currentRank: text(body.currentRank),
      targetRank: text(body.targetRank),
      service: text(body.service),
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ listing: result.listing });
  }

  if (action === "pause-boost") {
    const result = await setBoostListingPaused(email, text(body.id), Boolean(body.paused));
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ listing: result.listing });
  }

  if (action === "buy-account") {
    const result = await startListingCheckout({
      kind: "accounts",
      buyerEmail: email,
      buyerName: text(body.buyerName) || email,
      listingId: text(body.listingId),
      tipUsd: body.tipUsd === undefined || body.tipUsd === "" ? undefined : num(body.tipUsd),
      method: body.method,
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ url: result.url });
  }

  if (action === "buy-boost") {
    const result = await startListingCheckout({
      kind: "boosting",
      buyerEmail: email,
      buyerName: text(body.buyerName) || email,
      listingId: text(body.listingId),
      tipUsd: body.tipUsd === undefined || body.tipUsd === "" ? undefined : num(body.tipUsd),
      method: body.method,
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ url: result.url });
  }

  if (action === "boost-sent" || action === "boost-confirm" || action === "boost-dispute") {
    const verb = action === "boost-sent" ? "sent" : action === "boost-confirm" ? "confirm" : "dispute";
    const result = await updateBoostOrder(text(body.id), email, verb);
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    if ("payout" in result && result.payout) await processDuePayouts();
    return Response.json({ order: result.order });
  }

  if (action === "pause-listing") {
    const result = await setListingPaused(email, text(body.id), Boolean(body.paused));
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ listing: result.listing });
  }

  if (action === "buy") {
    const result = await startListingCheckout({
      kind: "currency",
      buyerEmail: email,
      buyerName: text(body.buyerName) || email,
      listingId: text(body.listingId),
      amount: num(body.amount),
      tipUsd: body.tipUsd === undefined || body.tipUsd === "" ? undefined : num(body.tipUsd),
      method: body.method,
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ url: result.url });
  }

  if (action === "tip") {
    const result = await addCurrencyTip(text(body.id), email, num(body.tipUsd));
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ order: result.order });
  }

  if (action === "sent" || action === "confirm" || action === "dispute") {
    const result = await updateOrder(text(body.id), email, action);
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    if ("payout" in result && result.payout) await processDuePayouts();
    return Response.json({ order: result.order });
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}
