import { boostingOf, getGameSchema, isRaidService } from "./game-schemas";

export const APEX_RP_BLOCK = 100;
export const APEX_RP_MIN = 10000;
export const APEX_RP_MAX = 50000;

export type RankTrack = {
  ranks: string[];
  apexRp: boolean;
};

export function rankServiceUsesSlider(serviceType: string | undefined) {
  const text = (serviceType ?? "").trim();
  if (!text) return true;
  if (isRaidService(text)) return false;
  return /rank|premier|division|mmr|rating|rp\b|ladder/i.test(text);
}

export function ranksForListing(gameSlug: string, serviceType?: string): string[] {
  const boost = boostingOf(getGameSchema(gameSlug));
  if (!boost) return [];
  const systems = (boost as { rankSystems?: Record<string, string[]> }).rankSystems;
  if (gameSlug === "counter-strike-2" && systems) {
    if (/competitive/i.test(serviceType ?? "")) return systems["Competitive (per map)"] ?? [];
    if (/premier/i.test(serviceType ?? "") || !serviceType) return systems.Premier ?? boost.ranks ?? [];
  }
  return Array.isArray(boost.ranks) ? boost.ranks : [];
}

export function rankTrackFor(gameSlug: string, serviceType?: string): RankTrack | null {
  if (!rankServiceUsesSlider(serviceType)) return null;
  const ranks = ranksForListing(gameSlug, serviceType);
  if (ranks.length < 2) return null;
  if (gameSlug === "apex-legends") {
    const master = ranks.findIndex((rank) => rank === "Master");
    return { ranks: master >= 0 ? ranks.slice(0, master + 1) : ranks.filter((rank) => rank !== "Apex Predator"), apexRp: true };
  }
  return { ranks, apexRp: false };
}

export function listingUsesRankSlider(gameSlug: string, serviceType?: string) {
  return rankTrackFor(gameSlug, serviceType) != null;
}

export function stepKey(from: string, to: string) {
  return `${from} → ${to}`;
}

export function rankSteps(ranks: string[]) {
  const steps: { from: string; to: string; key: string }[] = [];
  for (let index = 0; index < ranks.length - 1; index += 1) {
    steps.push({ from: ranks[index], to: ranks[index + 1], key: stepKey(ranks[index], ranks[index + 1]) });
  }
  return steps;
}

export function tierLabel(rank: string) {
  return rank.replace(/\s+(?:[0-9]+|[IVX]+)$/i, "").trim() || rank;
}

export function uniqueTiers(ranks: string[]) {
  const seen = new Set<string>();
  const tiers: string[] = [];
  for (const rank of ranks) {
    const tier = tierLabel(rank);
    if (seen.has(tier)) continue;
    seen.add(tier);
    tiers.push(tier);
  }
  return tiers;
}

export function clampRankIndex(value: number, max: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, Math.round(value)));
}
