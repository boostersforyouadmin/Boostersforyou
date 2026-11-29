export type AccountRegion = "NA" | "OCE";
export type AccountTag = "Hand-checked" | "Instant delivery";

export type AccountListing = {
  id: string;
  gameSlug: string;
  gameName: string;
  rank: string;
  agents?: number;
  skins?: number;
  level?: number;
  region: AccountRegion;
  tags: AccountTag[];
  priceAud: number;
  blurb: string;
};

/** Example account listings only. Replace this array when real stock exists. */
export const accountListings: AccountListing[] = [
  { id: "val-radiant", gameSlug: "valorant", gameName: "Valorant", rank: "Radiant", agents: 27, skins: 210, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 349, blurb: "Example Radiant account with a full agent pool and a large skin collection." },
  { id: "val-imm3", gameSlug: "valorant", gameName: "Valorant", rank: "Immortal 3", agents: 24, skins: 160, region: "NA", tags: ["Hand-checked"], priceAud: 229, blurb: "Example Immortal 3 account. Hand-checked sample, not a live listing." },
  { id: "val-imm2", gameSlug: "valorant", gameName: "Valorant", rank: "Immortal 2", agents: 22, skins: 140, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 189, blurb: "Example Immortal 2 account with instant-delivery tagging for the layout." },
  { id: "val-imm1", gameSlug: "valorant", gameName: "Valorant", rank: "Immortal 1", agents: 20, skins: 95, region: "OCE", tags: ["Instant delivery"], priceAud: 169, blurb: "Example Immortal 1 account." },
  { id: "val-asc2", gameSlug: "valorant", gameName: "Valorant", rank: "Ascendant 2", agents: 18, skins: 70, region: "NA", tags: ["Instant delivery"], priceAud: 129, blurb: "Example Ascendant 2 account." },
  { id: "val-dia3", gameSlug: "valorant", gameName: "Valorant", rank: "Diamond 3", agents: 16, skins: 40, region: "OCE", tags: ["Hand-checked"], priceAud: 89, blurb: "Example Diamond 3 account." },

  { id: "wow-mythic", gameSlug: "world-of-warcraft", gameName: "World of Warcraft", rank: "Mythic geared", level: 80, skins: 40, region: "OCE", tags: ["Hand-checked"], priceAud: 249, blurb: "Example max-level account with mythic raid gear." },
  { id: "wow-heroic", gameSlug: "world-of-warcraft", gameName: "World of Warcraft", rank: "Heroic geared", level: 80, skins: 25, region: "NA", tags: ["Instant delivery"], priceAud: 189, blurb: "Example heroic-geared account." },
  { id: "wow-keys", gameSlug: "world-of-warcraft", gameName: "World of Warcraft", rank: "Keystone ready", level: 80, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 169, blurb: "Example keystone-ready account." },
  { id: "wow-classic", gameSlug: "world-of-warcraft", gameName: "World of Warcraft", rank: "Level 80", level: 80, region: "NA", tags: ["Hand-checked"], priceAud: 149, blurb: "Example level 80 account." },
  { id: "wow-fresh", gameSlug: "world-of-warcraft", gameName: "World of Warcraft", rank: "Fresh 80", level: 80, region: "OCE", tags: ["Instant delivery"], priceAud: 159, blurb: "Example freshly levelled account." },

  { id: "apex-pred", gameSlug: "apex-legends", gameName: "Apex Legends", rank: "Predator", skins: 80, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 199, blurb: "Example Predator account." },
  { id: "apex-master", gameSlug: "apex-legends", gameName: "Apex Legends", rank: "Master", skins: 50, region: "NA", tags: ["Hand-checked"], priceAud: 149, blurb: "Example Master account." },
  { id: "apex-dia", gameSlug: "apex-legends", gameName: "Apex Legends", rank: "Diamond", skins: 30, region: "OCE", tags: ["Instant delivery"], priceAud: 119, blurb: "Example Diamond account." },
  { id: "apex-plat", gameSlug: "apex-legends", gameName: "Apex Legends", rank: "Platinum", skins: 18, region: "NA", tags: ["Instant delivery"], priceAud: 99, blurb: "Example Platinum account." },
  { id: "apex-gold", gameSlug: "apex-legends", gameName: "Apex Legends", rank: "Gold", skins: 12, region: "OCE", tags: ["Hand-checked"], priceAud: 79, blurb: "Example Gold account." },
  { id: "apex-heir", gameSlug: "apex-legends", gameName: "Apex Legends", rank: "Heirloom", skins: 40, region: "NA", tags: ["Hand-checked", "Instant delivery"], priceAud: 159, blurb: "Example account tagged with an heirloom collection." },

  { id: "cs-global", gameSlug: "counter-strike-2", gameName: "Counter-Strike 2", rank: "Global Elite", skins: 40, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 189, blurb: "Example Global Elite account." },
  { id: "cs-supreme", gameSlug: "counter-strike-2", gameName: "Counter-Strike 2", rank: "Supreme", skins: 22, region: "NA", tags: ["Hand-checked"], priceAud: 149, blurb: "Example Supreme account." },
  { id: "cs-lem", gameSlug: "counter-strike-2", gameName: "Counter-Strike 2", rank: "Legendary Eagle", skins: 12, region: "OCE", tags: ["Instant delivery"], priceAud: 119, blurb: "Example Legendary Eagle account." },
  { id: "cs-mg", gameSlug: "counter-strike-2", gameName: "Counter-Strike 2", rank: "Gold Nova", skins: 6, region: "NA", tags: ["Instant delivery"], priceAud: 99, blurb: "Example Gold Nova account." },

  { id: "lol-chal", gameSlug: "league-of-legends", gameName: "League of Legends", rank: "Challenger", skins: 120, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 299, blurb: "Example Challenger account." },
  { id: "lol-gm", gameSlug: "league-of-legends", gameName: "League of Legends", rank: "Grandmaster", skins: 90, region: "NA", tags: ["Hand-checked"], priceAud: 219, blurb: "Example Grandmaster account." },
  { id: "lol-master", gameSlug: "league-of-legends", gameName: "League of Legends", rank: "Master", skins: 70, region: "OCE", tags: ["Instant delivery"], priceAud: 179, blurb: "Example Master account." },
  { id: "lol-dia", gameSlug: "league-of-legends", gameName: "League of Legends", rank: "Diamond", skins: 40, region: "NA", tags: ["Hand-checked"], priceAud: 149, blurb: "Example Diamond account." },
  { id: "lol-emerald", gameSlug: "league-of-legends", gameName: "League of Legends", rank: "Emerald", skins: 25, region: "OCE", tags: ["Instant delivery"], priceAud: 129, blurb: "Example Emerald account." },
  { id: "lol-plat", gameSlug: "league-of-legends", gameName: "League of Legends", rank: "Platinum", skins: 18, region: "NA", tags: ["Instant delivery"], priceAud: 119, blurb: "Example Platinum account." },
  { id: "lol-gold", gameSlug: "league-of-legends", gameName: "League of Legends", rank: "Gold", skins: 10, region: "OCE", tags: ["Hand-checked"], priceAud: 139, blurb: "Example Gold account with extra skins." },

  { id: "fn-og", gameSlug: "fortnite", gameName: "Fortnite", rank: "OG collection", skins: 180, level: 250, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 159, blurb: "Example Fortnite account with an OG skin set." },
  { id: "fn-ren", gameSlug: "fortnite", gameName: "Fortnite", rank: "Renegade Raider", skins: 90, level: 180, region: "NA", tags: ["Hand-checked"], priceAud: 129, blurb: "Example account tagged with rare skins." },
  { id: "fn-lvl", gameSlug: "fortnite", gameName: "Fortnite", rank: "Level 200", skins: 60, level: 200, region: "OCE", tags: ["Instant delivery"], priceAud: 99, blurb: "Example high-level Fortnite account." },
  { id: "fn-stacked", gameSlug: "fortnite", gameName: "Fortnite", rank: "Stacked locker", skins: 40, level: 120, region: "NA", tags: ["Instant delivery"], priceAud: 79, blurb: "Example stacked locker." },
  { id: "fn-starter", gameSlug: "fortnite", gameName: "Fortnite", rank: "Starter plus", skins: 15, level: 40, region: "OCE", tags: ["Hand-checked"], priceAud: 69, blurb: "Example starter-plus account." },

  { id: "d4-pit", gameSlug: "diablo-iv", gameName: "Diablo IV", rank: "Pit 100", level: 60, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 149, blurb: "Example endgame Diablo IV account." },
  { id: "d4-torment", gameSlug: "diablo-iv", gameName: "Diablo IV", rank: "Torment ready", level: 60, region: "NA", tags: ["Hand-checked"], priceAud: 119, blurb: "Example torment-ready account." },
  { id: "d4-season", gameSlug: "diablo-iv", gameName: "Diablo IV", rank: "Season geared", level: 60, region: "OCE", tags: ["Instant delivery"], priceAud: 89, blurb: "Example season-geared account." },

  { id: "poe-mirror", gameSlug: "path-of-exile", gameName: "Path of Exile", rank: "Mirror gear", level: 100, region: "OCE", tags: ["Hand-checked"], priceAud: 189, blurb: "Example heavily geared Path of Exile account." },
  { id: "poe-end", gameSlug: "path-of-exile", gameName: "Path of Exile", rank: "Endgame", level: 95, region: "NA", tags: ["Instant delivery"], priceAud: 129, blurb: "Example endgame account." },
  { id: "poe-atlas", gameSlug: "path-of-exile", gameName: "Path of Exile", rank: "Atlas complete", level: 90, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 99, blurb: "Example atlas-complete account." },
  { id: "poe-league", gameSlug: "path-of-exile", gameName: "Path of Exile", rank: "League start", level: 85, region: "NA", tags: ["Instant delivery"], priceAud: 79, blurb: "Example league-start account." },

  { id: "cod-iri", gameSlug: "call-of-duty", gameName: "Call of Duty", rank: "Iridescent", skins: 50, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 179, blurb: "Example Iridescent account." },
  { id: "cod-top", gameSlug: "call-of-duty", gameName: "Call of Duty", rank: "Top 250", skins: 40, region: "NA", tags: ["Hand-checked"], priceAud: 159, blurb: "Example Top 250 account." },
  { id: "cod-crim", gameSlug: "call-of-duty", gameName: "Call of Duty", rank: "Crimson", skins: 25, region: "OCE", tags: ["Instant delivery"], priceAud: 129, blurb: "Example Crimson account." },
  { id: "cod-dia", gameSlug: "call-of-duty", gameName: "Call of Duty", rank: "Diamond", skins: 18, region: "NA", tags: ["Hand-checked"], priceAud: 109, blurb: "Example Diamond account." },
  { id: "cod-plat", gameSlug: "call-of-duty", gameName: "Call of Duty", rank: "Platinum", skins: 10, region: "OCE", tags: ["Instant delivery"], priceAud: 99, blurb: "Example Platinum account." },
  { id: "cod-gold", gameSlug: "call-of-duty", gameName: "Call of Duty", rank: "Gold", skins: 8, region: "NA", tags: ["Instant delivery"], priceAud: 109, blurb: "Example Gold account with extra camos." },

  { id: "fc-elite", gameSlug: "ea-sports-fc", gameName: "EA Sports FC", rank: "Elite", region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 99, blurb: "Example Elite Division account." },
  { id: "fc-div1", gameSlug: "ea-sports-fc", gameName: "EA Sports FC", rank: "Division 1", region: "NA", tags: ["Hand-checked"], priceAud: 79, blurb: "Example Division 1 account." },
  { id: "fc-div3", gameSlug: "ea-sports-fc", gameName: "EA Sports FC", rank: "Division 3", region: "OCE", tags: ["Instant delivery"], priceAud: 59, blurb: "Example Division 3 account." },

  { id: "rl-ssl", gameSlug: "rocket-league", gameName: "Rocket League", rank: "Supersonic Legend", region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 129, blurb: "Example Supersonic Legend account." },
  { id: "rl-gc", gameSlug: "rocket-league", gameName: "Rocket League", rank: "Grand Champion", region: "NA", tags: ["Hand-checked"], priceAud: 99, blurb: "Example Grand Champion account." },
  { id: "rl-champ", gameSlug: "rocket-league", gameName: "Rocket League", rank: "Champion", region: "OCE", tags: ["Instant delivery"], priceAud: 69, blurb: "Example Champion account." },
  { id: "rl-dia", gameSlug: "rocket-league", gameName: "Rocket League", rank: "Diamond", region: "NA", tags: ["Instant delivery"], priceAud: 49, blurb: "Example Diamond account." },

  { id: "gta-rich", gameSlug: "gta-v", gameName: "GTA V", rank: "Rank 200", level: 200, region: "OCE", tags: ["Hand-checked", "Instant delivery"], priceAud: 149, blurb: "Example high-rank GTA Online account." },
  { id: "gta-stacked", gameSlug: "gta-v", gameName: "GTA V", rank: "Rank 120", level: 120, region: "NA", tags: ["Hand-checked"], priceAud: 119, blurb: "Example stacked GTA Online account." },
  { id: "gta-cars", gameSlug: "gta-v", gameName: "GTA V", rank: "Rank 80", level: 80, region: "OCE", tags: ["Instant delivery"], priceAud: 89, blurb: "Example account with a full garage." },
  { id: "gta-start", gameSlug: "gta-v", gameName: "GTA V", rank: "Rank 40", level: 40, region: "NA", tags: ["Instant delivery"], priceAud: 79, blurb: "Example mid-rank GTA Online account." },
];

