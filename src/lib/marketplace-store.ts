import { randomUUID } from "node:crypto";

import { getCurrency } from "@/lib/currency-market";
import { mutateStore, type Store } from "@/lib/marketplace-db";
import { AUTO_RELEASE_HOURS, commissionRate, isTopRanked } from "@/lib/marketplace-config";
import { holdPayment, releasePayment, type HeldPayment } from "@/lib/payments";

export type ApplicationStatus = "pending" | "approved" | "rejected";

export type SellerApplication = {
  id: string;
  email: string;
  name: string;
  discord: string;
  games: string;
  experience: string;
  status: ApplicationStatus;
  createdAt: string;
  reviewedAt?: string;
};

export type SellerListing = {
  id: string;
  sellerEmail: string;
  sellerName: string;
  gameSlug: string;
  server: string;
  faction: string;
  rateUsd: number;
  stock: number;
  minOrder: number;
  deliveryMethod: string;
  deliveryTime: string;
  paused: boolean;
  createdAt: string;
};

export type CurrencyOrderStatus = "held" | "delivering" | "delivered" | "released" | "disputed";

export type MarketplaceOrder = {
  id: string;
  orderId: string;
  buyerEmail: string;
  buyerName: string;
  sellerEmail: string;
  sellerName: string;
  listingId: string;
  gameSlug: string;
  gameName: string;
  currency: string;
  server: string;
  faction: string;
  amount: number;
  deliveryMethod: string;
  deliveryTime: string;
  totalUsd: number;
  feeRate: number;
  feeUsd: number;
  netUsd: number;
  status: CurrencyOrderStatus;
  payment: HeldPayment;
  createdAt: string;
  releaseAt: string;
  sentAt?: string;
  deliveredAt?: string;
  releasedAt?: string;
  disputedAt?: string;
};

export type { Store };

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function orderCode() {
  let code = "";
  for (let index = 0; index < 6; index += 1) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `BFY-${code}`;
}

export function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string) {
  return adminEmails().includes(email.trim().toLowerCase());
}

export function sellerRecord(store: Store, email: string) {
  const released = store.orders.filter(
    (order) => order.sellerEmail === email && (order.status === "released" || order.status === "delivered"),
  );
  const disputed = store.orders.filter((order) => order.sellerEmail === email && order.status === "disputed");
  const rated = released.length + disputed.length;
  const positiveRate = rated === 0 ? 0 : released.length / rated;
  return { completedSales: released.length, positiveRate, topRanked: isTopRanked(released.length, positiveRate) };
}

function settle(store: Store, now = Date.now()) {
  let changed = false;
  for (const order of store.orders) {
    if ((order.status === "held" || order.status === "delivering") && Date.parse(order.releaseAt) <= now) {
      order.status = "released";
      order.releasedAt = new Date(now).toISOString();
      order.payment = releasePayment(order.payment);
      changed = true;
    }
  }
  return changed;
}

export async function listPublicListings(gameSlug?: string) {
  return mutateStore((store) => {
    settle(store);
    return store.listings
    .filter((listing) => !listing.paused && (!gameSlug || listing.gameSlug === gameSlug))
    .map((listing) => {
      const stats = sellerRecord(store, listing.sellerEmail);
      return {
        id: listing.id,
        sellerName: listing.sellerName,
        gameSlug: listing.gameSlug,
        server: listing.server,
        faction: listing.faction,
        rateUsd: listing.rateUsd,
        stock: listing.stock,
        minOrder: listing.minOrder,
        deliveryMethod: listing.deliveryMethod,
        deliveryTime: listing.deliveryTime,
        completedSales: stats.completedSales,
        positiveRate: stats.positiveRate,
      };
    })
    .sort((a, b) => a.rateUsd - b.rateUsd);
  });
}

