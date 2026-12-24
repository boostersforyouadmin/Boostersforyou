/** Short names buyers type. Matched exactly, in addition to the game's full name. */
const aliases: Record<string, string[]> = {
  "world-of-warcraft": ["wow", "warcraft"],
  "wow-mists-of-pandaria": ["wow", "mop", "mists"],
  "wow-tbc-anniversary": ["wow", "tbc"],
  "wow-classic-era": ["wow", "era", "classic"],
  "wow-classic-hardcore": ["wow", "hc", "hardcore"],
  "wow-forever": ["wow"],
  "final-fantasy-xiv": ["ffxiv", "ff14", "ff"],
  "elder-scrolls-online": ["eso", "teso"],
  "guild-wars-2": ["gw2", "gw"],
  "lost-ark": ["loa"],
  "new-world": ["nw"],
  "albion-online": ["albion", "ao"],
  "old-school-runescape": ["osrs", "rs"],
  "where-winds-meet": ["wwm"],
  "dune-awakening": ["dune"],
  "diablo-iv": ["d4", "diablo4", "diablo 4"],
  "diablo-iii": ["d3", "diablo3", "diablo 3"],
  "diablo-ii-resurrected": ["d2r", "d2", "diablo2", "diablo 2"],
  "diablo-immortal": ["di"],
  "path-of-exile": ["poe"],
  "path-of-exile-2": ["poe2", "poe 2"],
  "last-epoch": ["le"],
  valorant: ["val", "valo"],
  "league-of-legends": ["lol", "league"],
  "counter-strike-2": ["cs2", "csgo", "cs"],
  "dota-2": ["dota"],
  "apex-legends": ["apex"],
  "call-of-duty": ["cod", "warzone", "mw"],
  "overwatch-2": ["ow", "ow2", "overwatch"],
  "marvel-rivals": ["rivals", "mr"],
  "rainbow-six-siege": ["r6", "r6s", "siege", "rss"],
  "the-finals": ["finals"],
  deadlock: ["dl"],
  "escape-from-tarkov": ["eft", "tarkov"],
  "arena-breakout-infinite": ["abi"],
  "arc-raiders": ["arc"],
  "destiny-2": ["d2", "destiny"],
  "destiny-rising": ["rising"],
  "the-division-2": ["td2", "division"],
  "the-first-descendant": ["tfd"],
  "helldivers-2": ["hd2", "helldivers"],
  "warhammer-space-marine-2": ["sm2", "wh40k"],
  "monster-hunter-wilds": ["mhw", "mhwilds"],
  "sea-of-thieves": ["sot"],
  "genshin-impact": ["gi", "genshin"],
  "honkai-star-rail": ["hsr", "honkai"],
  "arknights-endfield": ["endfield", "ak"],
  "ea-sports-fc": ["fc", "fifa", "eafc"],
  "world-of-tanks": ["wot"],
  fortnite: ["fn"],
  "gta-6": ["gta", "gta6", "gta 6"],
  "nba-2k": ["nba", "2k"],
  "pubg": ["pubg"],
  "pubg-mobile": ["pubgm"],
  warframe: ["wf"],
  "aion-2": ["aion"],
  "gears-of-war-e-day": ["gears", "gow"],
  "battlefield-6": ["bf6", "bf"],
  "delta-force": ["df"],
  "black-desert-online": ["bdo"],
  "rocket-league": ["rl"],
};

export function gameMatchesQuery(game: { slug: string; name: string }, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return false;
  const name = game.name.toLowerCase();
  const slug = game.slug.toLowerCase();
  if (name.includes(needle) || slug.includes(needle) || slug.replace(/-/g, " ").includes(needle)) return true;
  const names = aliases[game.slug] ?? [];
  return names.some((alias) => alias === needle || (needle.length >= 3 && alias.startsWith(needle)));
}

/** Higher scores are closer matches. Catalogue order breaks ties. */
export function gameMatchScore(game: { slug: string; name: string }, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle || !gameMatchesQuery(game, needle)) return 0;
  const name = game.name.toLowerCase();
  const slug = game.slug.toLowerCase();
  const slugWords = slug.replace(/-/g, " ");
  const names = aliases[game.slug] ?? [];
  if (name === needle || slug === needle || slugWords === needle) return 100;
  if (name.startsWith(needle) || names.includes(needle)) return 80;
  if (name.split(/\s+/).some((word) => word.startsWith(needle))) return 60;
  if (name.includes(needle) || slug.includes(needle) || slugWords.includes(needle)) return 40;
  return 20;
}

export function closestMatchingGame<T extends { slug: string; name: string }>(matched: T[], query: string) {
  let best: T | null = null;
  let bestScore = 0;
  for (const game of matched) {
    const score = gameMatchScore(game, query);
    if (score > bestScore) {
      best = game;
      bestScore = score;
    }
  }
  return best;
}
