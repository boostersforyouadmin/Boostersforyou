import data from "../../data/catalogue.json";

export type CatalogueService = (typeof data.games)[number]["services"][number];
export type CatalogueGame = (typeof data.games)[number];

export const catalogueMeta = {
  researched: data.researched,
  note: data.note,
  gameCount: data.gameCount,
  serviceCount: data.serviceCount,
};

export const games = data.games;
export const regions = ["Oceania", "North America", "Europe", "Asia"] as const;

export function getGame(slug: string) {
  return games.find((game) => game.slug === slug);
}

export function genres() {
  return ["All", ...Array.from(new Set(games.map((game) => game.genre)))];
}

function numbered(names: string[], labels: string[]) {
  return names.flatMap((name) => labels.map((label) => `${name} ${label}`));
}

export const ladders: Record<string, string[]> = {
  valorant: [...numbered(["Iron", "Bronze", "Silver", "Gold", "Platinum", "Diamond", "Ascendant", "Immortal"], ["1", "2", "3"]), "Radiant"],
  lol: [...numbered(["Iron", "Bronze", "Silver", "Gold", "Platinum", "Emerald", "Diamond"], ["IV", "III", "II", "I"]), "Master", "Grandmaster", "Challenger"],
  premier: ["0–4,999", "5,000–9,999", "10,000–14,999", "15,000–19,999", "20,000–24,999", "25,000–29,999", "30,000+"],
  dota: [...numbered(["Herald", "Guardian", "Crusader", "Archon", "Legend", "Ancient", "Divine"], ["1", "2", "3", "4", "5"]), "Immortal"],
  apex: [...numbered(["Rookie", "Bronze", "Silver", "Gold", "Platinum", "Diamond"], ["IV", "III", "II", "I"]), "Master", "Predator"],
  cod: [...numbered(["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Crimson"], ["I", "II", "III"]), "Iridescent", "Top 250"],
  ow2: [...numbered(["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master", "Grandmaster", "Champion"], ["5", "4", "3", "2", "1"]), "Top 500"],
  rivals: [...numbered(["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Grandmaster", "Celestial"], ["III", "II", "I"]), "Eternity", "One Above All"],
  ranked: ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Master"],
  raid: ["Story", "Normal", "Hard", "Apex"],
  pvp: ["Open", "Contender", "Rival", "Duelist", "Champion"],
};

const addonCatalog = {
  priority: { id: "priority", name: "Priority", detail: "Starts ahead of a standard booking.", extraAud: 24 },
  offline: { id: "offline", name: "Appear offline", detail: "Hidden on the friends list where the game allows it.", extraAud: 8 },
  stream: { id: "stream", name: "Watch-along", detail: "A private stream of the session.", extraAud: 15 },
  notes: { id: "notes", name: "Written notes", detail: "A short recap after the session.", extraAud: 10 },
};

export type Offer = {
  game: CatalogueGame;
  service: CatalogueService;
  slug: string;
  mode: "ranks" | "count";
  ranks: string[];
  countLabel: string;
  countMin: number;
  countMax: number;
  queues: string[];
  addons: { id: string; name: string; detail: string; extraAud: number }[];
};

export function getOffer(gameSlug: string, serviceSlug: string): Offer | null {
  const game = getGame(gameSlug);
  const service = game?.services.find((item) => item.slug === serviceSlug);
  if (!game || !service) return null;
  const ladderKey = "ladder" in service ? service.ladder : undefined;
  const ranks = ladderKey ? ladders[ladderKey] ?? ladders.ranked : [];
  const count = "count" in service ? service.count : undefined;
  return {
    game,
    service,
    slug: service.slug,
    mode: service.mode === "ranks" ? "ranks" : "count",
    ranks,
    countLabel: count?.label ?? "Amount",
    countMin: count?.min ?? 1,
    countMax: count?.max ?? 10,
    queues: ["Standard", "Priority queue"],
    addons: service.addons.map((id) => addonCatalog[id as keyof typeof addonCatalog]).filter(Boolean),
  };
}

export function allOffers() {
  return games.flatMap((game) => game.services.map((service) => ({ slug: game.slug, service: service.slug })));
}

export function examplePrice(
  offer: Offer,
  input: { current: string; desired: string; amount: number; addons: string[] },
) {
  let steps = input.amount;
  if (offer.mode === "ranks") {
    const from = offer.ranks.indexOf(input.current);
    const to = offer.ranks.indexOf(input.desired);
    steps = from >= 0 && to > from ? to - from : 0;
  }
  const extras = offer.addons.filter((addon) => input.addons.includes(addon.id)).reduce((sum, addon) => sum + addon.extraAud, 0);
  return steps * offer.service.exampleFromAud + extras;
}
