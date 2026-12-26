import { createHash } from "node:crypto";

import { coachingView } from "@/lib/coaching-listing";
import { games, getGame } from "@/lib/catalog";
import { getCurrency } from "@/lib/currency-market";
import { catalogueServices, fromPriceUsd, getGameCatalogue } from "@/lib/game-catalogue";
import { describePresence, type PresenceStatus } from "@/lib/marketplace-config";
import { combinedSellerStats, sellerFeeRecord, withStore, type SellerDesk, type Store } from "@/lib/marketplace-store";
import { gameMatchesQuery } from "@/lib/game-aliases";
import { getGameSchema, isAnyServer, serverDisplay, specSummary, supportsCategory, type ListingSpec, type RaidRun } from "@/lib/game-schemas";
import { rankTrackFor } from "@/lib/rank-ladders";
import { listingRankPrices, listingRpPrice } from "@/lib/rank-price";
import { dedupeOfferChips } from "@/lib/offer-chips";
import { realArt } from "@/lib/real-art";
import { readSellerPresence } from "@/lib/seller-presence";

export type OfferKind = "boosting" | "accounts" | "currency" | "coaching";

export type OfferSeller = {
  id: string;
  name: string;
  completed: number;
  positiveLabel: string | null;
  presence: PresenceStatus;
  lastSeenLabel: string | null;
};

export type MarketCard = {
  id: string;
  kind: OfferKind;
  gameSlug: string;
  gameName: string;
  title: string;
  chips: string[];
  deliveries?: string[];
  server: string | null;
  service: string | null;
  priceUsd: number | null;
  priceAud: number | null;
  priceFrom: boolean;
  priceNote: string | null;
  href: string;
  seller: OfferSeller | null;
  createdAt?: string;
  art?: string;
  specs?: { label: string; value: string }[];
  priceCaption?: string | null;
  nextRun?: string | null;
  streamLive?: boolean;
};

export type MarketOffer = MarketCard & {
  art: string;
  detail: string;
  fields: { label: string; value: string }[];
  buy: "currency" | "coaching" | "account" | "boosting";
  currency?: { min: number; stock: number; per: number; perLabel: string };
  stock?: number;
  playMode?: string | null;
  instantDelivery?: boolean;
  screenshots?: string[];
  coaching?: ReturnType<typeof coachingView> & { sellerId: string | null };
  raidRuns?: RaidRun[];
  rankSlider?: {
    ranks: string[];
    apexRp: boolean;
    rankStepPrices: Record<string, number>;
    rpPricePerBlock?: number;
    serviceType: string;
    currentRank?: string;
    targetRank?: string;
  };
};

export type SellerProfile = {
  id: string;
  name: string;
  initials: string;
  tenure: string | null;
  sells: string[];
  completed: number;
  positiveLabel: string | null;
  presence: PresenceStatus;
  lastSeenLabel: string | null;
  reviewCount: number;
  positiveRate: number | null;
  memberSince: string | null;
  bio: string | null;
  reviews: SellerReview[];
  groups: { gameSlug: string; gameName: string; art: string; logo: string | null; offers: MarketCard[] }[];
  bannerUrl: string | null;
  avatarUrl: string | null;
  showcaseUrl: string | null;
  languages: string[];
  featuredListingIds: string[];
  followerCount: number;
  deliveryRate: number | null;
  responseLabel: string | null;
  streamLive?: boolean;
};

export type SellerReview = {
  id: string;
  rating: number;
  body: string;
  createdAt: string;
  gameName: string | null;
};

const kindLabel: Record<OfferKind, string> = {
  boosting: "Boosting",
  accounts: "Accounts",
  currency: "Currency",
  coaching: "Coaching",
};

const deskLabel: Record<SellerDesk, string> = {
  boosting: "Boosting",
  accounts: "Accounts",
  currency: "Currency",
  coaching: "Coaching",
};

export function sellerPublicId(email: string) {
  return createHash("sha256").update(`bfy:${email.trim().toLowerCase()}`).digest("hex").slice(0, 12);
}

function positiveLabel(completed: number, positiveRate: number) {
  if (completed <= 0) return null;
  return `${Math.round(positiveRate * 100)}% positive`;
}

function initials(name: string) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return letters || "S";
}

function tenure(iso: string | undefined) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const label = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date);
  return `On Boostersforyou since ${label}`;
}

