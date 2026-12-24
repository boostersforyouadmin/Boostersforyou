import { getGameSchema, realmsFor, type RealmInfo } from "@/lib/game-schemas";

export const WOW_GOLD_SLUGS = [
  "world-of-warcraft",
  "wow-mists-of-pandaria",
  "wow-tbc-anniversary",
  "wow-classic-era",
  "wow-classic-hardcore",
  "wow-forever",
] as const;

export function isWowGoldGame(slug: string) {
  return (WOW_GOLD_SLUGS as readonly string[]).includes(slug);
}

export function wowGoldRealms(slug: string): Array<RealmInfo & { region: string }> {
  const schema = getGameSchema(slug);
  if (!schema?.realms) return [];
  const seen = new Set<string>();
  const rows: Array<RealmInfo & { region: string }> = [];
  for (const [region, realms] of Object.entries(schema.realms)) {
    for (const realm of realms) {
      const key = realm.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ ...realm, region });
    }
  }
  return rows;
}

export function wowGoldFactions(slug: string) {
  return getGameSchema(slug)?.factions ?? ["Alliance", "Horde"];
}

/** Listing rates are stored per 1k gold. Buyers compare gold per 100k. */
export function pricePer100k(rateUsdPer1k: number) {
  return Math.round(rateUsdPer1k * 100 * 100) / 100;
}

export function realmMatches(listingServer: string, realmName: string) {
  return listingServer.trim().toLowerCase() === realmName.trim().toLowerCase();
}

export function lowestGoldPrice(listings: Array<{ server: string; faction: string; rateUsd: number; paused?: boolean }>, realm: string, faction?: string) {
  const hits = listings.filter((listing) => {
    if (listing.paused) return false;
    if (!realmMatches(listing.server, realm)) return false;
    if (!faction) return true;
    const listed = listing.faction.trim().toLowerCase();
    return !listed || listed === "both" || listed === faction.trim().toLowerCase();
  });
  if (hits.length === 0) return null;
  return pricePer100k(Math.min(...hits.map((item) => item.rateUsd)));
}

export function realmsForRegion(slug: string, region: string) {
  const schema = getGameSchema(slug);
  if (!schema) return [];
  return realmsFor(schema, region);
}
