import { readFileSync } from "node:fs";
import path from "node:path";

import type { ScheduleConfig } from "@/lib/catalogue-schedule";

export type { ScheduleConfig, SchedulePattern, ScheduleSlot, ScheduleWindow } from "@/lib/catalogue-schedule";

/**
 * Game catalogues live in data/catalogues/<slug>.json.
 * To import another game, add that file in the same shape as world-of-warcraft.json
 * and add its slug to `catalogueSlugs` below.
 *
 * Files are read at runtime so the typechecker does not have to hold every catalogue.
 */

export type CataloguePrice = {
  id: string;
  label: string;
  detail?: string;
  priceUsd: number | null;
  included?: boolean;
  quote?: boolean;
  todo?: boolean;
};

export type OptionChoice = {
  id: string;
  label: string;
  priceUsd: number | null;
  mode: "add" | "percent" | "package" | "quote" | "included";
  etaHours?: number | null;
};

export type OptionGroup = {
  id: string;
  label: string;
  kind: "single" | "multi" | "note";
  choices: OptionChoice[];
};

export type CatalogueMethod = { id: string; label: string; detail?: string };

export type CatalogueService = {
  slug: string;
  name: string;
  badge?: string;
  popular?: boolean;
  liveSchedule?: boolean;
  todo?: boolean;
  image: string;
  bullets: string[];
  summary: string;
  pills: string[];
  whatYouGet: string[];
  howItWorks: string[];
  requirements: string[];
  estimate: string;
  regions: string[];
  methods: CatalogueMethod[];
  variants: CataloguePrice[];
  lootOptions: CataloguePrice[];
  addons: CataloguePrice[];
  optionGroups?: OptionGroup[];
  notes?: string[];
  priceFromUsd?: number | null;
  /** True when the list price is the whole price, not a starting price. */
  fixedPrice?: boolean;
  schedule?: ScheduleConfig | null;
  faq: { q: string; a: string }[];
};

export type CatalogueCategory = {
  slug: string;
  name: string;
  blurb: string;
  image: string;
  services: CatalogueService[];
};

export type GameCatalogue = {
  slug: string;
  name: string;
  intro: string;
  trust: string;
  versions: { slug: string; label: string }[];
  info: { title: string; body: string }[];
  faq: { q: string; a: string }[];
  categories: CatalogueCategory[];
};

const catalogueSlugs = [
  "world-of-warcraft",
  "wow-mists-of-pandaria",
  "wow-tbc-anniversary",
  "wow-classic-era",
  "wow-classic-hardcore",
  "season-of-discovery",
  "active-matter",
  "albion-online",
  "apex-legends",
  "arc-raiders",
  "arena-breakout-infinite",
  "arknights-endfield",
  "battlefield-6",
  "call-of-duty",
  "counter-strike-2",
  "destiny-2",
  "deadlock",
  "delta-force",
  "destiny-rising",
  "diablo-ii-resurrected",
  "diablo-iii",
  "diablo-iv",
  "diablo-immortal",
  "the-division-2",
  "dota-2",
  "dune-awakening",
  "ea-sports-fc",
  "escape-from-tarkov",
  "elden-ring-nightreign",
  "elder-scrolls-online",
  "fellowship",
  "final-fantasy-xiv",
  "genshin-impact",
  "guild-wars-2",
  "helldivers-2",
  "last-epoch",
  "league-of-legends",
  "lost-ark",
  "marathon",
  "marvel-rivals",
  "monster-hunter-wilds",
  "old-school-runescape",
  "overwatch-2",
  "path-of-exile",
  "path-of-exile-2",
  "rainbow-six-siege",
  "sea-of-thieves",
  "warhammer-space-marine-2",
  "the-finals",
  "the-first-descendant",
  "valorant",
  "wardogs",
  "where-winds-meet",
  "world-of-tanks",
  "aion-2",
  "fortnite",
  "gears-of-war-e-day",
  "gta-6",
  "nba-2k",
  "pubg",
  "pubg-mobile",
  "rob-run",
  "torchlight-infinite",
  "warframe",
  "wow-forever",
] as const;

const catalogueCache = new Map<string, GameCatalogue>();

function readCatalogue(slug: string) {
  const cached = catalogueCache.get(slug);
  if (cached) return cached;
  const file = path.join(process.cwd(), "data", "catalogues", `${slug}.json`);
  const game = JSON.parse(readFileSync(file, "utf8")) as GameCatalogue;
  catalogueCache.set(slug, game);
  return game;
}

export function listCatalogues() {
  return catalogueSlugs.map((slug) => readCatalogue(slug));
}

export function getGameCatalogue(slug: string) {
  if (!(catalogueSlugs as readonly string[]).includes(slug)) return null;
  return readCatalogue(slug);
}

export function getCatalogueService(gameSlug: string, serviceSlug: string) {
  const game = getGameCatalogue(gameSlug);
  if (!game) return null;
  for (const category of game.categories) {
    const service = category.services.find((item) => item.slug === serviceSlug);
    if (service) return { game, category, service };
  }
  return null;
}

export function catalogueServices(game: GameCatalogue) {
  return game.categories.flatMap((category) => category.services.map((service) => ({ category, service })));
}

export function fromPriceUsd(service: CatalogueService) {
  if (service.priceFromUsd != null) return service.priceFromUsd;
  const amounts = service.variants.map((item) => item.priceUsd).filter((price): price is number => price != null);
  return amounts.length ? Math.min(...amounts) : null;
}
