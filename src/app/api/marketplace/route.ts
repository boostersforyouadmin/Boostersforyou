import { connection } from "next/server";

import { notifyDiscordSellerApplication } from "@/lib/discord-order";
import {
  applyToSell,
  deleteAccountListing,
  deleteBoostListing,
  deleteListing,
  getAccountOrder,
  getBoostOrder,
  listBuyerOrders,
  getMarketplaceOrder,
  registerSeller,
  saveAccountListing,
  setAccountListingPaused,
  listApplications,
  listPublicListings,
  addCurrencyTip,
  reviewApplication,
  saveBoostListing,
  saveListing,
  sellerStatus,
  setBoostListingPaused,
  setListingPaused,
  updateAccountOrder,
  updateBoostOrder,
  updateOrder,
} from "@/lib/marketplace-store";
import { markUserSeller } from "@/lib/account-auth";
import type { ListingSpec } from "@/lib/game-schemas";
import { replaceRaidRuns } from "@/lib/raid-runs";
import { requireActor, requireAdmin, sessionActor } from "@/lib/session-actor";
import { processDuePayouts, startListingCheckout } from "@/lib/stripe-checkout";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const game = url.searchParams.get("game") ?? undefined;
  const orderId = url.searchParams.get("order");
  const view = url.searchParams.get("view");
  const actor = await sessionActor();
  const email = actor?.email ?? "";

  const boostOrderId = url.searchParams.get("boostOrder");
  const accountOrderId = url.searchParams.get("accountOrder");
  if (boostOrderId) return Response.json({ order: await getBoostOrder(boostOrderId, email) });
  if (accountOrderId) return Response.json({ order: await getAccountOrder(accountOrderId, email) });
  if (view === "buyer") {
    if (!actor) return Response.json({ error: "Sign in required." }, { status: 401 });
    return Response.json({ orders: await listBuyerOrders(email) });
  }
  if (orderId) return Response.json({ order: await getMarketplaceOrder(orderId, email) });
  if (view === "seller") {
    if (!actor) return Response.json({ error: "Sign in required." }, { status: 401 });
    await processDuePayouts();
    return Response.json(await sellerStatus(email));
  }
  if (view === "admin") {
    const admin = await requireAdmin();
    if (!admin.ok) return Response.json({ error: admin.error }, { status: admin.status });
    return Response.json({ applications: await listApplications() });
  }
  return Response.json({ listings: await listPublicListings(game) });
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
  const spec = (value: unknown) => (value && typeof value === "object" ? (value as ListingSpec) : undefined);
  const shots = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);

  if (action === "register-seller") {
    if (!email) return Response.json({ error: "Sign in first." }, { status: 401 });
    if (body.agreed !== true) return Response.json({ error: "Agree to the seller agreement first." }, { status: 400 });
    const result = await registerSeller(email, text(body.name) || actor.user.name);
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    const user = await markUserSeller(email);
    return Response.json({ ok: true, user });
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
    const admin = await requireAdmin();
    if (!admin.ok) return Response.json({ error: admin.error }, { status: admin.status });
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
      screenshots: shots(body.screenshots),
      spec: spec(body.spec),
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
      description: text(body.description),
      screenshots: shots(body.screenshots),
      spec: spec(body.spec),
      platform: text(body.platform),
      server: text(body.server),
      highlights: text(body.highlights),
      stock: num(body.stock),
      deliveryMode: text(body.deliveryMode) === "instant" ? "instant" : "manual",
      deliveryEta: text(body.deliveryEta),
      privateNote: text(body.privateNote),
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
      description: text(body.description),
      eta: text(body.eta),
      screenshots: shots(body.screenshots),
      privateNote: text(body.privateNote),
      spec: spec(body.spec),
      rankStepPrices: body.rankStepPrices && typeof body.rankStepPrices === "object" ? (body.rankStepPrices as Record<string, number>) : undefined,
      rpPricePerBlock: body.rpPricePerBlock === undefined ? undefined : num(body.rpPricePerBlock),
      streamEnabled: Boolean(body.streamEnabled),
      streamBoosters: Array.isArray(body.streamBoosters) ? (body.streamBoosters as ListingSpec["streamBoosters"]) : undefined,
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    await replaceRaidRuns(email, result.listing.gameSlug, result.listing.id, result.listing.spec?.raidRuns ?? []);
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
      raidRunId: text(body.raidRunId) || undefined,
      amount: body.amount === undefined || body.amount === "" ? undefined : num(body.amount),
      currentRank: text(body.currentRank) || undefined,
      desiredRank: text(body.desiredRank) || undefined,
      currentRp: body.currentRp === undefined || body.currentRp === "" ? undefined : num(body.currentRp),
      desiredRp: body.desiredRp === undefined || body.desiredRp === "" ? undefined : num(body.desiredRp),
      rankMode: body.rankMode === "rp" ? "rp" : body.rankMode === "rank" ? "rank" : undefined,
    });
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ url: result.url });
  }

  if (action === "delete-listing" || action === "delete-account" || action === "delete-boost") {
    const result = action === "delete-account" ? await deleteAccountListing(email, text(body.id)) : action === "delete-boost" ? await deleteBoostListing(email, text(body.id)) : await deleteListing(email, text(body.id));
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    return Response.json({ ok: true });
  }

  if (action === "account-sent" || action === "account-confirm" || action === "account-dispute") {
    const verb = action === "account-sent" ? "sent" : action === "account-confirm" ? "confirm" : "dispute";
    const result = await updateAccountOrder(text(body.id), email, verb);
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    await processDuePayouts();
    return Response.json({ order: result.order });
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
    return Response.json({ error: result.error }, { status: 400 });
  }

  if (action === "sent" || action === "confirm" || action === "dispute") {
    const result = await updateOrder(text(body.id), email, action);
    if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
    if ("payout" in result && result.payout) await processDuePayouts();
    return Response.json({ order: result.order });
  }

  return Response.json({ error: "Unknown action." }, { status: 400 });
}
