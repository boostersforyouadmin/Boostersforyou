export type CurrencyServer = { id: string; label: string; rateUsd: number };
export type CurrencyFaction = { id: string; label: string; rateUsd: number };

export type CurrencyListing = {
  slug: string;
  name: string;
  currency: string;
  art: string;
  /** Price of `per` units, in USD. `per` is 1000 for gold-style currencies and 1 for orbs. */
  per: number;
  perLabel: string;
  amounts: number[];
  delivery: string[];
  servers: CurrencyServer[];
  factions?: CurrencyFaction[];
  placeholder: boolean;
  source: string;
};

const regions = (rateUsd: number): CurrencyServer[] => [
  { id: "us", label: "US", rateUsd },
  { id: "eu", label: "EU", rateUsd },
];

const wowFactions = (rateUsd: number): CurrencyFaction[] => [
  { id: "alliance", label: "Alliance", rateUsd },
  { id: "horde", label: "Horde", rateUsd },
];

const goldAmounts = [10_000, 50_000, 100_000, 500_000];
const bulkAmounts = [1_000_000, 5_000_000, 10_000_000, 50_000_000];

function kinah(label: string, perUnit: number): CurrencyServer {
  return { id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"), label, rateUsd: perUnit * 1000 };
}

const aionServers: CurrencyServer[] = [
  ["Kaisinel", 5.902e-7], ["Nania", 6.3e-7], ["Ereshkigal", 6.508e-7], ["Nezekan", 6.575e-7], ["Bakarma", 6.619e-7],
  ["Kromede", 6.675e-7], ["Israphel", 6.73e-7], ["Lumiel", 6.785e-7], ["Marchutan", 6.87e-7], ["Fregion", 6.877e-7],
  ["Hithanya", 6.893e-7], ["Azphel", 6.906e-7], ["Ludra", 6.935e-7], ["Vaizel", 7.004e-7], ["Triniel", 7.021e-7],
  ["Zemurru", 7.122e-7], ["Hadala", 7.126e-7], ["Zikel", 7.21e-7], ["Nemon", 7.289e-7], ["Siel", 7.326e-7],
  ["Kasaka", 7.399e-7], ["Yustiel", 7.744e-7], ["Meslamtaeda", 7.829e-7], ["Agnita", 7.83e-7], ["Ariel", 7.891e-7],
  ["Daminu", 8.102e-7], ["Beritra", 8.289e-7], ["Fafnir", 8.377e-7], ["Odar", 8.406e-7], ["Ulgorn", 8.539e-7],
  ["Luteros", 8.829e-7], ["Munin", 8.843e-7], ["Baba", 8.93e-7], ["Quai", 8.939e-7], ["Tahavatha", 9.078e-7],
  ["Phernos", 9.276e-7], ["Tsenka", 9.297e-7], ["Tiamat", 9.298e-7], ["Lamuatan", 9.403e-7], ["Tassin", 1.01e-6],
  ["Indnath", 1.02e-6], ["Atiel", 1.03e-6], ["Ishtar", 1.09e-6], ["Kochi", 1.13e-6], ["Gauss", 1.27e-6], ["Nathara", 1.8e-6],
].map(([label, perUnit]) => kinah(String(label), Number(perUnit)));

const catalogueSource = "Overgear list price in the imported catalogue. Sale prices ignored.";

export const currencyListings: CurrencyListing[] = [
  {
    slug: "aion-2",
    name: "Aion 2",
    currency: "Kinah",
    art: "/art/aion-2.jpg",
    per: 1000,
    perLabel: "1k",
    amounts: bulkAmounts,
    delivery: ["Trade", "Mail"],
    servers: aionServers,
    placeholder: false,
    source: catalogueSource,
  },
  {
    slug: "albion-online",
    name: "Albion Online",
    currency: "Silver",
    art: "/art/covers/albion-online.webp",
    per: 1000,
    perLabel: "1k",
    amounts: [10_000_000, 50_000_000, 100_000_000, 500_000_000],
    delivery: ["Trade"],
    servers: [
      { id: "eu", label: "EU", rateUsd: 1.86e-7 * 1000 },
      { id: "asia", label: "Asia", rateUsd: 1.93e-7 * 1000 },
      { id: "us", label: "US", rateUsd: 2.06e-7 * 1000 },
    ],
    placeholder: false,
    source: catalogueSource,
  },
  {
    slug: "diablo-iv",
    name: "Diablo IV",
    currency: "Gold",
    art: "/art/covers/diablo-iv.webp",
    per: 1000,
    perLabel: "1k",
    amounts: goldAmounts,
    delivery: ["Trade"],
    servers: regions(0.03),
    placeholder: true,
    source: "No per-unit gold rate in the imported catalogue. Placeholder.",
  },
  {
    slug: "ea-sports-fc",
    name: "EA Sports FC",
    currency: "Coins",
    art: "/art/covers/ea-sports-fc.webp",
    per: 1000,
    perLabel: "1k",
    amounts: [10_000, 50_000, 100_000, 500_000],
    delivery: ["Transfer"],
    servers: [{ id: "console-pc", label: "All platforms", rateUsd: 0.04 }],
    placeholder: true,
    source: "No coin rate in the imported catalogue. Placeholder.",
  },
  {
    slug: "escape-from-tarkov",
    name: "Escape from Tarkov",
    currency: "Roubles",
    art: "/art/covers/escape-from-tarkov.webp",
    per: 1000,
    perLabel: "1k",
    amounts: [1_000_000, 5_000_000, 10_000_000, 30_000_000],
    delivery: ["Flea market", "In-person trade"],
    servers: regions(8.54e-6 * 1000),
    placeholder: false,
    source: "Overgear list price on Rubles Farm, per rouble. Sale prices ignored.",
  },
  {
    slug: "final-fantasy-xiv",
    name: "Final Fantasy XIV",
    currency: "Gil",
    art: "/art/covers/final-fantasy-xiv.webp",
    per: 1000,
    perLabel: "1k",
    amounts: bulkAmounts,
    delivery: ["Trade"],
    servers: regions(0.02),
    placeholder: true,
    source: "Gil marketplace had no priced rows in the import. Placeholder.",
  },
  {
    slug: "guild-wars-2",
    name: "Guild Wars 2",
    currency: "Gold",
    art: "/art/covers/guild-wars-2.webp",
    per: 1000,
    perLabel: "1k",
    amounts: [100, 500, 1000, 5000],
    delivery: ["Mail", "Trade"],
    servers: regions(8),
    placeholder: true,
    source: "The imported Gold Farm is a service price, not a per-gold rate. Placeholder.",
  },
  {
    slug: "last-epoch",
    name: "Last Epoch",
    currency: "Gold",
    art: "/art/covers/last-epoch.webp",
    per: 1000,
    perLabel: "1k",
    amounts: bulkAmounts,
    delivery: ["Trade"],
    servers: [
      { id: "legacy-softcore", label: "Legacy - Softcore", rateUsd: 3e-8 * 1000 },
      { id: "seasonal-softcore", label: "Seasonal - Softcore", rateUsd: 3.42e-7 * 1000 },
      { id: "legacy-hardcore", label: "Legacy - Hardcore", rateUsd: 1.51e-6 * 1000 },
      { id: "seasonal-hardcore", label: "Seasonal - Hardcore", rateUsd: 3.8e-6 * 1000 },
    ],
    placeholder: false,
    source: catalogueSource,
  },
  {
    slug: "lost-ark",
    name: "Lost Ark",
    currency: "Gold",
    art: "/art/covers/lost-ark.webp",
    per: 1000,
    perLabel: "1k",
    amounts: [10_000, 50_000, 100_000, 500_000],
    delivery: ["Mail", "Auction house"],
    servers: [
      ["Gienah", 3.76e-5], ["Arcturus", 3.81e-5], ["Elpon", 3.83e-5], ["Ratik", 3.83e-5], ["Ortuus", 3.85e-5],
      ["Luterra", 4.04e-5], ["Balthorr", 4.11e-5], ["Nineveh", 4.11e-5], ["Inanna", 4.13e-5], ["Brelshaza", 4.13e-5],
      ["Thaemine", 4.13e-5], ["Vairgrys", 7.3e-5],
    ].map(([label, perUnit]) => kinah(String(label), Number(perUnit))),
    placeholder: false,
    source: catalogueSource,
  },
  {
    slug: "old-school-runescape",
    name: "Old School RuneScape",
    currency: "Gold",
    art: "/art/covers/old-school-runescape.webp",
    per: 1000,
    perLabel: "1k",
    amounts: bulkAmounts,
    delivery: ["Trade"],
    servers: regions(0.0003),
    placeholder: true,
    source: "OSRS gold had no priced rows in the import. Placeholder.",
  },
  {
    slug: "path-of-exile",
    name: "Path of Exile",
    currency: "Divine orbs",
    art: "/art/covers/path-of-exile.webp",
    per: 1,
    perLabel: "orb",
    amounts: [10, 20, 50, 100],
    delivery: ["Trade"],
    servers: [
      { id: "league-softcore", label: "League softcore", rateUsd: 0.45 },
      { id: "league-hardcore", label: "League hardcore", rateUsd: 0.55 },
    ],
    placeholder: true,
    source: "Divine orb rows were headings without prices. Placeholder per orb.",
  },
  {
    slug: "path-of-exile-2",
    name: "Path of Exile 2",
    currency: "Divine orbs",
    art: "/art/covers/path-of-exile-2.webp",
    per: 1,
    perLabel: "orb",
    amounts: [10, 20, 50, 100],
    delivery: ["Trade"],
    servers: [
      { id: "league-softcore", label: "League softcore", rateUsd: 0.4 },
      { id: "league-hardcore", label: "League hardcore", rateUsd: 0.5 },
    ],
    placeholder: true,
    source: "Divine orb rows were headings without prices. Placeholder per orb.",
  },
  {
    slug: "season-of-discovery",
    name: "Season of Discovery",
    currency: "Gold",
    art: "/art/covers/season-of-discovery.webp",
    per: 1000,
    perLabel: "1k",
    amounts: goldAmounts,
    delivery: ["Mail", "Trade"],
    servers: [
      { id: "crusader-strike", label: "Crusader Strike", rateUsd: 0.0079 * 1000 },
      { id: "living-flame", label: "Living Flame", rateUsd: 0.0079 * 1000 },
      { id: "wild-growth", label: "Wild Growth", rateUsd: 0.0079 * 1000 },
    ],
    factions: [
      { id: "alliance", label: "Alliance", rateUsd: 0.0079 * 1000 },
      { id: "horde", label: "Horde", rateUsd: 0.0087 * 1000 },
    ],
    placeholder: false,
    source: "Overgear list price on SoD Gold, cheapest faction options. Sale prices ignored.",
  },
  {
    slug: "elder-scrolls-online",
    name: "The Elder Scrolls Online",
    currency: "Gold",
    art: "/art/covers/elder-scrolls-online.webp",
    per: 1000,
    perLabel: "1k",
    amounts: bulkAmounts,
    delivery: ["Mail", "Trade"],
    servers: [
      { id: "na", label: "North America", rateUsd: 0.02 },
      { id: "eu", label: "Europe", rateUsd: 0.02 },
    ],
    placeholder: true,
    source: "Gold heading had no priced rows. Placeholder.",
  },
  {
    slug: "wow-classic-era",
    name: "WoW Classic Era",
    currency: "Gold",
    art: "/art/covers/wow-classic-era.webp",
    per: 1000,
    perLabel: "1k",
    amounts: goldAmounts,
    delivery: ["Mail", "Trade"],
    servers: regions(0.09),
    factions: wowFactions(0.09),
    placeholder: true,
    source: "Era gold heading had no priced rows. Placeholder.",
  },
  {
    slug: "wow-classic-hardcore",
    name: "WoW Classic Hardcore",
    currency: "Gold",
    art: "/art/covers/wow-classic-hardcore.webp",
    per: 1000,
    perLabel: "1k",
    amounts: goldAmounts,
    delivery: ["Mail", "Trade"],
    servers: regions(0.18),
    factions: wowFactions(0.18),
    placeholder: true,
    source: "Hardcore gold heading had no priced rows. Placeholder.",
  },
  {
    slug: "wow-forever",
    name: "WoW Forever",
    currency: "Gold",
    art: "/art/wow-forever.jpg",
    per: 1000,
    perLabel: "1k",
    amounts: goldAmounts,
    delivery: ["Mail", "Trade"],
    servers: regions(0.12),
    factions: wowFactions(0.12),
    placeholder: true,
    source: "Imported gold lines are farm jobs, not a per-gold rate. Placeholder.",
  },
  {
    slug: "wow-mists-of-pandaria",
    name: "WoW Mists of Pandaria",
    currency: "Gold",
    art: "/art/covers/wow-mists-of-pandaria.webp",
    per: 1000,
    perLabel: "1k",
    amounts: goldAmounts,
    delivery: ["Mail", "Trade"],
    servers: regions(0.07),
    factions: wowFactions(0.07),
    placeholder: true,
    source: "MoP Classic gold heading had no priced rows. Placeholder.",
  },
  {
    slug: "world-of-warcraft",
    name: "WoW Retail",
    currency: "Gold",
    art: "/art/covers/world-of-warcraft.webp",
    per: 1000,
    perLabel: "1k",
    amounts: goldAmounts,
    delivery: ["Mail", "Trade"],
    servers: regions(0.05),
    factions: wowFactions(0.05),
    placeholder: true,
    source: "Retail gold page had no per-unit rows in the import. Placeholder.",
  },
  {
    slug: "wow-tbc-anniversary",
    name: "WoW TBC Anniversary",
    currency: "Gold",
    art: "/art/covers/wow-tbc-anniversary.webp",
    per: 1000,
    perLabel: "1k",
    amounts: goldAmounts,
    delivery: ["Mail", "Trade"],
    servers: regions(0.11),
    factions: wowFactions(0.11),
    placeholder: true,
    source: "TBC Anniversary gold heading had no priced rows. Placeholder.",
  },
];

export type CurrencyGame = {
  slug: string;
  name: string;
  currency: string;
  art: string;
  per: number;
  perLabel: string;
  delivery: string[];
  servers: { id: string; label: string }[];
  factions?: { id: string; label: string }[];
};

function toGame(listing: CurrencyListing): CurrencyGame {
  return {
    slug: listing.slug,
    name: listing.name,
    currency: listing.currency,
    art: listing.art,
    per: listing.per,
    perLabel: listing.perLabel,
    delivery: listing.delivery,
    servers: listing.servers.map(({ id, label }) => ({ id, label })),
    factions: listing.factions?.map(({ id, label }) => ({ id, label })),
  };
}

export function listCurrency() {
  return [...currencyListings].sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export function listCurrencyGames() {
  return listCurrency().map(toGame);
}

export function getCurrency(slug: string) {
  return currencyListings.find((item) => item.slug === slug) ?? null;
}

export function getCurrencyGame(slug: string) {
  const listing = getCurrency(slug);
  return listing ? toGame(listing) : null;
}
