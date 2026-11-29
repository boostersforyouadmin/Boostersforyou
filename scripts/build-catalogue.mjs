import { writeFileSync } from "node:fs";

const games = [
  ["world-of-warcraft", "World of Warcraft", "MMO"],
  ["wow-mists-of-pandaria", "WoW Mists of Pandaria", "MMO"],
  ["wow-tbc-anniversary", "WoW TBC Anniversary", "MMO"],
  ["wow-classic-fresh", "WoW Classic Fresh", "MMO"],
  ["wow-classic-era", "WoW Classic Era", "MMO"],
  ["wow-classic-hardcore", "WoW Classic Hardcore", "MMO"],
  ["season-of-discovery", "Season of Discovery", "MMO"],
  ["final-fantasy-xiv", "Final Fantasy XIV", "MMO"],
  ["elder-scrolls-online", "The Elder Scrolls Online", "MMO"],
  ["guild-wars-2", "Guild Wars 2", "MMO"],
  ["lost-ark", "Lost Ark", "MMO"],
  ["new-world", "New World", "MMO"],
  ["albion-online", "Albion Online", "MMO"],
  ["old-school-runescape", "Old School RuneScape", "MMO"],
  ["where-winds-meet", "Where Winds Meet", "MMO"],
  ["dune-awakening", "Dune: Awakening", "MMO"],
  ["fellowship", "Fellowship", "MMO"],
  ["diablo-iv", "Diablo IV", "Action RPG"],
  ["diablo-iii", "Diablo III", "Action RPG"],
  ["diablo-ii-resurrected", "Diablo II: Resurrected", "Action RPG"],
  ["diablo-immortal", "Diablo Immortal", "Action RPG"],
  ["path-of-exile", "Path of Exile", "Action RPG"],
  ["path-of-exile-2", "Path of Exile 2", "Action RPG"],
  ["last-epoch", "Last Epoch", "Action RPG"],
  ["borderlands-4", "Borderlands 4", "Action RPG"],
  ["elden-ring-nightreign", "Elden Ring Nightreign", "Action RPG"],
  ["valorant", "Valorant", "Shooter"],
  ["league-of-legends", "League of Legends", "Shooter"],
  ["counter-strike-2", "Counter-Strike 2", "Shooter"],
  ["dota-2", "Dota 2", "Shooter"],
  ["apex-legends", "Apex Legends", "Shooter"],
  ["call-of-duty", "Call of Duty", "Shooter"],
  ["overwatch-2", "Overwatch 2", "Shooter"],
  ["marvel-rivals", "Marvel Rivals", "Shooter"],
  ["rainbow-six-siege", "Rainbow Six Siege", "Shooter"],
  ["the-finals", "The Finals", "Shooter"],
  ["fragpunk", "FragPunk", "Shooter"],
  ["deadlock", "Deadlock", "Shooter"],
  ["battlefield-6", "Battlefield 6", "Shooter"],
  ["delta-force", "Delta Force", "Shooter"],
  ["escape-from-tarkov", "Escape from Tarkov", "Extraction"],
  ["arena-breakout-infinite", "Arena Breakout: Infinite", "Extraction"],
  ["arc-raiders", "ARC Raiders", "Extraction"],
  ["wardogs", "WARDOGS", "Extraction"],
  ["active-matter", "Active Matter", "Extraction"],
  ["destiny-2", "Destiny 2", "Loot shooter"],
  ["destiny-rising", "Destiny Rising", "Loot shooter"],
  ["the-division-2", "The Division 2", "Loot shooter"],
  ["the-first-descendant", "The First Descendant", "Loot shooter"],
  ["helldivers-2", "Helldivers 2", "Co-op"],
  ["warhammer-space-marine-2", "Warhammer 40,000: Space Marine 2", "Co-op"],
  ["monster-hunter-wilds", "Monster Hunter Wilds", "Co-op"],
  ["sea-of-thieves", "Sea of Thieves", "Co-op"],
  ["genshin-impact", "Genshin Impact", "Gacha"],
  ["honkai-star-rail", "Honkai: Star Rail", "Gacha"],
  ["arknights-endfield", "Arknights: Endfield", "Gacha"],
  ["ea-sports-fc", "EA Sports FC", "Sports"],
  ["world-of-tanks", "World of Tanks", "Shooter"],
  ["warcraft-rumble", "Warcraft Rumble", "Strategy"],
  ["marathon", "Marathon", "Extraction"],
  ["highguard", "Highguard", "Shooter"],
  ["pioner", "Pioner", "Extraction"],
];

