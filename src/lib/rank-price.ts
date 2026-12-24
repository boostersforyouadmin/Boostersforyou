import { APEX_RP_BLOCK, APEX_RP_MAX, APEX_RP_MIN, rankSteps, rankTrackFor, stepKey, tierLabel } from "./rank-ladders";

export type RankPriceInput = {
  gameSlug: string;
  serviceType?: string;
  rankStepPrices?: Record<string, number>;
  rpPricePerBlock?: number;
  currentRank?: string;
  desiredRank?: string;
  currentRp?: number;
  desiredRp?: number;
  mode?: "rank" | "rp";
  optionUsd?: number;
};

export type ListingRankPriceInput = {
  gameSlug: string;
  service?: string;
  priceUsd: number;
  currentRank?: string;
  targetRank?: string;
  rankStepPrices?: Record<string, number>;
  spec?: { rankStepPrices?: Record<string, number>; currentRank?: string; targetRank?: string };
};

function money(value: number) {
  return Math.round(value * 100) / 100;
}

function rankIndex(ranks: string[], value: string | undefined) {
  const text = (value ?? "").trim();
  if (!text) return -1;
  const exact = ranks.indexOf(text);
  if (exact >= 0) return exact;
  const lower = text.toLowerCase();
  const insensitive = ranks.findIndex((rank) => rank.toLowerCase() === lower);
  if (insensitive >= 0) return insensitive;
  return ranks.findIndex((rank) => tierLabel(rank).toLowerCase() === lower);
}

function splitCents(totalCents: number, count: number) {
  if (count <= 0) return [];
  const base = Math.floor(totalCents / count);
  let remainder = totalCents - base * count;
  return Array.from({ length: count }, () => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    return base + extra;
  });
}

export function priceRankSelection(input: RankPriceInput): { ok: true; usd: number } | { ok: false; error: string } {
  const track = rankTrackFor(input.gameSlug, input.serviceType);
  if (!track) return { ok: false, error: "This listing does not use a rank slider." };
  const extras = Number.isFinite(input.optionUsd) ? Math.max(0, input.optionUsd ?? 0) : 0;
  if (track.apexRp && input.mode === "rp") {
    const current = Math.floor(Number(input.currentRp));
    const desired = Math.floor(Number(input.desiredRp));
    const perBlock = Number(input.rpPricePerBlock);
    if (!(perBlock > 0)) return { ok: false, error: "This listing has no RP price." };
    if (!Number.isFinite(current) || !Number.isFinite(desired) || current < APEX_RP_MIN || desired > APEX_RP_MAX || desired <= current) {
      return { ok: false, error: "Choose a current RP and a higher desired RP." };
    }
    const blocks = Math.ceil((desired - current) / APEX_RP_BLOCK);
    return { ok: true, usd: money(blocks * perBlock + extras) };
  }
  const prices = input.rankStepPrices ?? {};
  const from = track.ranks.indexOf(input.currentRank ?? "");
  const to = track.ranks.indexOf(input.desiredRank ?? "");
  if (from < 0 || to < 0 || to <= from) return { ok: false, error: "Choose a current rank and a higher desired rank." };
  let total = 0;
  for (let index = from; index < to; index += 1) {
    const key = stepKey(track.ranks[index], track.ranks[index + 1]);
    const step = Number(prices[key]);
    if (!(step > 0)) return { ok: false, error: "This listing is missing a price for one of the selected rank steps." };
    total += step;
  }
  return { ok: true, usd: money(total + extras) };
}

export function fallbackRankPrices(
  gameSlug: string,
  serviceType: string | undefined,
  priceUsd: number,
  currentRank?: string,
  targetRank?: string,
) {
  const track = rankTrackFor(gameSlug, serviceType);
  if (!track || !(priceUsd > 0)) return undefined;
  const steps = rankSteps(track.ranks);
  if (steps.length === 0) return undefined;

  const from = rankIndex(track.ranks, currentRank);
  const to = rankIndex(track.ranks, targetRank);
  const matched = from >= 0 && to > from;
  const rangeStart = matched ? from : 0;
  const rangeCount = matched ? to - from : steps.length;
  const totalCents = Math.max(rangeCount, Math.round(priceUsd * 100));
  const rangeCents = splitCents(totalCents, rangeCount);
  const outsideCents = Math.max(1, rangeCents[0] ?? 1);

  return Object.fromEntries(
    steps.map((step, index) => {
      const inRange = index >= rangeStart && index < rangeStart + rangeCount;
      const cents = inRange ? (rangeCents[index - rangeStart] ?? outsideCents) : outsideCents;
      return [step.key, cents / 100];
    }),
  );
}

export function listingRankPrices(input: ListingRankPriceInput) {
  const saved = input.rankStepPrices ?? input.spec?.rankStepPrices;
  if (saved && Object.values(saved).some((value) => Number(value) > 0)) return saved;
  return fallbackRankPrices(
    input.gameSlug,
    input.service,
    input.priceUsd,
    input.currentRank ?? input.spec?.currentRank,
    input.targetRank ?? input.spec?.targetRank,
  );
}

export function listingRpPrice(input: { rpPricePerBlock?: number; spec?: { rpPricePerBlock?: number }; priceUsd: number }) {
  const saved = Number(input.rpPricePerBlock ?? input.spec?.rpPricePerBlock);
  if (saved > 0) return saved;
  return input.priceUsd > 0 ? input.priceUsd : undefined;
}

export function startingRankPrice(gameSlug: string, serviceType: string | undefined, rankStepPrices: Record<string, number> | undefined, rpPricePerBlock?: number) {
  const track = rankTrackFor(gameSlug, serviceType);
  if (!track) return null;
  const steps = rankSteps(track.ranks)
    .map((step) => Number(rankStepPrices?.[step.key]))
    .filter((value) => value > 0);
  const rp = track.apexRp && rpPricePerBlock && rpPricePerBlock > 0 ? [rpPricePerBlock] : [];
  const amounts = [...steps, ...rp];
  return amounts.length ? Math.min(...amounts) : null;
}

export function validateRankPrices(gameSlug: string, serviceType: string | undefined, rankStepPrices: Record<string, number> | undefined, rpPricePerBlock?: number) {
  const track = rankTrackFor(gameSlug, serviceType);
  if (!track) return { ok: true as const };
  for (const step of rankSteps(track.ranks)) {
    const amount = Number(rankStepPrices?.[step.key]);
    if (!(amount > 0) || amount > 100_000) return { ok: false as const, error: `Set a price for ${step.from} to ${step.to}.` };
  }
  if (track.apexRp) {
    const amount = Number(rpPricePerBlock);
    if (!(amount > 0) || amount > 100_000) return { ok: false as const, error: "Set a price per 100 RP from Master to Predator." };
  }
  return { ok: true as const };
}