export async function applyToSell(input: { email: string; name: string; discord: string; games: string; experience: string }) {
  return mutateStore((store) => {
    settle(store);
  const email = input.email.trim().toLowerCase();
  const existing = store.applications.find((item) => item.email === email && item.status !== "rejected");
  if (existing) return { ok: false as const, error: existing.status === "approved" ? "You are already approved." : "Your application is already pending." };
  const application: SellerApplication = {
    id: randomUUID(),
    email,
    name: input.name.trim(),
    discord: input.discord.trim(),
    games: input.games.trim(),
    experience: input.experience.trim(),
    status: "pending",
    createdAt: new Date().toISOString(),
  };
    store.applications.push(application);
    return { ok: true as const, application };
  });
}

export async function listApplications() {
  return mutateStore((store) => {
    settle(store);
    return store.applications.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
}

export async function reviewApplication(id: string, status: "approved" | "rejected") {
  return mutateStore((store) => {
    settle(store);
  const application = store.applications.find((item) => item.id === id);
  if (!application) return { ok: false as const, error: "Application not found." };
    application.status = status;
    application.reviewedAt = new Date().toISOString();
    return { ok: true as const, application };
  });
}

export async function sellerStatus(email: string) {
  return mutateStore((store) => {
    settle(store);
  const normalized = email.trim().toLowerCase();
  const application = [...store.applications].reverse().find((item) => item.email === normalized);
  const stats = sellerRecord(store, normalized);
  return {
    application: application ?? null,
    stats,
    feeRate: commissionRate(stats.completedSales, stats.positiveRate),
    listings: store.listings.filter((listing) => listing.sellerEmail === normalized),
      orders: store.orders.filter((order) => order.sellerEmail === normalized),
    };
  });
}

function approved(store: Store, email: string) {
  return store.applications.some((item) => item.email === email && item.status === "approved");
}

export async function saveListing(email: string, input: Omit<SellerListing, "id" | "sellerEmail" | "sellerName" | "createdAt" | "paused"> & { id?: string; paused?: boolean }) {
  return mutateStore((store) => {
    settle(store);
  const sellerEmail = email.trim().toLowerCase();
  if (!approved(store, sellerEmail)) return { ok: false as const, error: "Only an approved seller can list." };
  const application = store.applications.find((item) => item.email === sellerEmail && item.status === "approved");
  const game = getCurrency(input.gameSlug);
  if (!game) return { ok: false as const, error: "Choose a currency game." };
  if (!(input.rateUsd > 0) || !(input.stock > 0) || !(input.minOrder > 0)) return { ok: false as const, error: "Enter a price, stock, and minimum order." };
  if (input.id) {
    const listing = store.listings.find((item) => item.id === input.id && item.sellerEmail === sellerEmail);
    if (!listing) return { ok: false as const, error: "Listing not found." };
    Object.assign(listing, {
      gameSlug: game.slug,
      server: input.server.trim(),
      faction: input.faction.trim(),
      rateUsd: input.rateUsd,
      stock: input.stock,
      minOrder: input.minOrder,
      deliveryMethod: input.deliveryMethod.trim(),
      deliveryTime: input.deliveryTime.trim(),
        paused: input.paused ?? listing.paused,
      });
      return { ok: true as const, listing };
    }
  const listing: SellerListing = {
    id: randomUUID(),
    sellerEmail,
    sellerName: application?.name || sellerEmail,
    gameSlug: game.slug,
    server: input.server.trim(),
    faction: input.faction.trim(),
    rateUsd: input.rateUsd,
    stock: input.stock,
    minOrder: input.minOrder,
    deliveryMethod: input.deliveryMethod.trim(),
    deliveryTime: input.deliveryTime.trim(),
    paused: false,
    createdAt: new Date().toISOString(),
  };
    store.listings.push(listing);
    return { ok: true as const, listing };
  });
}

export async function setListingPaused(email: string, id: string, paused: boolean) {
  return mutateStore((store) => {
    settle(store);
  const listing = store.listings.find((item) => item.id === id && item.sellerEmail === email.trim().toLowerCase());
  if (!listing) return { ok: false as const, error: "Listing not found." };
    listing.paused = paused;
    return { ok: true as const, listing };
  });
}

export async function placeCurrencyOrder(input: { buyerEmail: string; buyerName: string; listingId: string; amount: number }) {
  return mutateStore((store) => {
    settle(store);
  const listing = store.listings.find((item) => item.id === input.listingId && !item.paused);
  if (!listing) return { ok: false as const, error: "That listing is not available." };
  const game = getCurrency(listing.gameSlug);
  if (!game) return { ok: false as const, error: "Game not found." };
  if (input.amount < listing.minOrder) return { ok: false as const, error: `Minimum order is ${listing.minOrder}.` };
  if (input.amount > listing.stock) return { ok: false as const, error: "Not enough stock." };
  const totalUsd = (input.amount / game.per) * listing.rateUsd;
  const stats = sellerRecord(store, listing.sellerEmail);
  const feeRate = commissionRate(stats.completedSales, stats.positiveRate);
  const now = new Date();
  const order: MarketplaceOrder = {
    id: randomUUID(),
    orderId: orderCode(),
    buyerEmail: input.buyerEmail.trim().toLowerCase(),
    buyerName: input.buyerName.trim(),
    sellerEmail: listing.sellerEmail,
    sellerName: listing.sellerName,
    listingId: listing.id,
    gameSlug: game.slug,
    gameName: game.name,
    currency: game.currency,
    server: listing.server,
    faction: listing.faction,
    amount: input.amount,
    deliveryMethod: listing.deliveryMethod,
    deliveryTime: listing.deliveryTime,
    totalUsd,
    feeRate,
    feeUsd: totalUsd * feeRate,
    netUsd: totalUsd * (1 - feeRate),
    status: "held",
    payment: holdPayment(totalUsd),
    createdAt: now.toISOString(),
    releaseAt: new Date(now.getTime() + AUTO_RELEASE_HOURS * 60 * 60 * 1000).toISOString(),
  };
    listing.stock -= input.amount;
    store.orders.push(order);
    return { ok: true as const, order: viewOrder(order, input.buyerEmail) };
  });
}

function viewOrder(order: MarketplaceOrder, viewerEmail: string) {
  const viewer = viewerEmail.trim().toLowerCase();
  const sellerView = viewer === order.sellerEmail || isAdminEmail(viewer);
  if (sellerView) return order;
  const { feeRate, feeUsd, netUsd, ...buyer } = order;
  void feeRate;
  void feeUsd;
  void netUsd;
  return buyer;
}

export async function getMarketplaceOrder(id: string, viewerEmail: string) {
  return mutateStore((store) => {
    settle(store);
    const order = store.orders.find((item) => item.id === id || item.orderId === id);
    if (!order) return null;
    return viewOrder(order, viewerEmail);
  });
}

export async function updateOrder(id: string, actorEmail: string, action: "sent" | "confirm" | "dispute") {
  return mutateStore((store) => {
    settle(store);
  const order = store.orders.find((item) => item.id === id || item.orderId === id);
  if (!order) return { ok: false as const, error: "Order not found." };
  const actor = actorEmail.trim().toLowerCase();
  const now = new Date().toISOString();
  if (action === "sent") {
    if (actor !== order.sellerEmail) return { ok: false as const, error: "Only the seller can mark this sent." };
    if (order.status !== "held") return { ok: false as const, error: "This order is not waiting to be sent." };
    order.status = "delivering";
    order.sentAt = now;
  } else if (action === "confirm") {
    if (actor !== order.buyerEmail) return { ok: false as const, error: "Only the buyer can confirm delivery." };
    if (order.status !== "held" && order.status !== "delivering") return { ok: false as const, error: "This order cannot be confirmed." };
    order.status = "delivered";
    order.deliveredAt = now;
    order.releasedAt = now;
    order.payment = releasePayment(order.payment);
  } else {
    if (actor !== order.buyerEmail && actor !== order.sellerEmail) return { ok: false as const, error: "Only the buyer or seller can dispute." };
    if (order.status === "delivered" || order.status === "released" || order.status === "disputed") return { ok: false as const, error: "This order cannot be disputed." };
    order.status = "disputed";
    order.disputedAt = now;
    const listing = store.listings.find((item) => item.id === order.listingId);
      if (listing) listing.stock += order.amount;
    }
    return { ok: true as const, order: viewOrder(order, actor) };
  });
}
