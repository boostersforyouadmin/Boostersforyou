import { randomUUID } from "node:crypto";

import { getGame } from "@/lib/catalog";
import { getCurrency } from "@/lib/currency-market";
import {
  cleanCustomFields,
  coachingView,
  COACHING_DESCRIPTION_MAX,
  findCoachingOption,
  isCustomCoachingListing,
  optionSubtotal,
  plainTextFromHtml,
  sanitizeCoachingHtml,
  validateBookingAnswers,
  type CoachingCustomFields,
} from "@/lib/coaching-listing";
import { getGameSchema, isAnyServer, supportsCategory, type ListingSpec, type RaidRun } from "@/lib/game-schemas";
import { listingUsesRankSlider } from "@/lib/rank-ladders";
import { listingRankPrices, listingRpPrice, priceRankSelection, startingRankPrice, validateRankPrices } from "@/lib/rank-price";
import { cleanStreamBoosters } from "@/lib/stream-service";
import { mutateStore, type Store } from "@/lib/marketplace-db";
import { ACCOUNT_PAYOUT_HOLD_DAYS, AUTO_RELEASE_HOURS, boostingKeep, type BuyerPaymentMethod, checkoutQuote, commissionRate, currencyKeep, isTopRanked, tipPayout } from "@/lib/marketplace-config";
import { payoutBalance, type PayoutBalance } from "@/lib/payouts";
import { holdPayment, releasePayment, type HeldPayment } from "@/lib/payments";

export type ApplicationStatus = "pending" | "approved" | "rejected";

export type SellerDesk = "currency" | "coaching" | "boosting" | "accounts";

export type StaffRole = "booster" | "coach" | "accounts" | "currency";

export type StaffApplication = {
  id: string;
  email: string;
  discord: string;
  country: string;
  ageConfirmed: true;
  roles: StaffRole[];
  games: string[];
  rankProof: string;
  screenshotUrl: string;
  region: string;
  availability: string;
  otherSites: string;
  status: ApplicationStatus;
  signedName: string;
  signedAt: string;
  signedIp: string;
  agreementVersion: "v1";
  createdAt: string;
  reviewedAt?: string;
};

export type BoostJob = {
  id: string;
  gameName: string;
  summary: string;
  priceUsd: number;
  status: "open" | "claimed" | "completed";
  tipUsd?: number;
  tippedAt?: string;
  customerOrderId?: string;
  payoutUsd?: number;
  claimedByEmail?: string;
  claimedAt?: string;
  completedAt?: string;
  createdAt: string;
};

export type SellerApplication = {
  id: string;
  email: string;
  name: string;
  discord: string;
  games: string;
  experience: string;
  /** Missing values are currency applications saved before coaching existed. */
  desk?: SellerDesk;
  status: ApplicationStatus;
  createdAt: string;
  reviewedAt?: string;
};

export type CoachingListing = {
  id: string;
  sellerEmail: string;
  sellerName: string;
  gameSlug: string;
  title: string;
  description?: string;
  priceUsd: number;
  region?: string;
  language?: string;
  rank?: string;
  availability?: string;
  screenshots?: string[];
  privateNote?: string;
  spec?: ListingSpec;
  paused: boolean;
  createdAt: string;
} & CoachingCustomFields;

export type CoachingOrder = {
  id: string;
  orderId: string;
  buyerEmail: string;
  buyerName: string;
  sellerEmail: string;
  sellerName: string;
  listingId: string;
  gameSlug: string;
  gameName: string;
  title: string;
  totalUsd: number;
  feeRate: number;
  feeUsd: number;
  netUsd: number;
  tipUsd?: number;
  tippedAt?: string;
  status: CurrencyOrderStatus;
  payment: HeldPayment;
  createdAt: string;
  releaseAt: string;
  sentAt?: string;
  deliveredAt?: string;
  releasedAt?: string;
  disputedAt?: string;
  optionId?: string;
  optionName?: string;
  quantity?: number;
  preferredTime?: string;
  answers?: Record<string, string>;
} & StripeChargeFields;

export type BoostListing = {
  id: string;
  sellerEmail: string;
  sellerName: string;
  gameSlug: string;
  title: string;
  priceUsd: number;
  server: string;
  currentRank: string;
  targetRank: string;
  service: string;
  description?: string;
  eta?: string;
  screenshots?: string[];
  privateNote?: string;
  spec?: ListingSpec;
  rankStepPrices?: Record<string, number>;
  rpPricePerBlock?: number;
  streamEnabled?: boolean;
  paused: boolean;
  createdAt: string;
};

export type BoostOrder = {
  id: string;
  orderId: string;
  buyerEmail: string;
  buyerName: string;
  sellerEmail: string;
  sellerName: string;
  listingId: string;
  gameSlug: string;
  gameName: string;
  title: string;
  server: string;
  currentRank: string;
  targetRank: string;
  service: string;
  totalUsd: number;
  feeRate: number;
  feeUsd: number;
  netUsd: number;
  tipUsd?: number;
  tippedAt?: string;
  raidRunId?: string;
  raidRunLabel?: string;
  raidSlots?: number;
  status: CurrencyOrderStatus;
  payment: HeldPayment;
  createdAt: string;
  releaseAt: string;
  sentAt?: string;
  deliveredAt?: string;
  releasedAt?: string;
  disputedAt?: string;
} & StripeChargeFields;

export type AccountListing = {
  id: string;
  sellerEmail: string;
  sellerName: string;
  gameSlug: string;
  title: string;
  rank: string;
  region: string;
  priceUsd: number;
  skins: string;
  agents: string;
  description?: string;
  screenshots?: string[];
  platform?: string;
  server?: string;
  highlights?: string;
  stock?: number;
  deliveryMode?: "manual" | "instant";
  deliveryEta?: string;
  /** Shown to the buyer only after purchase. Never included on public offer pages. */
  privateNote?: string;
  spec?: ListingSpec;
  deliveryMethod: string;
  paused: boolean;
  createdAt: string;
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
  screenshots?: string[];
  spec?: ListingSpec;
  paused: boolean;
  createdAt: string;
};

export type CurrencyOrderStatus =
  | "pending_payment"
  | "paid"
  | "in_progress"
  | "delivered"
  | "completed"
  | "refunded"
  | "disputed"
  | "held"
  | "delivering"
  | "released"
  | "expired";

export type StripeChargeFields = {
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  stripeChargeId?: string;
  stripeTransferId?: string;
  buyerTotalUsd?: number;
  handlingFeeUsd?: number;
  paymentFeeUsd?: number;
  paymentMethod?: BuyerPaymentMethod;
  payoutDue?: boolean;
};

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
  tipUsd?: number;
  tippedAt?: string;
  status: CurrencyOrderStatus;
  payment: HeldPayment;
  createdAt: string;
  releaseAt: string;
  sentAt?: string;
  deliveredAt?: string;
  releasedAt?: string;
  disputedAt?: string;
} & StripeChargeFields;

export type AccountOrder = {
  id: string;
  orderId: string;
  buyerEmail: string;
  buyerName: string;
  sellerEmail: string;
  sellerName: string;
  listingId: string;
  gameSlug: string;
  gameName: string;
  title: string;
  totalUsd: number;
  feeRate: number;
  feeUsd: number;
  netUsd: number;
  tipUsd?: number;
  tippedAt?: string;
  status: CurrencyOrderStatus;
  payment: HeldPayment;
  createdAt: string;
  releaseAt: string;
  sentAt?: string;
  deliveredAt?: string;
  releasedAt?: string;
  disputedAt?: string;
  deliveryMode?: "manual" | "instant";
  /** Copied from an instant listing after checkout starts. Shown only to the buyer. */
  privateNote?: string;
} & StripeChargeFields;

/** A cart charge with no seller. The platform keeps the payment. */
export type PlatformCharge = {
  id: string;
  orderId: string;
  buyerEmail: string;
  buyerName: string;
  summary: string;
  totalUsd: number;
  netUsd: number;
  feeUsd: number;
  feeRate: number;
  tipUsd?: number;
  status: CurrencyOrderStatus;
  payment: HeldPayment;
  createdAt: string;
  releaseAt: string;
  releasedAt?: string;
  disputedAt?: string;
  sellerEmail?: string;
} & StripeChargeFields;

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
  const released = store.orders.filter((order) => order.sellerEmail === email && isCompletedSale(order));
  const disputed = store.orders.filter((order) => order.sellerEmail === email && order.status === "disputed");
  const rated = released.length + disputed.length;
  const positiveRate = rated === 0 ? 0 : released.length / rated;
  return { completedSales: released.length, positiveRate, topRanked: isTopRanked(released.length, positiveRate) };
}

export type FeeCategory = "currency" | "coaching" | "boosting" | "accounts";

/** Completed sales in one category. The 4% rate needs 100 sales and a 90% rating in that category. */
export function sellerFeeRecord(store: Store, email: string, category: FeeCategory) {
  const normalized = email.trim().toLowerCase();
  const orders =
    category === "currency" ? store.orders : category === "coaching" ? (store.coachingOrders ?? []) : category === "boosting" ? (store.boostOrders ?? []) : (store.accountOrders ?? []);
  const completedOrders = orders.filter((order) => order.sellerEmail === normalized && isCompletedSale(order)).length;
  const jobs = category === "boosting" ? (store.boostJobs ?? []).filter((job) => job.claimedByEmail === normalized && job.status === "completed").length : 0;
  const completed = completedOrders + jobs;
  const disputed = orders.filter((order) => order.sellerEmail === normalized && order.status === "disputed").length;
  const rated = completed + disputed;
  const positiveRate = rated === 0 ? 0 : completed / rated;
  return { completedSales: completed, positiveRate, topRanked: isTopRanked(completed, positiveRate) };
}

