import { RANK_BADGE_FILES } from "./rank-badge-map";
import { tierLabel } from "./rank-ladders";

const APEX_BADGES: Record<string, string> = {
  rookie: "/ranks/apex/apex-rookie.png",
  bronze: "/ranks/apex/apex-bronze.png",
  silver: "/ranks/apex/apex-silver.png",
  gold: "/ranks/apex/apex-gold.png",
  platinum: "/ranks/apex/apex-platinum.png",
  diamond: "/ranks/apex/apex-diamond.png",
  master: "/ranks/apex/apex-master.png",
  predator: "/ranks/apex/apex-predator.png",
  "apex predator": "/ranks/apex/apex-predator.png",
};

/** Approved rank badge art. Apex stays on its own tier pictures. */
export function rankBadgeSrc(gameSlug: string | undefined, rank: string) {
  if (gameSlug === "apex-legends") {
    const tier = tierLabel(rank).toLowerCase();
    return APEX_BADGES[tier] ?? null;
  }
  if (!gameSlug) return null;
  return RANK_BADGE_FILES[gameSlug]?.[rank] ?? null;
}