function profileStats(store: Store, email: string) {
  const records = (["currency", "accounts", "boosting", "coaching"] as const).map((category) => sellerFeeRecord(store, email, category));
  const completed = records.reduce((sum, record) => sum + record.completedSales, 0);
  let rated = 0;
  for (const record of records) {
    if (record.completedSales <= 0) continue;
    rated += record.positiveRate > 0 ? record.completedSales / record.positiveRate : record.completedSales;
  }
  return { completed, positiveRate: rated === 0 ? 0 : completed / rated };
}

function publicGameText(value: string) {
  return value.replaceAll("Overwatch 2", "Overwatch");
}

function gameName(slug: string) {
  const known = getGameCatalogue(slug)?.name ?? getGame(slug)?.name ?? getCurrency(slug)?.name ?? getGameSchema(slug)?.name;
  if (known) return known;
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function gameArt(slug: string) {
  return realArt(slug).hero?.path ?? getCurrency(slug)?.art ?? `/art/${slug}.jpg`;
}

function sellerOf(store: Store, email: string, name: string, presence: Map<string, string>): OfferSeller {
  const stats = combinedSellerStats(store, email);
  const seen = describePresence(presence.get(email.trim().toLowerCase()) ?? null);
  return {
    id: sellerPublicId(email),
    name,
    completed: stats.completed,
    positiveLabel: positiveLabel(stats.completed, stats.positiveRate),
    presence: seen.status,
    lastSeenLabel: seen.lastSeenLabel,
  };
}

function siteKind(category: string): OfferKind | null {
  const name = category.toLowerCase();
  if (name.includes("account")) return null;
  if (name.includes("coach")) return "coaching";
  if (name.includes("currency") || name.includes("gold")) return "currency";
  return "boosting";
}

function siteCards(gameSlug: string): MarketCard[] {
  const catalogue = getGameCatalogue(gameSlug);
  if (catalogue) {
    return catalogueServices(catalogue).map(({ category, service }) => {
      const price = fromPriceUsd(service);
      const chips = [category.name, service.estimate].filter((item) => item && item.trim().length > 0);
      return {
        id: `site:${gameSlug}:${service.slug}`,
        kind: "boosting" as const,
        gameSlug,
        gameName: catalogue.name,
        title: service.name,
        chips,
        server: service.regions.length === 1 ? service.regions[0] : null,
        service: category.name,
        priceUsd: price,
        priceAud: null,
        priceFrom: price != null && !service.fixedPrice,
        priceNote: null,
        priceCaption: price != null && !service.fixedPrice ? "from" : "total",
        href: `/games/${gameSlug}/${service.slug}`,
        seller: null,
        specs: cardSpecs([
          ["SERVICE", category.name],
          ["START", service.estimate],
          ["REGION", service.regions.length === 1 ? service.regions[0] : null],
        ]),
      };
    });
  }

  const game = getGame(gameSlug);
  if (!game) return [];
  return game.services.flatMap((service) => {
    const kind = siteKind(service.category);
    if (!kind) return [];
    return [
      {
        id: `site:${gameSlug}:${service.slug}`,
        kind,
        gameSlug,
        gameName: game.name,
        title: service.name,
        chips: [service.category, service.unit].filter(Boolean),
        server: null,
        service: service.category,
        priceUsd: null,
        priceAud: service.exampleFromAud,
        priceFrom: true,
        priceNote: null,
        priceCaption: "from",
        href: `/games/${gameSlug}/${service.slug}`,
        seller: null,
        specs: cardSpecs([
          ["SERVICE", service.category],
          ["UNIT", service.unit],
        ]),
      },
    ];
  });
}

function publicShots(list: string[] | undefined) {
  return (list ?? []).filter((item) => item.startsWith("https://") || item.startsWith("/api/listing-photos/"));
}

function isDeliveryLabel(value: string) {
  if (/^(instant delivery|manual delivery)$/i.test(value)) return true;
  if (/^within\b/i.test(value)) return true;
  if (/\d+\s*[–-]\s*\d+\s*days/i.test(value)) return true;
  return /mail|face-to-face|auction|escrow|courier|gift|trade/i.test(value);
}

function cardSpecs(rows: Array<[string, string | null | undefined]>, allowInstant = false) {
  const specs: { label: string; value: string }[] = [];
  const seen = new Set<string>();
  for (const [label, value] of rows) {
    const text = (value ?? "").trim();
    if (!text || text === "—" || text === "-") continue;
    if (!allowInstant && /^instant(\s+delivery)?$/i.test(text)) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    specs.push({ label, value: text });
    if (specs.length === 4) break;
  }
  return specs;
}

function nextRaidRun(runs: { startUtc: string; openSlots: number }[] | undefined) {
  const upcoming = (runs ?? [])
    .filter((run) => run.openSlots > 0 && Date.parse(run.startUtc) > Date.now())
    .sort((a, b) => Date.parse(a.startUtc) - Date.parse(b.startUtc));
  return upcoming[0]?.startUtc ?? null;
}

function deliveryParts(...values: Array<string | undefined>) {
  return [...new Set(values.flatMap((value) => (value ?? "").split(/[,·]/).map((item) => item.trim())).filter((item) => item && isDeliveryLabel(item)))];
}

function listingCards(store: Store, gameSlug?: string, presence: Map<string, string> = new Map()): MarketCard[] {
  const cards: MarketCard[] = [];
  for (const listing of store.listings) {
    if (listing.paused) continue;
    if (!supportsCategory(listing.gameSlug, "currency") || listing.gameSlug === "wow-classic-fresh" || listing.gameSlug === "season-of-discovery") continue;
    if (gameSlug && listing.gameSlug !== gameSlug) continue;
    const game = getCurrency(listing.gameSlug);
    const schemaCurrency = getGameSchema(listing.gameSlug)?.currency;
    const chips = dedupeOfferChips([serverDisplay(listing.spec?.realm || listing.server, listing.spec?.realmType), listing.spec?.faction, listing.faction, listing.deliveryTime, ...specSummary(listing.spec)]);
    cards.push({
      id: listing.id,
      kind: "currency",
      gameSlug: listing.gameSlug,
      gameName: game?.name ?? gameName(listing.gameSlug),
      title: game ? `${game.currency} · ${serverDisplay(listing.server) || "Any Server"}` : `${gameName(listing.gameSlug)} · ${serverDisplay(listing.server) || "Any Server"}`,
      chips,
      deliveries: deliveryParts(listing.deliveryTime, listing.deliveryMethod, listing.spec?.highlights?.delivery),
      server: serverDisplay(listing.server) || listing.server,
      service: "Currency",
      priceUsd: listing.rateUsd,
      priceAud: null,
      priceFrom: false,
      priceNote: schemaCurrency?.unitLabel ?? (game ? `per ${game.perLabel}` : "per unit"),
      priceCaption: schemaCurrency?.unitLabel ?? (game ? `per ${game.perLabel}` : "per unit"),
      href: `/offers/currency/${listing.id}`,
      specs: cardSpecs([
        ["SERVER", serverDisplay(listing.spec?.realm || listing.server, listing.spec?.realmType)],
        ["FACTION", listing.faction || listing.spec?.faction],
        ["DELIVERY", listing.deliveryMethod],
        ["STOCK", String(listing.stock)],
      ]),
      seller: sellerOf(store, listing.sellerEmail, listing.sellerName, presence),
      createdAt: listing.createdAt,
      art: gameArt(listing.gameSlug),
    });
  }
  for (const listing of store.accountListings ?? []) {
    if (listing.paused) continue;
    if (!supportsCategory(listing.gameSlug, "accounts") || listing.gameSlug === "wow-classic-fresh" || listing.gameSlug === "season-of-discovery") continue;
    if (gameSlug && listing.gameSlug !== gameSlug) continue;
    cards.push({
      id: listing.id,
      kind: "accounts",
      gameSlug: listing.gameSlug,
      gameName: gameName(listing.gameSlug),
      title: listing.title,
      chips: dedupeOfferChips([listing.platform, listing.region, listing.rank, listing.deliveryMode === "instant" || /^instant(\s+delivery)?$/i.test((listing.deliveryMethod ?? "").trim()) ? "Instant delivery" : listing.deliveryMethod, ...specSummary(listing.spec)], true),
      deliveries: deliveryParts(listing.deliveryMode === "instant" ? "Instant delivery" : listing.deliveryMethod, listing.deliveryEta),
      server: listing.region,
      service: "Accounts",
      priceUsd: listing.priceUsd,
      priceAud: null,
      priceFrom: false,
      priceNote: null,
      priceCaption: "total",
      href: `/offers/accounts/${listing.id}`,
      specs: cardSpecs([
        ["PLATFORM", listing.platform || listing.spec?.platform],
        ["REGION", listing.region || listing.spec?.region],
        ["RANK", listing.rank],
        listing.deliveryMode === "instant" || /^instant(\s+delivery)?$/i.test((listing.deliveryMethod ?? "").trim())
          ? ["INSTANT DELIVERY", "Yes"]
          : ["DELIVERY", listing.deliveryEta || listing.deliveryMethod],
        ["STOCK", String(listing.stock ?? 1)],
      ], true),
      seller: sellerOf(store, listing.sellerEmail, listing.sellerName, presence),
      createdAt: listing.createdAt,
      art: gameArt(listing.gameSlug),
    });
  }
  for (const listing of store.coachingListings ?? []) {
    if (listing.paused) continue;
    if (!supportsCategory(listing.gameSlug, "coaching") || listing.gameSlug === "wow-classic-fresh" || listing.gameSlug === "season-of-discovery") continue;
    if (gameSlug && listing.gameSlug !== gameSlug) continue;
    const view = coachingView(listing);
    const cover = view.media.find((item) => item.kind === "photo")?.url;
    cards.push({
      id: listing.id,
      kind: "coaching",
      gameSlug: listing.gameSlug,
      gameName: gameName(listing.gameSlug),
      title: listing.title,
      chips: dedupeOfferChips(["Coaching", view.whereCoach || listing.region, view.languages[0] || listing.language, view.highlights[0] || listing.rank, ...view.styles.slice(0, 2), ...specSummary(listing.spec)]),
      deliveries: deliveryParts(listing.availability),
      server: null,
      service: "Coaching",
      priceUsd: view.fromPriceUsd,
      priceAud: null,
      priceFrom: view.priceFrom,
      priceNote: view.priceFrom ? "from" : "per session",
      priceCaption: view.priceFrom ? "from" : "per session",
      href: `/offers/coaching/${listing.id}`,
      specs: cardSpecs([
        ["WHERE", view.whereCoach || listing.region || listing.spec?.region],
        ["LANGUAGE", view.languages.join(", ") || listing.language],
        ["HIGHLIGHT", view.highlights[0] || listing.rank],
        ["STYLE", view.styles[0] || listing.spec?.coachingFormat || "Live session"],
        ["START", listing.availability],
      ]),
      seller: sellerOf(store, listing.sellerEmail, listing.sellerName, presence),
      createdAt: listing.createdAt,
      art: cover || gameArt(listing.gameSlug),
    });
  }
  for (const listing of store.boostListings ?? []) {
    if (listing.paused) continue;
    if (!supportsCategory(listing.gameSlug, "boosting") || listing.gameSlug === "wow-classic-fresh" || listing.gameSlug === "season-of-discovery") continue;
    if (gameSlug && listing.gameSlug !== gameSlug) continue;
    const rank = listing.currentRank && listing.targetRank ? `${listing.currentRank} to ${listing.targetRank}` : "";
    const nextRun = nextRaidRun(listing.spec?.raidRuns);
    const slider = rankTrackFor(listing.gameSlug, listing.service);
    cards.push({
      id: listing.id,
      kind: "boosting",
      gameSlug: listing.gameSlug,
      gameName: gameName(listing.gameSlug),
      title: publicGameText(listing.title),
      chips: dedupeOfferChips([serverDisplay(listing.spec?.realm || listing.server, listing.spec?.realmType), listing.service, rank, listing.eta, ...specSummary(listing.spec)]),
      deliveries: deliveryParts(listing.eta),
      server: serverDisplay(listing.spec?.realm || listing.server, listing.spec?.realmType) || listing.server,
      service: listing.service,
      priceUsd: listing.priceUsd,
      priceAud: null,
      priceFrom: Boolean(slider),
      priceNote: null,
      priceCaption: nextRun ? "from / run" : slider ? "from" : "total",
      streamLive: Boolean(listing.streamEnabled || listing.spec?.streamEnabled),
      href: `/offers/boosting/${listing.id}`,
      createdAt: listing.createdAt,
      art: gameArt(listing.gameSlug),
      nextRun,
      specs: cardSpecs([
        ["SERVER", serverDisplay(listing.spec?.realm || listing.server, listing.spec?.realmType)],
        ["MODE", listing.spec?.playMode],
        ["START", listing.eta],
        nextRun ? ["NEXT RUN", nextRun] : ["LOOT", listing.spec?.lootOption],
        ["RANK", rank],
        ["SERVICE", listing.service],
      ]),
      seller: sellerOf(store, listing.sellerEmail, listing.sellerName, presence),
    });
  }
  return cards;
}

function filledValue(value: string | null | undefined) {
  const text = (value ?? "").trim();
  if (!text || text === "—" || text === "-") return null;
  return text;
}

function offerField(label: string, value: string | null | undefined) {
  const text = filledValue(value);
  return text ? { label, value: text } : null;
}

function withoutInstant(value: string | null | undefined) {
  const text = filledValue(value);
  if (!text || /^instant(\s+delivery)?$/i.test(text)) return null;
  return text;
}

function specFields(spec: ListingSpec | undefined, seen: Set<string>) {
  if (!spec) return [];
  const realm = spec.realm ? serverDisplay(spec.realm, spec.realmType) : "";
  const rows = [
    offerField("Platform", spec.platform),
    offerField("Region", spec.region),
    offerField("Realm", realm),
    offerField("Ruleset", spec.ruleset),
    offerField("Data center", spec.dataCenter),
    offerField("World", spec.world),
    offerField("Server", spec.server),
    offerField("League", spec.league),
    offerField("Faction", spec.faction),
    offerField("Service", spec.serviceType),
    offerField("Play mode", spec.playMode),
    offerField("Current rank", spec.currentRank),
    offerField("Target rank", spec.targetRank),
    offerField("Loot", spec.lootOption),
    offerField("Format", spec.coachingFormat),
    offerField("Unit", spec.currencyUnit),
    ...Object.entries(spec.highlights ?? {}).map(([label, value]) => offerField(label, /^instant(\s+delivery)?$/i.test(value.trim()) ? null : value)),
  ];
  return rows.filter((row): row is { label: string; value: string } => {
    if (!row || seen.has(row.label.toLowerCase())) return false;
    seen.add(row.label.toLowerCase());
    return true;
  });
}

function populatedFields(rows: Array<{ label: string; value: string } | null>, spec?: ListingSpec) {
  const fields = rows.filter((row): row is { label: string; value: string } => Boolean(row && filledValue(row.value)));
  const seen = new Set(fields.map((row) => row.label.toLowerCase()));
  return [...fields, ...specFields(spec, seen)];
}

function offerDetail(store: Store, kind: OfferKind, id: string, presence: Map<string, string>): MarketOffer | null {
  if (kind === "currency") {
    const listing = store.listings.find((item) => item.id === id && !item.paused);
    if (!listing) return null;
    const game = getCurrency(listing.gameSlug);
    const card = listingCards(store, undefined, presence).find((item) => item.id === id && item.kind === "currency");
    if (!card) return null;
    const deliveryMethod = listing.deliveryMethod.split(",").map((item) => item.trim()).filter((item) => item && !/^instant(\s+delivery)?$/i.test(item)).join(", ") || "Trade";
    const deliveryTime = !listing.deliveryTime || /^instant(\s+delivery)?$/i.test(listing.deliveryTime.trim()) ? "Within 24 hours" : listing.deliveryTime;
    return {
      ...card,
      art: gameArt(listing.gameSlug),
      detail: "The seller delivers this currency. Payment stays held until you confirm it arrived, or for 24 hours after it is marked delivered.",
      fields: populatedFields([
        offerField("Server", serverDisplay(listing.server)),
        offerField("Faction", listing.faction),
        offerField("Delivery", `${deliveryMethod} · ${deliveryTime}`),
        offerField("Stock", String(listing.stock)),
        offerField("Minimum", String(listing.minOrder)),
        offerField("Unit", game?.perLabel),
      ], listing.spec),
      screenshots: publicShots(listing.screenshots),
      buy: "currency",
      currency: {
        min: listing.minOrder,
        stock: listing.stock,
        per: game?.per ?? 1,
        perLabel: game?.perLabel ?? "unit",
      },
    };
  }
  if (kind === "accounts") {
    const listing = (store.accountListings ?? []).find((item) => item.id === id && !item.paused);
    if (!listing) return null;
    const card = listingCards(store, undefined, presence).find((item) => item.id === id && item.kind === "accounts");
    if (!card || !card.seller) return null;
    const instant = listing.deliveryMode === "instant" || /^instant(\s+delivery)?$/i.test((listing.deliveryMethod ?? "").trim());
    return {
      ...card,
      art: gameArt(listing.gameSlug),
      detail: listing.description?.trim() || listing.title,
      fields: populatedFields([
        offerField("Region", listing.region),
        offerField("Rank", listing.rank),
        offerField("Platform", listing.platform),
        offerField("Server", listing.server),
        offerField("Stock", String(listing.stock ?? 1)),
        offerField("Delivery", instant ? "Instant delivery" : listing.deliveryEta ? `Manual · ${listing.deliveryEta}` : withoutInstant(listing.deliveryMethod) ?? "Manual delivery"),
        offerField("Highlights", listing.highlights),
        offerField("Skins", listing.skins),
        offerField("Agents", listing.agents),
      ], listing.spec),
      screenshots: publicShots(listing.screenshots),
      buy: "account",
      stock: listing.stock ?? 1,
      instantDelivery: instant,
    };
  }
  if (kind === "coaching") {
    const listing = (store.coachingListings ?? []).find((item) => item.id === id && !item.paused);
    if (!listing) return null;
    const card = listingCards(store, undefined, presence).find((item) => item.id === id && item.kind === "coaching");
    if (!card) return null;
    const view = coachingView(listing);
    const seller = sellerOf(store, listing.sellerEmail, listing.sellerName, presence);
    return {
      ...card,
      art: view.media.find((item) => item.kind === "photo")?.url || gameArt(listing.gameSlug),
      detail: listing.description?.trim() || "A live coaching session with this seller. Payment stays held until you confirm the session, or for 24 hours after it is marked delivered.",
      fields: populatedFields([
        offerField("Game", card.gameName),
        offerField("Format", listing.spec?.coachingFormat || "Live session"),
        offerField("Region", listing.region),
        offerField("Language", listing.language),
        offerField("Rank", listing.rank),
        offerField("Availability", withoutInstant(listing.availability) ?? "Within 24 hours"),
      ], listing.spec),
      screenshots: publicShots(view.media.map((item) => item.url)),
      coaching: { ...view, sellerId: seller?.id ?? null },
      buy: "coaching",
    };
  }
  if (kind === "boosting") {
    const listing = (store.boostListings ?? []).find((item) => item.id === id && !item.paused);
    if (!listing) return null;
    const card = listingCards(store, undefined, presence).find((item) => item.id === id && item.kind === "boosting");
    if (!card) return null;
    return {
      ...card,
      art: gameArt(listing.gameSlug),
      detail: publicGameText(listing.description?.trim() || "The seller plays this boost at the price they set. Payment stays held until you confirm it is done, or for 24 hours after it is marked delivered."),
      fields: populatedFields([
        offerField("Server", serverDisplay(listing.spec?.realm || listing.server, listing.spec?.realmType)),
        offerField("Service", listing.service),
        offerField("Current rank", listing.currentRank),
        offerField("Target rank", listing.targetRank),
        offerField("ETA", withoutInstant(listing.eta) ?? "Within 24 hours"),
      ], listing.spec),
      screenshots: publicShots(listing.screenshots),
      raidRuns: (listing.spec?.raidRuns ?? []).filter((run) => run.openSlots > 0 && Date.parse(run.startUtc) > Date.now()),
      buy: "boosting",
      playMode: filledValue(listing.spec?.playMode),
      streamLive: Boolean(listing.streamEnabled || listing.spec?.streamEnabled),
      rankSlider: (() => {
        const track = rankTrackFor(listing.gameSlug, listing.service);
        const prices = listingRankPrices(listing);
        if (!track || !prices) return undefined;
        return {
          ranks: track.ranks,
          apexRp: track.apexRp,
          rankStepPrices: prices,
          rpPricePerBlock: listingRpPrice(listing),
          serviceType: listing.service,
          currentRank: listing.currentRank,
          targetRank: listing.targetRank,
        };
      })(),
    };
  }
  return null;
}

export async function loadGameOffers(gameSlug: string) {
  const site = siteCards(gameSlug).filter((item) => item.kind !== "boosting");
  const presence = await readSellerPresence();
  const listed = await withStore((store) => listingCards(store, gameSlug, presence));
  const byKind: Record<OfferKind, MarketCard[]> = {
    boosting: listed.filter((item) => item.kind === "boosting"),
    accounts: [...listed.filter((item) => item.kind === "accounts"), ...site.filter((item) => item.kind === "accounts")],
    currency: [...listed.filter((item) => item.kind === "currency"), ...site.filter((item) => item.kind === "currency")],
    coaching: [...listed.filter((item) => item.kind === "coaching"), ...site.filter((item) => item.kind === "coaching")],
  };
  return byKind;
}

export type GameStat = { count: number; fromUsd: number | null };

/** Live seller listings only. Example catalogue prices are not counted. */
export async function loadSectionStats(): Promise<Record<OfferKind, Record<string, GameStat>>> {
  return withStore((store) => {
    const stats: Record<OfferKind, Record<string, GameStat>> = {
      boosting: {},
      accounts: {},
      currency: {},
      coaching: {},
    };
    const add = (kind: OfferKind, slug: string, priceUsd: number) => {
      if (!slug || !(priceUsd > 0)) return;
      const row = stats[kind][slug] ?? { count: 0, fromUsd: null };
      row.count += 1;
      row.fromUsd = row.fromUsd == null ? priceUsd : Math.min(row.fromUsd, priceUsd);
      stats[kind][slug] = row;
    };
    for (const listing of store.boostListings ?? []) if (!listing.paused && supportsCategory(listing.gameSlug, "boosting")) add("boosting", listing.gameSlug, listing.priceUsd);
    for (const listing of store.accountListings ?? []) if (!listing.paused && supportsCategory(listing.gameSlug, "accounts")) add("accounts", listing.gameSlug, listing.priceUsd);
    for (const listing of store.listings) if (!listing.paused && supportsCategory(listing.gameSlug, "currency")) add("currency", listing.gameSlug, listing.rateUsd);
    for (const listing of store.coachingListings ?? []) if (!listing.paused && supportsCategory(listing.gameSlug, "coaching")) add("coaching", listing.gameSlug, coachingView(listing).fromPriceUsd);
    return stats;
  });
}

export async function loadMarketOffer(kind: string, id: string) {
  if (kind !== "accounts" && kind !== "currency" && kind !== "coaching" && kind !== "boosting") return null;
  const presence = await readSellerPresence();
  return withStore((store) => offerDetail(store, kind, id, presence));
}

function sellerEmails(store: Store) {
  const emails = new Set<string>();
  for (const application of store.applications) emails.add(application.email);
  for (const listing of store.listings) emails.add(listing.sellerEmail);
  for (const listing of store.accountListings ?? []) emails.add(listing.sellerEmail);
  for (const listing of store.coachingListings ?? []) emails.add(listing.sellerEmail);
  for (const listing of store.boostListings ?? []) emails.add(listing.sellerEmail);
  return emails;
}

export async function loadSellerProfile(id: string): Promise<SellerProfile | null> {
  const presence = await readSellerPresence();
  const profile = await withStore((store) => {
    const email = [...sellerEmails(store)].find((item) => sellerPublicId(item) === id);
    if (!email) return null;
    const applications = store.applications.filter((item) => item.email === email);
    const names = [
      ...applications.map((item) => item.name),
      ...store.listings.filter((item) => item.sellerEmail === email).map((item) => item.sellerName),
      ...(store.accountListings ?? []).filter((item) => item.sellerEmail === email).map((item) => item.sellerName),
      ...(store.coachingListings ?? []).filter((item) => item.sellerEmail === email).map((item) => item.sellerName),
      ...(store.boostListings ?? []).filter((item) => item.sellerEmail === email).map((item) => item.sellerName),
    ].filter((name) => name && !name.includes("@"));
    const name = names[0] || "Seller";
    const stats = profileStats(store, email);
    const sells = [...new Set(applications.filter((item) => item.status === "approved").map((item) => deskLabel[item.desk ?? "currency"]))];
    const offers = listingCards(store, undefined, presence).filter((item) => item.seller?.id === id);
    const streamLive = offers.some((item) => item.streamLive);
    const slugs = [...new Set(offers.map((item) => item.gameSlug))];
    const joined = applications.map((item) => item.createdAt).filter(Boolean).sort()[0] ?? null;
    const fallbackBio = applications.map((item) => item.experience?.trim()).find((item) => item && !item.includes("@") && !/^seller signup\./i.test(item)) ?? null;
    const reviews: SellerReview[] = [];
    const paid = [...store.orders, ...(store.coachingOrders ?? []), ...(store.boostOrders ?? []), ...(store.accountOrders ?? [])].filter((order) => order.sellerEmail === email);
    const delivered = paid.filter((order) => order.status === "delivered" || order.status === "completed" || order.status === "released" || Boolean("deliveredAt" in order && order.deliveredAt));
    return {
      id,
      name,
      initials: initials(name),
      tenure: tenure(joined ?? undefined),
      sells,
      completed: stats.completed,
      positiveLabel: positiveLabel(stats.completed, stats.positiveRate),
      positiveRate: stats.completed > 0 ? stats.positiveRate : null,
      presence: describePresence(presence.get(email) ?? null).status,
      lastSeenLabel: describePresence(presence.get(email) ?? null).lastSeenLabel,
      reviewCount: reviews.length,
      memberSince: joined,
      bio: fallbackBio,
      reviews,
      groups: slugs.map((slug) => ({
        gameSlug: slug,
        gameName: gameName(slug),
        art: gameArt(slug),
        logo: realArt(slug).logo?.path ?? null,
        offers: offers.filter((item) => item.gameSlug === slug),
      })),
      bannerUrl: null,
      avatarUrl: null,
      showcaseUrl: null,
      languages: [],
      featuredListingIds: [],
      followerCount: 0,
      deliveryRate: paid.length > 0 ? delivered.length / paid.length : null,
      responseLabel: null,
      streamLive,
      email,
    };
  });
  if (!profile) return null;
  const { loadStorefrontByEmail } = await import("@/lib/seller-profile-store");
  const storefront = await loadStorefrontByEmail(profile.email);
  const { email: _email, ...publicProfile } = profile;
  return {
    ...publicProfile,
    bio: storefront.bio || publicProfile.bio,
    bannerUrl: storefront.bannerUrl,
    avatarUrl: storefront.avatarUrl,
    showcaseUrl: storefront.showcaseUrl,
    languages: storefront.languages,
    featuredListingIds: storefront.featuredListingIds,
    followerCount: storefront.followerCount,
  };
}

export type GameHit = { slug: string; name: string; thumb: string };
export type SellerHit = { id: string; name: string; positiveLabel: string | null; completed: number; presence: PresenceStatus; lastSeenLabel: string | null };

export async function searchMarket(query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return { games: [] as GameHit[], offers: [] as MarketCard[], sellers: [] as SellerHit[] };
  const gameHits: GameHit[] = games
    .filter((game) => gameMatchesQuery(game, needle))
    .slice(0, 24)
    .map((game) => {
      const art = realArt(game.slug);
      return {
        slug: game.slug,
        name: game.name,
        thumb: art.hero?.path ?? art.logo?.path ?? `/art/${game.slug}.jpg`,
      };
    });
  const presence = await readSellerPresence();
  return withStore((store) => {
    const offers = listingCards(store, undefined, presence)
      .filter((card) => {
        const hay = [card.title, card.gameName, card.seller?.name ?? "", card.service ?? "", ...card.chips].join(" ").toLowerCase();
        return hay.includes(needle);
      })
      .slice(0, 48);
    const sellers = new Map<string, SellerHit>();
    for (const application of store.applications) {
      if (application.status !== "approved" || !application.name.toLowerCase().includes(needle)) continue;
      const id = sellerPublicId(application.email);
      if (sellers.has(id)) continue;
      const stats = combinedSellerStats(store, application.email);
      const seen = describePresence(presence.get(application.email) ?? null);
      sellers.set(id, {
        id,
        name: application.name,
        positiveLabel: positiveLabel(stats.completed, stats.positiveRate),
        completed: stats.completed,
        presence: seen.status,
        lastSeenLabel: seen.lastSeenLabel,
      });
    }
    return { games: gameHits, offers, sellers: [...sellers.values()].slice(0, 24) };
  });
}

export { kindLabel };