function isCompletedSale(order: { status: string; releasedAt?: string }) {
  if (order.status === "completed" || order.status === "released") return true;
  return order.status === "delivered" && Boolean(order.releasedAt);
}

function settle(store: Store, now = Date.now()) {
  let changed = false;
  const accountIds = new Set((store.accountOrders ?? []).map((order) => order.id));
  const sales = [...store.orders, ...(store.coachingOrders ?? []), ...(store.boostOrders ?? []), ...(store.accountOrders ?? [])];
  const releaseMs = AUTO_RELEASE_HOURS * 60 * 60 * 1000;
  for (const order of sales) {
    const account = accountIds.has(order.id);
    if (!account && (order.status === "held" || order.status === "delivering") && !order.stripePaymentIntentId && Date.parse(order.releaseAt) <= now) {
      order.status = "released";
      order.releasedAt = new Date(now).toISOString();
      order.payment = releasePayment(order.payment);
      changed = true;
    }
    if (!order.stripePaymentIntentId || order.stripeTransferId || order.payoutDue) continue;
    if (account) {
      if (order.status === "delivered" && Date.parse(order.releaseAt) <= now) {
        order.payoutDue = true;
        changed = true;
      }
      continue;
    }
    const deliveredAt = order.deliveredAt || order.sentAt;
    if ((order.status === "delivered" || order.status === "in_progress") && deliveredAt && Date.parse(deliveredAt) + releaseMs <= now) {
      order.payoutDue = true;
      changed = true;
    }
  }
  return changed;
}

export function combinedSellerStats(store: Store, email: string) {
  const released = (order: { sellerEmail: string; status: string; releasedAt?: string }) =>
    order.sellerEmail === email && isCompletedSale(order);
  const disputed = (order: { sellerEmail: string; status: string }) => order.sellerEmail === email && order.status === "disputed";
  const completed = store.orders.filter(released).length + (store.coachingOrders ?? []).filter(released).length;
  const rated = completed + store.orders.filter(disputed).length + (store.coachingOrders ?? []).filter(disputed).length;
  return { completed, positiveRate: rated === 0 ? 0 : completed / rated };
}

/** Read the marketplace document after release times are applied. */
export function withStore<T>(fn: (store: Store) => T) {
  return mutateStore((store) => {
    settle(store);
    return fn(store);
  });
}

function coachRecord(store: Store, email: string) {
  const orders = store.coachingOrders ?? [];
  const released = orders.filter((order) => order.sellerEmail === email && (order.status === "released" || order.status === "delivered"));
  const disputed = orders.filter((order) => order.sellerEmail === email && order.status === "disputed");
  const rated = released.length + disputed.length;
  const positiveRate = rated === 0 ? 0 : released.length / rated;
  return { completedSales: released.length, positiveRate, topRanked: isTopRanked(released.length, positiveRate) };
}