const packs = {
  MMO: [
    ["currency", "Currency", "Currency bundle", "count", "per bundle", 14, "Bundles", 20],
    ["levelling", "Levelling", "Level range", "range", "per 10 levels", 18, "Bands of 10 levels", 12],
    ["dungeons", "Dungeons", "Dungeon runs", "count", "per run", 16, "Runs", 12],
    ["raids", "Raids", "Raid clear", "ranks", "per difficulty step", 42, "raid"],
    ["pvp", "PvP", "Rated PvP", "ranks", "per bracket", 28, "pvp"],
    ["coaching", "Coaching", "Coaching hour", "count", "per hour", 35, "Hours", 5],
  ],
  "Action RPG": [
    ["levelling", "Levelling", "Level push", "range", "per 10 levels", 16, "Bands of 10 levels", 10],
    ["endgame", "Endgame", "Endgame tiers", "count", "per tier", 22, "Tiers", 10],
    ["gear", "Items", "Gear farm", "count", "per target", 20, "Targets", 8],
    ["currency", "Currency", "Currency bundle", "count", "per bundle", 12, "Bundles", 20],
    ["season", "Season", "Season checklist", "count", "per chapter", 18, "Chapters", 8],
    ["coaching", "Coaching", "Build coaching", "count", "per hour", 35, "Hours", 5],
  ],
  Shooter: [
    ["rank-boost", "Rank", "Rank climb", "ranks", "per division", 22, "ranked"],
    ["placement-matches", "Placements", "Placement matches", "count", "per match", 15, "Matches", 10],
    ["win-boost", "Wins", "Win bundle", "count", "per win", 12, "Wins", 15],
    ["unlocks", "Unlocks", "Unlock grind", "count", "per item", 18, "Items", 8],
    ["coaching", "Coaching", "Coaching hour", "count", "per hour", 32, "Hours", 5],
  ],
  Extraction: [
    ["quests", "Quests", "Quest route", "count", "per quest", 18, "Quests", 12],
    ["reputation", "Reputation", "Trader standing", "range", "per standing band", 20, "Bands", 8],
    ["loot-runs", "Loot", "Loot runs", "count", "per run", 16, "Runs", 12],
    ["currency", "Currency", "Currency bundle", "count", "per bundle", 14, "Bundles", 15],
    ["coaching", "Coaching", "Raid coaching", "count", "per hour", 34, "Hours", 5],
  ],
  "Loot shooter": [
    ["raids", "Raids", "Activity clear", "ranks", "per difficulty step", 30, "raid"],
    ["power", "Power", "Power band", "range", "per band", 22, "Bands", 8],
    ["unlocks", "Unlocks", "Exotic or seal step", "count", "per step", 20, "Steps", 8],
    ["weekly", "Weekly", "Weekly checklist", "count", "per week", 16, "Weeks", 6],
    ["coaching", "Coaching", "Encounter coaching", "count", "per hour", 35, "Hours", 5],
  ],
  "Co-op": [
    ["missions", "Missions", "Mission clears", "count", "per mission", 16, "Missions", 12],
    ["difficulty", "Difficulty", "Difficulty push", "ranks", "per step", 24, "raid"],
    ["unlocks", "Unlocks", "Gear and unlocks", "count", "per unlock", 18, "Unlocks", 10],
    ["coaching", "Coaching", "Squad coaching", "count", "per hour", 32, "Hours", 5],
  ],
  Gacha: [
    ["account-level", "Levelling", "Account level", "range", "per 10 levels", 15, "Bands", 10],
    ["resources", "Currency", "Resource farm", "count", "per route", 14, "Routes", 12],
    ["characters", "Progress", "Character progress", "count", "per character", 22, "Characters", 6],
    ["coaching", "Coaching", "Team coaching", "count", "per hour", 30, "Hours", 5],
  ],
  Sports: [
    ["division", "Rank", "Division climb", "ranks", "per division", 20, "ranked"],
    ["weekend", "Events", "Weekend event", "count", "per entry", 18, "Entries", 8],
    ["coins", "Currency", "Club currency", "count", "per bundle", 12, "Bundles", 15],
    ["coaching", "Coaching", "Tactics hour", "count", "per hour", 32, "Hours", 5],
  ],
  Strategy: [
    ["rank-boost", "Rank", "Rank climb", "ranks", "per division", 16, "ranked"],
    ["collection", "Progress", "Collection progress", "count", "per set", 14, "Sets", 8],
    ["coaching", "Coaching", "Deck coaching", "count", "per hour", 28, "Hours", 5],
  ],
};

const ladderBySlug = {
  valorant: "valorant",
  "league-of-legends": "lol",
  "counter-strike-2": "premier",
  "dota-2": "dota",
  "apex-legends": "apex",
  "call-of-duty": "cod",
  "overwatch-2": "ow2",
  "marvel-rivals": "rivals",
};

function blurb(game, serviceName, category) {
  return `A ${category.toLowerCase()} job for ${game}: ${serviceName.toLowerCase()}, played by hand and priced in AUD before it starts.`;
}

const catalogue = games.map(([slug, name, genre]) => {
  const rows = packs[genre];
  return {
    slug,
    name,
    genre,
    blurb: `${name} services on the Boostersforyou desk: progression, clears, and coaching, quoted in AUD.`,
    services: rows.map((row) => {
      const [slugPart, category, title, mode, unit, from, extra, max] = row;
      const service = {
        slug: slugPart,
        category,
        name: title,
        blurb: blurb(name, title, category),
        mode,
        unit,
        exampleFromAud: from,
        addons: mode === "count" && extra === "Hours" ? ["notes", "priority"] : ["priority", "offline", "stream"],
      };
      if (mode === "ranks") {
        service.ladder = extra === "ranked" ? ladderBySlug[slug] || "ranked" : extra;
      } else {
        service.count = { label: extra, min: 1, max };
      }
      return service;
    }),
  };
});

const payload = {
  researched: "2026-11-26",
  note: "Games follow Overgear's public roster (homepage, sitemap footer, and llms.txt) as of November 2026. Service names, blurbs, and prices are original Boostersforyou examples, not copied listings.",
  gameCount: catalogue.length,
  serviceCount: catalogue.reduce((sum, game) => sum + game.services.length, 0),
  games: catalogue,
};

writeFileSync("data/catalogue.json", JSON.stringify(payload, null, 2));
console.log(payload.gameCount, payload.serviceCount);