const gameOrder = [
  "valorant",
  "world-of-warcraft",
  "apex-legends",
  "counter-strike-2",
  "league-of-legends",
  "fortnite",
  "diablo-iv",
  "path-of-exile",
  "call-of-duty",
  "ea-sports-fc",
  "rocket-league",
  "gta-v",
];

export function listingsFor(slug: string) {
  return accountListings.filter((listing) => listing.gameSlug === slug);
}

export function getListing(slug: string, id: string) {
  return accountListings.find((listing) => listing.gameSlug === slug && listing.id === id) ?? null;
}

export function accountGames() {
  return gameOrder
    .map((slug) => {
      const rows = listingsFor(slug);
      if (rows.length === 0) return null;
      return {
        slug,
        name: rows[0].gameName,
        art: `/art/real/${slug}-hero.jpg`,
        count: rows.length,
        fromAud: Math.min(...rows.map((row) => row.priceAud)),
      };
    })
    .filter((game): game is NonNullable<typeof game> => game !== null);
}

export function listingLine(listing: AccountListing) {
  const parts: string[] = [];
  if (listing.agents != null) parts.push(`${listing.agents} agents`);
  if (listing.skins != null) parts.push(`${listing.skins} skins`);
  if (listing.level != null && listing.agents == null) parts.push(`Level ${listing.level}`);
  parts.push(listing.region);
  return parts.join(" · ");
}