function approvedCoach(store: Store, email: string) {
  return store.applications.find((item) => item.email === email && (item.desk ?? "currency") === "coaching" && item.status === "approved");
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

export async function applyToSell(input: { email: string; name: string; discord: string; games: string; experience: string; desk?: SellerDesk }) {
  return mutateStore((store) => {
    settle(store);
  const email = input.email.trim().toLowerCase();
  const desk = input.desk ?? "currency";
  const existing = store.applications.find((item) => item.email === email && (item.desk ?? "currency") === desk && item.status !== "rejected");
  if (existing) return { ok: false as const, error: existing.status === "approved" ? "You are already approved." : "Your application is already pending." };
  const application: SellerApplication = {
    id: randomUUID(),
    email,
    name: input.name.trim(),
    discord: input.discord.trim(),
    games: input.games.trim(),
    experience: input.experience.trim(),
    desk,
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

export async function sellerAccountEnabled(email: string) {
  const normalized = email.trim().toLowerCase();
  return mutateStore((store) => store.applications.some((item) => item.email === normalized && item.status === "approved"));
}

export async function sellerStatus(email: string) {
  return mutateStore((store) => {
    settle(store);
  const normalized = email.trim().toLowerCase();
  const related = store.applications.filter((item) => item.email === normalized && ((item.desk ?? "currency") === "currency" || item.desk === "accounts"));
  const application =
    related.find((item) => item.status === "approved" && (item.desk ?? "currency") === "currency") ??
    related.find((item) => item.status === "approved") ??
    related.at(-1) ??
    null;
  const stats = sellerFeeRecord(store, normalized, "currency");
  const categoryFees = {
    currency: stats,
    accounts: sellerFeeRecord(store, normalized, "accounts"),
    boosting: sellerFeeRecord(store, normalized, "boosting"),
  };
  return {
    application,
    stats,
    categoryFees,
    feeRate: commissionRate(stats.completedSales, stats.positiveRate),
    keepRate: 1 - commissionRate(stats.completedSales, stats.positiveRate),
    balance: balanceFor(store, normalized, "seller"),
    listings: store.listings.filter((listing) => listing.sellerEmail === normalized),
    accountListings: (store.accountListings ?? []).filter((listing) => listing.sellerEmail === normalized),
    boostListings: (store.boostListings ?? []).filter((listing) => listing.sellerEmail === normalized),
    orders: store.orders.filter((order) => order.sellerEmail === normalized),
    boostOrders: (store.boostOrders ?? []).filter((order) => order.sellerEmail === normalized),
    accountOrders: (store.accountOrders ?? []).filter((order) => order.sellerEmail === normalized),
    };
  });
}

function approvedCurrencySeller(store: Store, email: string) {
  return store.applications.some((item) => item.email === email && item.status === "approved" && (item.desk ?? "currency") === "currency");
}

function currencyUnit(slug: string) {
  const known = getCurrency(slug);
  if (known) return { slug: known.slug, name: known.name, per: known.per, currency: known.currency };
  const game = getGame(slug);
  if (!game) return null;
  return { slug: game.slug, name: game.name, per: 1, currency: "units" };
}

function deliveryWindow(value: string | undefined, fallback = "Within 24 hours") {
  const text = (value ?? "").replace(/^instant(\s+delivery)?(\s*[·-]\s*)?/i, "").trim();
  if (!text || /^instant(\s+delivery)?$/i.test(text)) return fallback;
  return text;
}

function withoutInstant(value: string, fallback: string) {
  const parts = value.split(",").map((item) => item.trim()).filter((item) => item && !/^instant(\s+delivery)?$/i.test(item));
  return parts.join(", ") || fallback;
}

function uniqueRaidRuns<T extends { raidRuns?: { raidName: string; difficulty: string; lootType: string; startUtc: string }[] } | undefined>(spec: T): T {
  if (!spec?.raidRuns) return spec;
  const seen = new Set<string>();
  const raidRuns = spec.raidRuns.filter((run) => {
    const key = `${run.raidName}|${run.difficulty}|${run.lootType}|${run.startUtc}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { ...spec, raidRuns };
}

function cleanSpec<T extends { highlights?: Record<string, string>; realm?: string; realmType?: string; server?: string; streamBoosters?: ListingSpec["streamBoosters"]; streamEnabled?: boolean } | undefined>(spec: T): T {
  if (spec?.realm && /^any(\s+server)?$/i.test(spec.realm.trim())) {
    spec = { ...spec, realm: "Any", realmType: "" };
  }
  if (spec?.server && /^any(\s+server)?$/i.test(spec.server.trim())) {
    spec = { ...spec, server: "Any" };
  }
  if (spec?.streamEnabled) {
    spec = { ...spec, streamBoosters: cleanStreamBoosters(spec.streamBoosters) };
  } else if (spec) {
    spec = { ...spec, streamEnabled: false, streamBoosters: [] };
  }
  if (!spec?.highlights) return spec;
  const highlights: Record<string, string> = {};
  for (const [key, value] of Object.entries(spec.highlights)) {
    const cleaned = withoutInstant(value, "");
    if (cleaned) highlights[key] = cleaned;
  }
  return { ...spec, highlights };
}

function httpsShots(value: string[] | undefined) {
  return (value ?? [])
    .map((item) => item.trim())
    .filter((item) => (item.startsWith("https://") && item.length <= 500) || /^\/api\/listing-photos\/[A-Za-z0-9_-]+$/.test(item))
    .slice(0, 5);
}

function coachingMediaUrls(value: string[] | undefined) {
  return (value ?? [])
    .map((item) => item.trim())
    .filter((item) => (item.startsWith("https://") && item.length <= 500) || /^\/api\/listing-photos\/[A-Za-z0-9_-]+$/.test(item))
    .slice(0, 10);
}

export async function saveListing(email: string, input: Omit<SellerListing, "id" | "sellerEmail" | "sellerName" | "createdAt" | "paused"> & { id?: string; paused?: boolean }) {
  return mutateStore((store) => {
    settle(store);
  const sellerEmail = email.trim().toLowerCase();
  if (!approvedCurrencySeller(store, sellerEmail)) return { ok: false as const, error: "Only an approved currency seller can list." };
  const application = store.applications.find((item) => item.email === sellerEmail && item.status === "approved");
  const game = currencyUnit(input.gameSlug);
  if (!game) return { ok: false as const, error: "Choose a game." };
  if (!supportsCategory(game.slug, "currency")) return { ok: false as const, error: "This game does not have tradeable currency." };
  if (!(input.rateUsd > 0) || input.rateUsd > 100_000) return { ok: false as const, error: "Enter a price greater than $0 and up to $100,000." };
  if (!Number.isInteger(input.stock) || input.stock < 1 || input.stock > 1_000_000_000) return { ok: false as const, error: "Enter a whole stock of at least 1." };
  if (!Number.isInteger(input.minOrder) || input.minOrder < 1 || input.minOrder > input.stock) return { ok: false as const, error: "Enter a whole minimum order that does not exceed the stock." };
  const allowedDelivery = getGameSchema(game.slug)?.currency?.deliveryMethods ?? [];
  const deliveryMethod = input.deliveryMethod.split(",").map((item) => item.trim()).filter((item) => allowedDelivery.includes(item)).join(", ");
  if (!deliveryMethod) return { ok: false as const, error: "Choose at least one delivery method for this game." };
  if (["world-of-warcraft", "wow-mists-of-pandaria", "wow-tbc-anniversary", "wow-classic-era", "wow-classic-hardcore", "wow-forever"].includes(game.slug) && input.server.trim().length < 2) {
    return { ok: false as const, error: "Choose a realm and faction for this gold listing." };
  }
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
      deliveryMethod,
      deliveryTime: deliveryWindow(input.deliveryTime),
      screenshots: httpsShots(input.screenshots),
      spec: cleanSpec(input.spec),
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
    deliveryMethod,
    deliveryTime: deliveryWindow(input.deliveryTime),
    screenshots: httpsShots(input.screenshots),
    spec: cleanSpec(input.spec),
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

export async function deleteListing(email: string, id: string) {
  return mutateStore((store) => {
    const seller = email.trim().toLowerCase();
    const before = store.listings.length;
    store.listings = store.listings.filter((item) => !(item.id === id && item.sellerEmail === seller));
    if (store.listings.length === before) return { ok: false as const, error: "Listing not found." };
    return { ok: true as const };
  });
}

export async function placeCurrencyOrder(input: { buyerEmail: string; buyerName: string; listingId: string; amount: number; tipUsd?: number }) {
  return mutateStore((store) => {
    settle(store);
  const listing = store.listings.find((item) => item.id === input.listingId && !item.paused);
  if (!listing) return { ok: false as const, error: "That listing is not available." };
  const game = currencyUnit(listing.gameSlug);
  if (!game) return { ok: false as const, error: "Game not found." };
  if (input.amount < listing.minOrder) return { ok: false as const, error: `Minimum order is ${listing.minOrder}.` };
  if (input.amount > listing.stock) return { ok: false as const, error: "Not enough stock." };
  const totalUsd = (input.amount / game.per) * listing.rateUsd;
  const tipUsd = cleanTip(input.tipUsd);
  if (tipUsd === null) return { ok: false as const, error: "Enter a tip up to $500, or leave it blank." };
  const stats = sellerFeeRecord(store, listing.sellerEmail, "currency");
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
    tipUsd,
    tippedAt: tipUsd > 0 ? now.toISOString() : undefined,
    status: "held",
    payment: holdPayment(totalUsd + tipUsd),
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

function finishedStatus(status: string) {
  return status === "delivered" || status === "released" || status === "completed" || status === "refunded" || status === "disputed" || status === "expired";
}

function queueStripePayout<T extends { status: CurrencyOrderStatus; stripeTransferId?: string; payoutDue?: boolean; deliveredAt?: string; releaseAt: string }>(order: T, blocked: string, holdDays = 0) {
  if (order.stripeTransferId || order.status === "completed") return { ok: true as const, order, payout: false as const };
  if (order.status !== "paid" && order.status !== "in_progress" && order.status !== "delivered") {
    return { ok: false as const, error: blocked };
  }
  const now = new Date();
  order.status = "delivered";
  order.deliveredAt = order.deliveredAt ?? now.toISOString();
  if (holdDays > 0) {
    order.releaseAt = new Date(now.getTime() + holdDays * 24 * 60 * 60 * 1000).toISOString();
    order.payoutDue = false;
    return { ok: true as const, order, payout: false as const };
  }
  order.payoutDue = true;
  return { ok: true as const, order, payout: true as const };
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
    if (order.status === "paid") {
      order.status = "in_progress";
      order.sentAt = now;
    } else if (order.status === "held") {
      order.status = "delivering";
      order.sentAt = now;
    } else return { ok: false as const, error: "This order is not waiting to be sent." };
  } else if (action === "confirm") {
    if (actor !== order.buyerEmail) return { ok: false as const, error: "Only the buyer can confirm delivery." };
    if (order.stripePaymentIntentId) {
      const queued = queueStripePayout(order, "This order cannot be confirmed.");
      if (!queued.ok) return queued;
      return { ok: true as const, order: viewOrder(order, actor), payout: queued.payout };
    }
    if (order.status !== "held" && order.status !== "delivering") return { ok: false as const, error: "This order cannot be confirmed." };
    order.status = "delivered";
    order.deliveredAt = now;
    order.releasedAt = now;
    order.payment = releasePayment(order.payment);
  } else {
    if (actor !== order.buyerEmail && actor !== order.sellerEmail) return { ok: false as const, error: "Only the buyer or seller can dispute." };
    if (finishedStatus(order.status)) return { ok: false as const, error: "This order cannot be disputed." };
    order.status = "disputed";
    order.payoutDue = false;
    order.disputedAt = now;
    const listing = store.listings.find((item) => item.id === order.listingId);
      if (listing) listing.stock += order.amount;
    }
    return { ok: true as const, order: viewOrder(order, actor) };
  });
}

export async function listCoachingListings(gameSlug?: string) {
  return mutateStore((store) => {
    settle(store);
    return (store.coachingListings ?? [])
      .filter((listing) => !listing.paused && (!gameSlug || listing.gameSlug === gameSlug))
      .map((listing) => {
        const stats = coachRecord(store, listing.sellerEmail);
        return {
          id: listing.id,
          coachName: listing.sellerName,
          gameSlug: listing.gameSlug,
          title: listing.title,
          priceUsd: coachingView(listing).fromPriceUsd,
          completedSales: stats.completedSales,
          hasRating: stats.completedSales + (store.coachingOrders ?? []).filter((order) => order.sellerEmail === listing.sellerEmail && order.status === "disputed").length > 0,
          positiveRate: stats.positiveRate,
        };
      })
      .sort((a, b) => a.priceUsd - b.priceUsd);
  });
}

export async function coachingSellerStatus(email: string) {
  return mutateStore((store) => {
    settle(store);
    const normalized = email.trim().toLowerCase();
    const stats = coachRecord(store, normalized);
    const sales = sellerFeeRecord(store, normalized, "coaching");
    return {
      application: store.applications.find((item) => item.email === normalized && (item.desk ?? "currency") === "coaching") ?? null,
      feeRate: commissionRate(sales.completedSales, sales.positiveRate),
      keepRate: currencyKeep(sales.completedSales, sales.positiveRate),
      balance: balanceFor(store, normalized, "coach"),
      stats: { ...stats, topRanked: sales.topRanked },
      listings: (store.coachingListings ?? []).filter((item) => item.sellerEmail === normalized),
      orders: (store.coachingOrders ?? []).filter((item) => item.sellerEmail === normalized || item.buyerEmail === normalized).map((order) => viewCoachingOrder(order, normalized)),
    };
  });
}

export async function saveCoachingListing(email: string, input: { id?: string; gameSlug: string; title: string; priceUsd: number; description?: string; region?: string; language?: string; rank?: string; availability?: string; screenshots?: string[]; privateNote?: string; spec?: ListingSpec } & CoachingCustomFields) {
  return mutateStore((store) => {
    settle(store);
    const sellerEmail = email.trim().toLowerCase();
    const coach = approvedCoach(store, sellerEmail);
    if (!coach) return { ok: false as const, error: "Apply and wait for approval before you list coaching." };
    if (!getGame(input.gameSlug)) return { ok: false as const, error: "Choose a game." };
    if (!supportsCategory(input.gameSlug, "coaching")) return { ok: false as const, error: "This game does not offer coaching." };
    const custom = cleanCustomFields(input);
    const customSave = Boolean(input.options);
    const description = customSave ? sanitizeCoachingHtml(input.description ?? "") : (input.description?.trim() ?? "");
    if (plainTextFromHtml(description).length > (customSave ? COACHING_DESCRIPTION_MAX : 2000)) {
      return { ok: false as const, error: customSave ? "Description can be up to 3,000 characters." : "Description can be up to 2,000 characters." };
    }
    if (customSave) {
      if ((custom.options ?? []).length === 0) return { ok: false as const, error: "Add at least one coaching option with a name and price." };
      if (!(fromCustomPrice(custom) > 0)) return { ok: false as const, error: "Add a price to at least one coaching option." };
    }
    const priceUsd = customSave ? fromCustomPrice(custom) : input.priceUsd;
    if (input.title.trim().length < 3 || input.title.trim().length > 160 || !(priceUsd > 0) || priceUsd > 100_000) {
      return { ok: false as const, error: customSave ? "Add a game, a title, and at least one priced coaching option." : "Add a game, a title, and an hourly price." };
    }
    store.coachingListings ??= [];
    const existing = input.id ? store.coachingListings.find((item) => item.id === input.id && item.sellerEmail === sellerEmail) : undefined;
    if (input.id && !existing) return { ok: false as const, error: "Listing not found." };
    const media = customSave ? custom.media ?? [] : [];
    const screenshots = customSave ? coachingMediaUrls(media.map((item) => item.url)) : httpsShots(input.screenshots ?? existing?.screenshots);
    const listing: CoachingListing = {
      id: existing?.id ?? randomUUID(),
      sellerEmail,
      sellerName: coach.name,
      gameSlug: input.gameSlug,
      title: input.title.trim(),
      description: description || existing?.description || "",
      priceUsd,
      region: customSave ? custom.whereCoach || existing?.region || "" : input.region?.trim() ?? existing?.region ?? "",
      language: customSave ? (custom.languages ?? []).join(", ") || existing?.language || "" : input.language?.trim() ?? existing?.language ?? "",
      rank: customSave ? (custom.highlights ?? [])[0] || existing?.rank || "" : input.rank?.trim() ?? existing?.rank ?? "",
      availability: customSave ? customAvailability(custom) : deliveryWindow(input.availability, existing?.availability || "Within 24 hours"),
      screenshots,
      privateNote: input.privateNote?.trim() ?? existing?.privateNote ?? "",
      spec: cleanSpec(input.spec ?? existing?.spec),
      paused: existing?.paused ?? false,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      ...(customSave
        ? custom
        : {
            media: existing?.media,
            videoLink: existing?.videoLink,
            styles: existing?.styles,
            languages: existing?.languages,
            specialties: existing?.specialties,
            highlights: existing?.highlights,
            classesSpecs: existing?.classesSpecs,
            whereCoach: existing?.whereCoach,
            options: existing?.options,
            days: existing?.days,
            usualHours: existing?.usualHours,
            startWithinAmount: existing?.startWithinAmount,
            startWithinUnit: existing?.startWithinUnit,
            availabilityNotes: existing?.availabilityNotes,
            buyersCanSuggestTime: existing?.buyersCanSuggestTime,
            allowCustomRequest: existing?.allowCustomRequest,
            questions: existing?.questions,
          }),
    };
    if (existing) Object.assign(existing, listing);
    else store.coachingListings.push(listing);
    return { ok: true as const, listing };
  });
}

function fromCustomPrice(custom: CoachingCustomFields) {
  const prices = (custom.options ?? []).filter((option) => option.priceType !== "custom_quote" && option.priceUsd > 0).map((option) => option.priceUsd);
  return prices.length ? Math.min(...prices) : 0;
}

function customAvailability(custom: CoachingCustomFields) {
  const days = (custom.days ?? []).join(", ");
  const start = custom.startWithinAmount ? `Usually within ${custom.startWithinAmount} ${custom.startWithinUnit || "hours"}` : "";
  return [days, custom.usualHours, start, custom.availabilityNotes].filter(Boolean).join(" · ") || "Within 24 hours";
}

export async function setCoachingListingPaused(email: string, id: string, paused: boolean) {
  return mutateStore((store) => {
    const listing = (store.coachingListings ?? []).find((item) => item.id === id && item.sellerEmail === email.trim().toLowerCase());
    if (!listing) return { ok: false as const, error: "Listing not found." };
    listing.paused = paused;
    return { ok: true as const, listing };
  });
}

export async function deleteCoachingListing(email: string, id: string) {
  return mutateStore((store) => {
    const seller = email.trim().toLowerCase();
    const before = (store.coachingListings ?? []).length;
    store.coachingListings = (store.coachingListings ?? []).filter((item) => !(item.id === id && item.sellerEmail === seller));
    if (store.coachingListings.length === before) return { ok: false as const, error: "Listing not found." };
    return { ok: true as const };
  });
}

export async function placeCoachingOrder(input: { buyerEmail: string; buyerName: string; listingId: string; tipUsd?: number; optionId?: string; quantity?: number; preferredTime?: string; answers?: Record<string, string> }) {
  return mutateStore((store) => {
    settle(store);
    const listing = (store.coachingListings ?? []).find((item) => item.id === input.listingId && !item.paused);
    if (!listing) return { ok: false as const, error: "That session is not available." };
    const option = findCoachingOption(listing, input.optionId);
    if (!option) return { ok: false as const, error: "Choose a coaching option." };
    if (option.priceType === "custom_quote") return { ok: false as const, error: "Message the coach for a custom quote." };
    const view = coachingView(listing);
    const answers = validateBookingAnswers(view.questions, input.answers);
    if (!answers.ok) return answers;
    const quantity = option.priceType === "fixed_package" ? 1 : Math.max(1, Math.min(20, Math.floor(input.quantity ?? 1) || 1));
    const sales = sellerFeeRecord(store, listing.sellerEmail, "coaching");
    const feeRate = commissionRate(sales.completedSales, sales.positiveRate);
    const totalUsd = isCustomCoachingListing(listing) ? optionSubtotal(option, quantity) : listing.priceUsd * (input.optionId ? quantity : 1);
    if (!(totalUsd > 0)) return { ok: false as const, error: "That session is not available." };
    const tipUsd = cleanTip(input.tipUsd);
    if (tipUsd === null) return { ok: false as const, error: "Enter a tip up to $500, or leave it blank." };
    const now = new Date();
    const order: CoachingOrder = {
      id: randomUUID(),
      orderId: orderCode(),
      buyerEmail: input.buyerEmail.trim().toLowerCase(),
      buyerName: input.buyerName.trim(),
      sellerEmail: listing.sellerEmail,
      sellerName: listing.sellerName,
      listingId: listing.id,
      gameSlug: listing.gameSlug,
      gameName: listing.gameSlug,
      title: option.name && option.id !== "legacy" ? `${listing.title} · ${option.name}` : listing.title,
      totalUsd,
      feeRate,
      feeUsd: totalUsd * feeRate,
      netUsd: totalUsd * (1 - feeRate),
      tipUsd,
      tippedAt: tipUsd > 0 ? now.toISOString() : undefined,
      status: "held",
      payment: holdPayment(totalUsd + tipUsd),
      createdAt: now.toISOString(),
      releaseAt: new Date(now.getTime() + AUTO_RELEASE_HOURS * 60 * 60 * 1000).toISOString(),
      optionId: option.id,
      optionName: option.name,
      quantity,
      preferredTime: input.preferredTime?.trim().slice(0, 120) || undefined,
      answers: answers.answers,
    };
    store.coachingOrders ??= [];
    store.coachingOrders.push(order);
    return { ok: true as const, order: viewCoachingOrder(order, input.buyerEmail) };
  });
}

function viewCoachingOrder(order: CoachingOrder, viewerEmail: string) {
  const viewer = viewerEmail.trim().toLowerCase();
  const sellerView = viewer === order.sellerEmail || isAdminEmail(viewer);
  if (sellerView) return order;
  const { feeRate, feeUsd, netUsd, ...buyer } = order;
  void feeRate;
  void feeUsd;
  void netUsd;
  return buyer;
}

export async function updateCoachingOrder(id: string, actorEmail: string, action: "sent" | "confirm" | "dispute") {
  return mutateStore((store) => {
    settle(store);
    const order = (store.coachingOrders ?? []).find((item) => item.id === id || item.orderId === id);
    if (!order) return { ok: false as const, error: "Order not found." };
    const actor = actorEmail.trim().toLowerCase();
    const now = new Date().toISOString();
    if (action === "sent") {
      if (actor !== order.sellerEmail) return { ok: false as const, error: "Only the coach can mark this started." };
      if (order.status === "paid") {
        order.status = "in_progress";
        order.sentAt = now;
      } else if (order.status === "held") {
        order.status = "delivering";
        order.sentAt = now;
      } else return { ok: false as const, error: "This session is not waiting to start." };
    } else if (action === "confirm") {
      if (actor !== order.buyerEmail) return { ok: false as const, error: "Only the buyer can confirm the session." };
      if (order.stripePaymentIntentId) {
        const queued = queueStripePayout(order, "This session cannot be confirmed.");
        if (!queued.ok) return queued;
        return { ok: true as const, order: viewCoachingOrder(order, actor), payout: queued.payout };
      }
      if (order.status !== "held" && order.status !== "delivering") return { ok: false as const, error: "This session cannot be confirmed." };
      order.status = "delivered";
      order.deliveredAt = now;
      order.releasedAt = now;
      order.payment = releasePayment(order.payment);
    } else {
      if (actor !== order.buyerEmail && actor !== order.sellerEmail) return { ok: false as const, error: "Only the buyer or coach can dispute." };
      if (finishedStatus(order.status)) return { ok: false as const, error: "This session cannot be disputed." };
      order.status = "disputed";
      order.payoutDue = false;
      order.disputedAt = now;
    }
    return { ok: true as const, order: viewCoachingOrder(order, actor) };
  });
}

function completedAtOf(order: { deliveredAt?: string; releasedAt?: string; createdAt: string }) {
  return order.deliveredAt || order.releasedAt || order.createdAt;
}

function payableTipUsd(order: { tipUsd?: number; totalUsd?: number; buyerTotalUsd?: number; stripePaymentIntentId?: string }) {
  const tip = order.tipUsd ?? 0;
  if (!(tip > 0) || !order.stripePaymentIntentId || order.buyerTotalUsd == null || order.totalUsd == null) return 0;
  if (order.buyerTotalUsd + 0.009 < order.totalUsd + tip) return 0;
  return tip;
}

function cleanTip(value: number | undefined) {
  if (value === undefined || value === 0) return 0;
  if (!Number.isFinite(value) || value < 0 || value > 500) return null;
  return Math.round(value * 100) / 100;
}

function pushOrderEarnings(
  completed: { netUsd: number; completedAt: string; availableAt?: string }[],
  order: { sellerEmail: string; status: string; netUsd: number; tipUsd?: number; tippedAt?: string; deliveredAt?: string; releasedAt?: string; createdAt: string },
  email: string,
) {
  if (order.sellerEmail !== email) return;
  if (!isCompletedSale(order)) return;
  const completedAt = completedAtOf(order);
  completed.push({ netUsd: order.netUsd, completedAt });
  const tip = payableTipUsd(order);
  if (tip > 0) {
    const tippedAt = order.tippedAt && Date.parse(order.tippedAt) > Date.parse(completedAt) ? order.tippedAt : completedAt;
    completed.push({ netUsd: tip, completedAt: tippedAt });
  }
}

function pushAccountHold(
  completed: { netUsd: number; completedAt: string; availableAt?: string }[],
  order: { sellerEmail: string; status: string; netUsd: number; tipUsd?: number; releasedAt?: string; stripeTransferId?: string; releaseAt: string; deliveredAt?: string; createdAt: string },
  email: string,
) {
  if (order.sellerEmail !== email) return;
  if (order.status !== "delivered" || order.releasedAt || order.stripeTransferId) return;
  completed.push({
    netUsd: order.netUsd + payableTipUsd(order),
    completedAt: order.deliveredAt || order.createdAt,
    availableAt: order.releaseAt,
  });
}

function balanceFor(store: Store, email: string, kind: "seller" | "coach" | "booster"): PayoutBalance {
  const completed: { netUsd: number; completedAt: string; availableAt?: string }[] = [];
  if (kind === "seller") {
    for (const order of store.orders) pushOrderEarnings(completed, order, email);
    for (const order of store.boostOrders ?? []) pushOrderEarnings(completed, order, email);
    for (const order of store.accountOrders ?? []) {
      pushOrderEarnings(completed, order, email);
      pushAccountHold(completed, order, email);
    }
  }
  if (kind === "coach") {
    for (const order of store.coachingOrders ?? []) pushOrderEarnings(completed, order, email);
  }
  if (kind === "booster") {
    for (const job of store.boostJobs ?? []) {
      if (job.claimedByEmail !== email || job.status !== "completed" || !job.completedAt) continue;
      completed.push({ netUsd: job.payoutUsd ?? 0, completedAt: job.completedAt });
      const tip = tipPayout(job.tipUsd ?? 0);
      if (tip > 0) {
        const tippedAt = job.tippedAt && Date.parse(job.tippedAt) > Date.parse(job.completedAt) ? job.tippedAt : job.completedAt;
        completed.push({ netUsd: tip, completedAt: tippedAt });
      }
    }
  }
  const stamps = [
    ...store.applications.filter((item) => item.email === email).map((item) => item.createdAt),
    ...(store.staffApplications ?? []).filter((item) => item.email === email).map((item) => item.createdAt),
  ].sort();
  return payoutBalance({ completed, joinedAt: stamps[0] ?? null });
}

const boostSeeds = [
  { gameName: "Valorant", summary: "Gold 2 to Platinum 1", priceUsd: 48 },
  { gameName: "League of Legends", summary: "Five placement games", priceUsd: 36 },
  { gameName: "Apex Legends", summary: "Ranked climb, 200 RP", priceUsd: 42 },
  { gameName: "Counter-Strike 2", summary: "Premier 8,000 to 10,000", priceUsd: 55 },
];

function ensureBoostJobs(store: Store) {
  store.boostJobs ??= [];
  if (store.boostJobs.length > 0) return;
  const createdAt = new Date().toISOString();
  for (const seed of boostSeeds) {
    store.boostJobs.push({ id: randomUUID(), ...seed, status: "open", createdAt });
  }
}

function approvedBooster(store: Store, email: string) {
  return store.applications.some((item) => item.email === email && item.status === "approved" && item.desk === "boosting");
}

function boosterStats(store: Store, email: string) {
  const sales = sellerFeeRecord(store, email, "boosting");
  return { completedOrders: sales.completedSales, positiveRate: sales.positiveRate, keep: boostingKeep(sales.completedSales, sales.positiveRate) };
}

export async function boosterDesk(email: string) {
  return mutateStore((store) => {
    settle(store);
    ensureBoostJobs(store);
    const normalized = email.trim().toLowerCase();
    const application = store.applications.find((item) => item.email === normalized && item.desk === "boosting") ?? null;
    const stats = boosterStats(store, normalized);
    const jobs = (store.boostJobs ?? []).map((job) => ({
      ...job,
      offerUsd: job.status === "open" ? Math.round(job.priceUsd * stats.keep * 100) / 100 : job.payoutUsd ?? null,
    }));
    return {
      application,
      keepRate: stats.keep,
      balance: balanceFor(store, normalized, "booster"),
      jobs: application?.status === "approved" ? jobs : jobs.filter((job) => job.status === "open").map((job) => ({ id: job.id, gameName: job.gameName, summary: job.summary, priceUsd: job.priceUsd, status: job.status, offerUsd: job.offerUsd })),
    };
  });
}

export async function claimBoostJob(email: string, id: string) {
  return mutateStore((store) => {
    settle(store);
    ensureBoostJobs(store);
    const booster = email.trim().toLowerCase();
    if (!approvedBooster(store, booster)) return { ok: false as const, error: "Apply and wait for approval before you claim an order." };
    const job = (store.boostJobs ?? []).find((item) => item.id === id);
    if (!job || job.status !== "open") return { ok: false as const, error: "That order is no longer open." };
    const stats = boosterStats(store, booster);
    job.status = "claimed";
    job.claimedByEmail = booster;
    job.claimedAt = new Date().toISOString();
    job.payoutUsd = Math.round(job.priceUsd * stats.keep * 100) / 100;
    return { ok: true as const, job };
  });
}

export async function openCheckoutBoostJob(input: { orderId: string; gameName: string; summary: string; priceUsd: number; tipUsd?: number }) {
  return mutateStore((store) => {
    ensureBoostJobs(store);
    const existing = (store.boostJobs ?? []).find((job) => job.customerOrderId === input.orderId);
    if (existing) return { ok: true as const, job: existing };
    const tipUsd = cleanTip(input.tipUsd);
    if (tipUsd === null) return { ok: false as const, error: "Enter a tip up to $500, or leave it blank." };
    if (!(input.priceUsd > 0) || input.summary.trim().length < 2) return { ok: false as const, error: "That order cannot be listed." };
    const job: BoostJob = {
      id: randomUUID(),
      gameName: input.gameName.trim() || "Order",
      summary: input.summary.trim(),
      priceUsd: Math.round(input.priceUsd * 100) / 100,
      tipUsd,
      tippedAt: tipUsd > 0 ? new Date().toISOString() : undefined,
      customerOrderId: input.orderId,
      status: "open",
      createdAt: new Date().toISOString(),
    };
    store.boostJobs ??= [];
    store.boostJobs.push(job);
    return { ok: true as const, job };
  });
}

export async function addCurrencyTip(_id: string, _buyerEmail: string, _tipUsd: number) {
  return { ok: false as const, error: "Add a tip at checkout. A tip after purchase is not charged to the card." };
}

export async function addCoachingTip(_id: string, _buyerEmail: string, _tipUsd: number) {
  return { ok: false as const, error: "Add a tip at checkout. A tip after purchase is not charged to the card." };
}

export async function completeBoostJob(email: string, id: string) {
  return mutateStore((store) => {
    const booster = email.trim().toLowerCase();
    const job = (store.boostJobs ?? []).find((item) => item.id === id && item.claimedByEmail === booster);
    if (!job || job.status !== "claimed") return { ok: false as const, error: "Claim the order before you mark it complete." };
    job.status = "completed";
    job.completedAt = new Date().toISOString();
    return { ok: true as const, job, balance: balanceFor(store, booster, "booster") };
  });
}

const roleDesk: Record<StaffRole, SellerDesk> = {
  booster: "boosting",
  coach: "coaching",
  accounts: "accounts",
  currency: "currency",
};

export function grantStaffRoles(store: Store, application: StaffApplication) {
  const now = new Date().toISOString();
  for (const role of application.roles) {
    const desk = roleDesk[role];
    const existing = store.applications.find((item) => item.email === application.email && item.desk === desk && item.status !== "rejected");
    if (existing) {
      existing.status = "approved";
      existing.reviewedAt = now;
      continue;
    }
    store.applications.push({
      id: randomUUID(),
      email: application.email,
      name: application.signedName,
      discord: application.discord,
      games: application.games.join(", "),
      experience: application.rankProof,
      desk,
      status: "approved",
      createdAt: application.createdAt,
      reviewedAt: now,
    });
  }
}

export async function registerSeller(email: string, name: string) {
  return mutateStore((store) => {
    const sellerEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sellerEmail)) return { ok: false as const, error: "Enter a valid email." };
    const now = new Date().toISOString();
    const sellerName = name.trim() || sellerEmail;
    for (const desk of ["currency", "accounts", "coaching", "boosting"] as const) {
      const existing = store.applications.find((item) => item.email === sellerEmail && item.desk === desk);
      if (existing) {
        existing.status = "approved";
        existing.reviewedAt = now;
        existing.name = sellerName;
        continue;
      }
      store.applications.push({
        id: randomUUID(),
        email: sellerEmail,
        name: sellerName,
        discord: "",
        games: "",
        experience: `Seller signup. Agreement v1 accepted at ${now}.`,
        desk,
        status: "approved",
        createdAt: now,
        reviewedAt: now,
      });
    }
    return { ok: true as const };
  });
}

export async function saveAccountListing(
  email: string,
  input: Omit<AccountListing, "id" | "sellerEmail" | "sellerName" | "createdAt" | "paused"> & { id?: string },
) {
  return mutateStore((store) => {
    const sellerEmail = email.trim().toLowerCase();
    const approved = store.applications.some((item) => item.email === sellerEmail && item.status === "approved" && item.desk === "accounts");
    if (!approved) return { ok: false as const, error: "Create a seller account before you list." };
    if (!getGame(input.gameSlug)) return { ok: false as const, error: "Choose a game." };
    if (!supportsCategory(input.gameSlug, "accounts")) return { ok: false as const, error: "This game does not sell accounts." };
    const title = input.title.trim();
    const description = (input.description ?? "").trim();
    if (title.length < 3 || title.length > 160 || !(input.priceUsd > 0) || input.priceUsd > 100_000) {
      return { ok: false as const, error: "Add a game, title, and price." };
    }
    if (description.length > 2000) return { ok: false as const, error: "Description can be up to 2,000 characters." };
    store.accountListings ??= [];
    const application = store.applications.find((item) => item.email === sellerEmail && item.desk === "accounts" && item.status === "approved");
    const existing = input.id ? store.accountListings.find((item) => item.id === input.id && item.sellerEmail === sellerEmail) : undefined;
    if (input.id && !existing) return { ok: false as const, error: "Listing not found." };
    const listing: AccountListing = {
      id: existing?.id ?? randomUUID(),
      sellerEmail,
      sellerName: application?.name || sellerEmail,
      gameSlug: input.gameSlug,
      title,
      rank: input.rank.trim() || "Unranked",
      region: input.region.trim() || "Global",
      priceUsd: input.priceUsd,
      skins: (input.skins ?? "").trim(),
      agents: (input.agents ?? "").trim(),
      description,
      screenshots: httpsShots(input.screenshots),
      platform: input.platform?.trim() ?? "",
      server: input.server?.trim() || "Any",
      highlights: input.highlights?.trim() ?? "",
      stock: Math.max(1, Math.floor(input.stock || 1)),
      deliveryMode: input.deliveryMode === "instant" ? "instant" : "manual",
      deliveryEta: input.deliveryEta?.trim() ?? "",
      privateNote: input.privateNote?.trim() ?? "",
      spec: input.spec,
      deliveryMethod: input.deliveryMode === "instant" ? "Instant delivery" : (input.deliveryMethod ?? "").trim() || "Manual delivery",
      paused: existing?.paused ?? false,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    if (existing) Object.assign(existing, listing);
    else store.accountListings.push(listing);
    return { ok: true as const, listing };
  });
}

export async function deleteAccountListing(email: string, id: string) {
  return mutateStore((store) => {
    const seller = email.trim().toLowerCase();
    const before = (store.accountListings ?? []).length;
    store.accountListings = (store.accountListings ?? []).filter((item) => !(item.id === id && item.sellerEmail === seller));
    if ((store.accountListings ?? []).length === before) return { ok: false as const, error: "Listing not found." };
    return { ok: true as const };
  });
}

export async function setAccountListingPaused(email: string, id: string, paused: boolean) {
  return mutateStore((store) => {
    const listing = (store.accountListings ?? []).find((item) => item.id === id && item.sellerEmail === email.trim().toLowerCase());
    if (!listing) return { ok: false as const, error: "Listing not found." };
    listing.paused = paused;
    return { ok: true as const, listing };
  });
}

function approvedSeller(store: Store, email: string) {
  return store.applications.some((item) => item.email === email && item.status === "approved");
}

function ensureBoostingDesk(store: Store, email: string) {
  const existing = store.applications.find((item) => item.email === email && item.desk === "boosting" && item.status !== "rejected");
  if (existing) {
    if (existing.status !== "approved") {
      existing.status = "approved";
      existing.reviewedAt = new Date().toISOString();
    }
    return existing;
  }
  const source = store.applications.find((item) => item.email === email && item.status === "approved");
  const now = new Date().toISOString();
  const application: SellerApplication = {
    id: randomUUID(),
    email,
    name: source?.name || email,
    discord: source?.discord ?? "",
    games: source?.games ?? "",
    experience: source?.experience ?? `Seller signup. Agreement v1 accepted at ${now}.`,
    desk: "boosting",
    status: "approved",
    createdAt: source?.createdAt ?? now,
    reviewedAt: now,
  };
  store.applications.push(application);
  return application;
}

export async function saveBoostListing(
  email: string,
  input: { id?: string; gameSlug: string; title: string; priceUsd: number; server: string; currentRank?: string; targetRank?: string; service: string; description?: string; eta?: string; screenshots?: string[]; privateNote?: string; spec?: ListingSpec; rankStepPrices?: Record<string, number>; rpPricePerBlock?: number; streamEnabled?: boolean; streamBoosters?: ListingSpec["streamBoosters"] },
) {
  return mutateStore((store) => {
    settle(store);
    const sellerEmail = email.trim().toLowerCase();
    if (!approvedSeller(store, sellerEmail)) return { ok: false as const, error: "Create a seller account before you list." };
    if (!getGame(input.gameSlug)) return { ok: false as const, error: "Choose a game." };
    if (!supportsCategory(input.gameSlug, "boosting")) return { ok: false as const, error: "This game does not offer boosting." };
    const service = input.service.trim();
    const rankPrices = input.rankStepPrices ?? input.spec?.rankStepPrices;
    const rpPrice = input.rpPricePerBlock ?? input.spec?.rpPricePerBlock;
    const usesSlider = listingUsesRankSlider(input.gameSlug, service);
    if (usesSlider) {
      const valid = validateRankPrices(input.gameSlug, service, rankPrices, rpPrice);
      if (!valid.ok) return valid;
    }
    const startPrice = usesSlider ? startingRankPrice(input.gameSlug, service, rankPrices, rpPrice) : input.priceUsd;
    if (input.title.trim().length < 3 || input.title.trim().length > 160 || !(Number(startPrice) > 0) || Number(startPrice) > 100_000 || service.length < 2) {
      return { ok: false as const, error: "Add a game, title, what you offer, and a price." };
    }
    if ((input.description ?? "").trim().length > 2000) return { ok: false as const, error: "Description can be up to 2,000 characters." };
    const streamEnabled = Boolean(input.streamEnabled ?? input.spec?.streamEnabled);
    const streamBoosters = streamEnabled ? cleanStreamBoosters(input.streamBoosters ?? input.spec?.streamBoosters) : [];
    if (streamEnabled && streamBoosters.length === 0) return { ok: false as const, error: "Add at least one booster with a stream link and watch code." };
    const application = ensureBoostingDesk(store, sellerEmail);
    store.boostListings ??= [];
    const existing = input.id ? store.boostListings.find((item) => item.id === input.id && item.sellerEmail === sellerEmail) : undefined;
    if (input.id && !existing) return { ok: false as const, error: "Listing not found." };
    const server = input.server.trim();
    const listing: BoostListing = {
      id: existing?.id ?? randomUUID(),
      sellerEmail,
      sellerName: application.name,
      gameSlug: input.gameSlug,
      title: input.title.trim(),
      priceUsd: Number(startPrice),
      server: !server || isAnyServer(server) ? "Any" : server,
      currentRank: input.currentRank?.trim() ?? "",
      targetRank: input.targetRank?.trim() ?? "",
      service,
      description: input.description?.trim() ?? "",
      eta: deliveryWindow(input.eta),
      screenshots: httpsShots(input.screenshots),
      privateNote: "",
      spec: uniqueRaidRuns(cleanSpec({ ...(input.spec ?? {}), rankStepPrices: usesSlider ? rankPrices : undefined, rpPricePerBlock: usesSlider ? rpPrice : undefined, streamEnabled, streamBoosters })),
      rankStepPrices: usesSlider ? rankPrices : undefined,
      rpPricePerBlock: usesSlider ? rpPrice : undefined,
      streamEnabled,
      paused: existing?.paused ?? false,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    if (existing) Object.assign(existing, listing);
    else store.boostListings.push(listing);
    return { ok: true as const, listing };
  });
}

export async function deleteBoostListing(email: string, id: string) {
  return mutateStore((store) => {
    const seller = email.trim().toLowerCase();
    const before = (store.boostListings ?? []).length;
    store.boostListings = (store.boostListings ?? []).filter((item) => !(item.id === id && item.sellerEmail === seller));
    if ((store.boostListings ?? []).length === before) return { ok: false as const, error: "Listing not found." };
    return { ok: true as const };
  });
}

export async function setBoostListingPaused(email: string, id: string, paused: boolean) {
  return mutateStore((store) => {
    const listing = (store.boostListings ?? []).find((item) => item.id === id && item.sellerEmail === email.trim().toLowerCase());
    if (!listing) return { ok: false as const, error: "Listing not found." };
    listing.paused = paused;
    return { ok: true as const, listing };
  });
}

function viewBoostOrder(order: BoostOrder, viewerEmail: string) {
  const viewer = viewerEmail.trim().toLowerCase();
  if (viewer === order.sellerEmail || isAdminEmail(viewer)) return order;
  const { feeRate, feeUsd, netUsd, ...buyer } = order;
  void feeRate;
  void feeUsd;
  void netUsd;
  return buyer;
}

export async function getBoostOrder(id: string, viewerEmail: string) {
  return mutateStore((store) => {
    settle(store);
    const order = (store.boostOrders ?? []).find((item) => item.id === id || item.orderId === id);
    return order ? viewBoostOrder(order, viewerEmail) : null;
  });
}

export async function placeBoostOrder(input: { buyerEmail: string; buyerName: string; listingId: string; tipUsd?: number; raidRunId?: string; slots?: number; currentRank?: string; desiredRank?: string; currentRp?: number; desiredRp?: number; rankMode?: "rank" | "rp" }) {
  return mutateStore((store) => {
    settle(store);
    const listing = (store.boostListings ?? []).find((item) => item.id === input.listingId && !item.paused);
    if (!listing) return { ok: false as const, error: "That offer is not available." };
    const run = input.raidRunId ? listing.spec?.raidRuns?.find((item) => item.id === input.raidRunId) : undefined;
    const slots = run ? Math.floor(input.slots ?? 1) : 1;
    if (input.raidRunId && (!run || !Number.isInteger(slots) || slots < 1 || run.openSlots < slots || Date.parse(run.startUtc) <= Date.now())) {
      return { ok: false as const, error: "That raid run is no longer open." };
    }
    if (run) run.openSlots -= slots;
    const sales = sellerFeeRecord(store, listing.sellerEmail, "boosting");
    const keep = boostingKeep(sales.completedSales, sales.positiveRate);
    const feeRate = commissionRate(sales.completedSales, sales.positiveRate);
    let totalUsd = run ? Math.round(run.pricePerSlotUsd * slots * 100) / 100 : listing.priceUsd;
    if (!run && listingUsesRankSlider(listing.gameSlug, listing.service)) {
      const priced = priceRankSelection({
        gameSlug: listing.gameSlug,
        serviceType: listing.service,
        rankStepPrices: listingRankPrices(listing),
        rpPricePerBlock: listingRpPrice(listing),
        currentRank: input.currentRank,
        desiredRank: input.desiredRank,
        currentRp: input.currentRp,
        desiredRp: input.desiredRp,
        mode: input.rankMode,
      });
      if (!priced.ok) return priced;
      totalUsd = priced.usd;
    }
    const tipUsd = cleanTip(input.tipUsd);
    if (tipUsd === null) return { ok: false as const, error: "Enter a tip up to $500, or leave it blank." };
    const netUsd = Math.round(totalUsd * keep * 100) / 100;
    const now = new Date();
    const order: BoostOrder = {
      id: randomUUID(),
      orderId: orderCode(),
      buyerEmail: input.buyerEmail.trim().toLowerCase(),
      buyerName: input.buyerName.trim(),
      sellerEmail: listing.sellerEmail,
      sellerName: listing.sellerName,
      listingId: listing.id,
      gameSlug: listing.gameSlug,
      gameName: getGame(listing.gameSlug)?.name ?? listing.gameSlug,
      title: listing.title,
      server: listing.server,
      currentRank: input.currentRank?.trim() || listing.currentRank,
      targetRank: input.desiredRank?.trim() || listing.targetRank,
      service: listing.service,
      totalUsd,
      feeRate,
      feeUsd: Math.round((totalUsd - netUsd) * 100) / 100,
      netUsd,
      tipUsd,
      tippedAt: tipUsd > 0 ? now.toISOString() : undefined,
      raidRunId: run?.id,
      raidRunLabel: run ? `${run.raidName} · ${run.difficulty} · ${run.startUtc}` : undefined,
      raidSlots: run ? slots : undefined,
      status: "held",
      payment: holdPayment(totalUsd + tipUsd),
      createdAt: now.toISOString(),
      releaseAt: new Date(now.getTime() + AUTO_RELEASE_HOURS * 60 * 60 * 1000).toISOString(),
    };
    store.boostOrders ??= [];
    store.boostOrders.push(order);
    return { ok: true as const, order: viewBoostOrder(order, input.buyerEmail) };
  });
}

export async function updateBoostOrder(id: string, actorEmail: string, action: "sent" | "confirm" | "dispute") {
  return mutateStore((store) => {
    settle(store);
    const order = (store.boostOrders ?? []).find((item) => item.id === id || item.orderId === id);
    if (!order) return { ok: false as const, error: "Order not found." };
    const actor = actorEmail.trim().toLowerCase();
    const now = new Date().toISOString();
    if (action === "sent") {
      if (actor !== order.sellerEmail) return { ok: false as const, error: "Only the seller can mark this sent." };
      if (order.status === "paid") {
        order.status = "in_progress";
        order.sentAt = now;
      } else if (order.status === "held") {
        order.status = "delivering";
        order.sentAt = now;
      } else return { ok: false as const, error: "This order is not waiting to start." };
    } else if (action === "confirm") {
      if (actor !== order.buyerEmail) return { ok: false as const, error: "Only the buyer can confirm the order." };
      if (order.stripePaymentIntentId) {
        const queued = queueStripePayout(order, "This order cannot be confirmed.");
        if (!queued.ok) return queued;
        return { ok: true as const, order: viewBoostOrder(order, actor), payout: queued.payout };
      }
      if (order.status !== "held" && order.status !== "delivering") return { ok: false as const, error: "This order cannot be confirmed." };
      order.status = "delivered";
      order.deliveredAt = now;
      order.releasedAt = now;
      order.payment = releasePayment(order.payment);
    } else {
      if (actor !== order.buyerEmail && actor !== order.sellerEmail) return { ok: false as const, error: "Only the buyer or seller can dispute." };
      if (finishedStatus(order.status)) return { ok: false as const, error: "This order cannot be disputed." };
      order.status = "disputed";
      order.payoutDue = false;
      order.disputedAt = now;
    }
    return { ok: true as const, order: viewBoostOrder(order, actor) };
  });
}

type Sale = MarketplaceOrder | CoachingOrder | BoostOrder | AccountOrder | PlatformCharge;

function salesOf(store: Store): Sale[] {
  return [...store.orders, ...(store.coachingOrders ?? []), ...(store.boostOrders ?? []), ...(store.accountOrders ?? []), ...(store.platformCharges ?? [])];
}

function findSale(store: Store, match: { id?: string; orderId?: string; sessionId?: string; paymentIntentId?: string }) {
  return salesOf(store).find((order) => {
    if (match.id && (order.id === match.id || order.orderId === match.id)) return true;
    if (match.orderId && order.orderId === match.orderId) return true;
    if (match.sessionId && order.stripeSessionId === match.sessionId) return true;
    if (match.paymentIntentId && order.stripePaymentIntentId === match.paymentIntentId) return true;
    return false;
  });
}

function paidLabel() {
  return { mode: "stripe" as const, state: "held" as const, label: "Paid. Funds stay with the site until delivery is confirmed." };
}

export async function stampPendingPayment(id: string, quote: { totalUsd: number; handlingFeeUsd: number; paymentFeeUsd: number }, method: BuyerPaymentMethod) {
  return mutateStore((store) => {
    const order = findSale(store, { id });
    if (!order) return { ok: false as const, error: "Order not found." };
    order.status = "pending_payment";
    order.buyerTotalUsd = quote.totalUsd;
    order.handlingFeeUsd = quote.handlingFeeUsd;
    order.paymentFeeUsd = quote.paymentFeeUsd;
    order.paymentMethod = method;
    order.payment = { mode: "stripe", state: "held", amountUsd: quote.totalUsd, label: "Waiting for the card payment." };
    return { ok: true as const, order };
  });
}

export async function attachStripeSession(id: string, sessionId: string) {
  return mutateStore((store) => {
    const order = findSale(store, { id });
    if (!order) return { ok: false as const, error: "Order not found." };
    order.stripeSessionId = sessionId;
    return { ok: true as const };
  });
}

export async function markStripePaid(match: { sessionId?: string; paymentIntentId?: string; orderId?: string }, paymentIntentId: string, chargeId: string | null) {
  return mutateStore((store) => {
    const order = findSale(store, match);
    if (!order) return { ok: false as const };
    if (!order.stripePaymentIntentId) order.stripePaymentIntentId = paymentIntentId;
    if (chargeId && !order.stripeChargeId) order.stripeChargeId = chargeId;
    if (order.status === "pending_payment" || order.status === "held") {
      order.status = order.sellerEmail ? "paid" : "completed";
      order.payment = order.sellerEmail
        ? { ...paidLabel(), amountUsd: order.buyerTotalUsd ?? order.payment.amountUsd }
        : { mode: "stripe", state: "released", amountUsd: order.buyerTotalUsd ?? order.payment.amountUsd, label: "Paid to the site." };
      if (!order.sellerEmail) order.releasedAt = new Date().toISOString();
    }
    return { ok: true as const, status: order.status };
  });
}

export async function markStripeRefunded(paymentIntentId: string) {
  return mutateStore((store) => {
    const order = findSale(store, { paymentIntentId });
    if (!order || order.status === "refunded") return { ok: true as const };
    order.status = "refunded";
    order.payoutDue = false;
    order.payment = { ...order.payment, mode: "stripe", state: "released", label: "Refunded." };
    restoreAccountListing(store, order);
    restoreCurrencyStock(store, order);
    restoreRaidSlot(store, order);
    return { ok: true as const };
  });
}

export async function markStripeDisputed(paymentIntentId: string) {
  return mutateStore((store) => {
    const order = findSale(store, { paymentIntentId });
    if (!order || order.status === "disputed") return { ok: true as const };
    order.status = "disputed";
    order.payoutDue = false;
    order.disputedAt = new Date().toISOString();
    return { ok: true as const };
  });
}

export async function listDuePayouts() {
  return mutateStore((store) => {
    settle(store);
    return salesOf(store)
      .filter((order) => order.payoutDue && order.sellerEmail && order.stripePaymentIntentId && !order.stripeTransferId && order.status !== "disputed" && order.status !== "refunded" && order.status !== "completed")
      .map((order) => ({
        id: order.id,
        orderId: order.orderId,
        sellerEmail: order.sellerEmail as string,
        amountUsd: Math.round((order.netUsd + payableTipUsd(order)) * 100) / 100,
        paymentIntentId: order.stripePaymentIntentId as string,
        chargeId: order.stripeChargeId ?? null,
      }));
  });
}

export async function recordStripeTransfer(id: string, transferId: string) {
  return mutateStore((store) => {
    const order = findSale(store, { id });
    if (!order) return { ok: false as const, error: "Order not found." };
    if (order.stripeTransferId) return { ok: true as const, order };
    order.stripeTransferId = transferId;
    order.payoutDue = false;
    order.status = "completed";
    order.releasedAt = new Date().toISOString();
    order.payment = releasePayment({ ...order.payment, label: "Transferred to the seller." });
    return { ok: true as const, order };
  });
}

export async function orderForRefund(id: string) {
  return mutateStore((store) => {
    settle(store);
    const order = findSale(store, { id });
    if (!order) return { ok: false as const, error: "Order not found." };
    if (order.stripeTransferId || order.status === "completed" || order.status === "released") {
      return { ok: false as const, error: "This order was already transferred. Refund it in Stripe only before the transfer." };
    }
    if (!order.stripePaymentIntentId) return { ok: false as const, error: "This order has no card payment." };
    if (order.status === "refunded") return { ok: false as const, error: "This order is already refunded." };
    return { ok: true as const, paymentIntentId: order.stripePaymentIntentId, orderId: order.orderId };
  });
}

function restoreAccountListing(store: Store, order: Sale) {
  if (!("listingId" in order) || !order.listingId) return;
  const listing = (store.accountListings ?? []).find((item) => item.id === order.listingId);
  if (!listing) return;
  if (listing.paused) {
    listing.paused = false;
    if ((listing.stock ?? 0) < 1) listing.stock = 1;
  } else listing.stock = (listing.stock ?? 1) + 1;
}

function restoreCurrencyStock(store: Store, order: Sale) {
  if (!("amount" in order) || !("listingId" in order)) return;
  const listing = store.listings.find((item) => item.id === order.listingId);
  if (listing && typeof order.amount === "number") listing.stock += order.amount;
}

function restoreRaidSlot(store: Store, order: Sale) {
  if (!("raidRunId" in order) || !order.raidRunId || !("listingId" in order) || !order.listingId) return;
  const listing = (store.boostListings ?? []).find((item) => item.id === order.listingId);
  const run = listing?.spec?.raidRuns?.find((item) => item.id === order.raidRunId);
  const slots = "raidSlots" in order && typeof order.raidSlots === "number" && order.raidSlots > 0 ? order.raidSlots : 1;
  if (run) run.openSlots += slots;
}

export async function expirePendingCheckout(match: { sessionId?: string; paymentIntentId?: string; orderId?: string }) {
  return mutateStore((store) => {
    const order = findSale(store, match);
    if (!order || order.status !== "pending_payment") return { ok: true as const };
    order.status = "expired";
    order.payoutDue = false;
    order.payment = { ...order.payment, state: "released", label: "Checkout expired before payment." };
    restoreAccountListing(store, order);
    restoreCurrencyStock(store, order);
    restoreRaidSlot(store, order);
    return { ok: true as const };
  });
}

export async function placeAccountOrder(input: { buyerEmail: string; buyerName: string; listingId: string; tipUsd?: number }) {
  return mutateStore((store) => {
    settle(store);
    const listing = (store.accountListings ?? []).find((item) => item.id === input.listingId && !item.paused);
    if (!listing) return { ok: false as const, error: "That account is not available." };
    const sales = sellerFeeRecord(store, listing.sellerEmail, "accounts");
    const feeRate = commissionRate(sales.completedSales, sales.positiveRate);
    const totalUsd = listing.priceUsd;
    const tipUsd = cleanTip(input.tipUsd);
    if (tipUsd === null) return { ok: false as const, error: "Enter a tip up to $500, or leave it blank." };
    const netUsd = Math.round(totalUsd * (1 - feeRate) * 100) / 100;
    const now = new Date();
    const order: AccountOrder = {
      id: randomUUID(),
      orderId: orderCode(),
      buyerEmail: input.buyerEmail.trim().toLowerCase(),
      buyerName: input.buyerName.trim(),
      sellerEmail: listing.sellerEmail,
      sellerName: listing.sellerName,
      listingId: listing.id,
      gameSlug: listing.gameSlug,
      gameName: getGame(listing.gameSlug)?.name ?? listing.gameSlug,
      title: listing.title,
      totalUsd,
      feeRate,
      feeUsd: Math.round((totalUsd - netUsd) * 100) / 100,
      netUsd,
      tipUsd,
      tippedAt: tipUsd > 0 ? now.toISOString() : undefined,
      deliveryMode: listing.deliveryMode === "instant" ? "instant" : "manual",
      privateNote: listing.deliveryMode === "instant" ? listing.privateNote?.trim() || undefined : undefined,
      status: "pending_payment",
      payment: { mode: "stripe", state: "held", amountUsd: totalUsd + tipUsd, label: "Waiting for the card payment." },
      createdAt: now.toISOString(),
      releaseAt: new Date(now.getTime() + AUTO_RELEASE_HOURS * 60 * 60 * 1000).toISOString(),
    };
    const left = listing.stock ?? 1;
    if (left > 1) listing.stock = left - 1;
    else listing.paused = true;
    store.accountOrders ??= [];
    store.accountOrders.push(order);
    return { ok: true as const, order: viewAccountOrder(order, input.buyerEmail) };
  });
}

function viewAccountOrder(order: AccountOrder, viewerEmail: string) {
  const viewer = viewerEmail.trim().toLowerCase();
  const buyer = viewer === order.buyerEmail;
  const sellerView = viewer === order.sellerEmail || isAdminEmail(viewer);
  const { privateNote, feeRate, feeUsd, netUsd, ...rest } = order;
  if (sellerView) {
    const { privateNote: hidden, ...seller } = order;
    void hidden;
    return seller;
  }
  return buyer ? { ...rest, privateNote } : rest;
}

export async function getAccountOrder(id: string, viewerEmail: string) {
  return mutateStore((store) => {
    settle(store);
    const order = (store.accountOrders ?? []).find((item) => item.id === id || item.orderId === id);
    if (!order) return null;
    const viewer = viewerEmail.trim().toLowerCase();
    if (viewer !== order.buyerEmail && viewer !== order.sellerEmail && !isAdminEmail(viewer)) return null;
    return viewAccountOrder(order, viewer);
  });
}

export async function listBuyerOrders(email: string) {
  const viewer = email.trim().toLowerCase();
  return mutateStore((store) => {
    settle(store);
    const rows: Array<{ id: string; orderId: string; kind: "accounts" | "boosting" | "coaching"; title: string; gameName: string; status: string; totalUsd: number; createdAt: string; buyerEmail: string; privateNote?: string; href: string }> = [];
    for (const order of store.accountOrders ?? []) {
      if (order.buyerEmail !== viewer) continue;
      const viewed = viewAccountOrder(order, viewer);
      rows.push({ id: order.id, orderId: order.orderId, kind: "accounts", title: order.title, gameName: order.gameName, status: order.status, totalUsd: order.totalUsd, createdAt: order.createdAt, buyerEmail: order.buyerEmail, privateNote: "privateNote" in viewed ? viewed.privateNote : undefined, href: `/accounts/orders/${order.id}` });
    }
    for (const order of store.boostOrders ?? []) {
      if (order.buyerEmail !== viewer) continue;
      rows.push({ id: order.id, orderId: order.orderId, kind: "boosting", title: order.title, gameName: order.gameName, status: order.status, totalUsd: order.totalUsd, createdAt: order.createdAt, buyerEmail: order.buyerEmail, href: `/boosting/orders/${order.id}` });
    }
    for (const order of store.coachingOrders ?? []) {
      if (order.buyerEmail !== viewer) continue;
      rows.push({ id: order.id, orderId: order.orderId, kind: "coaching", title: order.title, gameName: getGame(order.gameSlug)?.name ?? order.gameSlug, status: order.status, totalUsd: order.totalUsd, createdAt: order.createdAt, buyerEmail: order.buyerEmail, href: `/coaching/orders/${order.id}` });
    }
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
}

export async function updateAccountOrder(id: string, actorEmail: string, action: "sent" | "confirm" | "dispute") {
  return mutateStore((store) => {
    settle(store);
    const order = (store.accountOrders ?? []).find((item) => item.id === id || item.orderId === id);
    if (!order) return { ok: false as const, error: "Order not found." };
    const actor = actorEmail.trim().toLowerCase();
    const now = new Date().toISOString();
    if (action === "sent") {
      if (actor !== order.sellerEmail) return { ok: false as const, error: "Only the seller can mark this sent." };
      if (order.status === "paid") {
        order.status = "in_progress";
        order.sentAt = now;
      } else if (order.status === "held") {
        order.status = "delivering";
        order.sentAt = now;
      } else return { ok: false as const, error: "This order is not waiting to start." };
    } else if (action === "confirm") {
      if (actor !== order.buyerEmail) return { ok: false as const, error: "Only the buyer can confirm the order." };
      if (order.stripePaymentIntentId) {
        const queued = queueStripePayout(order, "This order cannot be confirmed.", ACCOUNT_PAYOUT_HOLD_DAYS);
        if (!queued.ok) return queued;
        return { ok: true as const, order: viewAccountOrder(order, actor), payout: false as const };
      }
      if (order.status !== "held" && order.status !== "delivering") return { ok: false as const, error: "This order cannot be confirmed." };
      order.status = "delivered";
      order.deliveredAt = now;
      order.releaseAt = new Date(Date.now() + ACCOUNT_PAYOUT_HOLD_DAYS * 24 * 60 * 60 * 1000).toISOString();
    } else {
      if (actor !== order.buyerEmail && actor !== order.sellerEmail) return { ok: false as const, error: "Only the buyer or seller can dispute." };
      if (finishedStatus(order.status)) return { ok: false as const, error: "This order cannot be disputed." };
      order.status = "disputed";
      order.payoutDue = false;
      order.disputedAt = now;
      restoreAccountListing(store, order);
    }
    return { ok: true as const, order: viewAccountOrder(order, actor), payout: false as const };
  });
}

export async function createPlatformCharge(input: { buyerEmail: string; buyerName: string; summary: string; subtotalUsd: number; tipUsd: number; method: BuyerPaymentMethod }) {
  const quote = checkoutQuote(input.subtotalUsd, input.method, input.tipUsd);
  return mutateStore((store) => {
    const now = new Date();
    const charge: PlatformCharge = {
      id: randomUUID(),
      orderId: orderCode(),
      buyerEmail: input.buyerEmail.trim().toLowerCase(),
      buyerName: input.buyerName.trim() || input.buyerEmail,
      summary: input.summary,
      totalUsd: quote.subtotalUsd,
      netUsd: 0,
      feeUsd: 0,
      feeRate: 0,
      tipUsd: quote.tipUsd,
      status: "pending_payment",
      payment: { mode: "stripe", state: "held", amountUsd: quote.totalUsd, label: "Waiting for the card payment." },
      createdAt: now.toISOString(),
      releaseAt: now.toISOString(),
      buyerTotalUsd: quote.totalUsd,
      handlingFeeUsd: quote.handlingFeeUsd,
      paymentFeeUsd: quote.paymentFeeUsd,
      paymentMethod: input.method,
    };
    store.platformCharges ??= [];
    store.platformCharges.push(charge);
    return { ok: true as const, order: charge };
  });
}
