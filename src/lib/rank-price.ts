import { APEX_RP_BLOCK, APEX_RP_MAX, APEX_RP_MIN, rankSteps, rankTrackFor, stepKey } from "./rank-ladders";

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

function money(value: number) {
  return Math.round(value * 100) / 100;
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

export function fallbackRankPrices(gameSlug: string, serviceType: string | undefined, priceUsd: number) {
  const track = rankTrackFor(gameSlug, serviceType);
  if (!track || !(priceUsd > 0)) return undefined;
  const steps = rankSteps(track.ranks);
  if (steps.length === 0) return undefined;
  const each = money(priceUsd / steps.length);
  return Object.fromEntries(steps.map((step) => [step.key, each]));
}

export function listingRankPrices(input: { gameSlug: string; service?: string; priceUsd: number; rankStepPrices?: Record<string, number>; spec?: { rankStepPrices?: Record<string, number> } }) {
  const saved = input.rankStepPrices ?? input.spec?.rankStepPrices;
  if (saved && Object.values(saved).some((value) => Number(value) > 0)) return saved;
  return fallbackRankPrices(input.gameSlug, input.service, input.priceUsd);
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
