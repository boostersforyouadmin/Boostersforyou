export type Service = {
  id: string;
  name: string;
  summary: string;
  exampleFromAud: number;
  unit: string;
  featured?: boolean;
};

export type Game = {
  slug: string;
  name: string;
  genre: string;
  blurb: string;
  ladder: string;
  accent: string;
  services: Service[];
};

export const games: Game[] = [
  {
    slug: "valorant",
    name: "Valorant",
    genre: "Tactical shooter",
    blurb:
      "Act rank, placement matches, and duo climbs through Immortal and Radiant.",
    ladder: "Iron through Radiant. The live act is named on your quote.",
    accent: "#ff5a6a",
    services: [
      {
        id: "rank",
        name: "Rank boost",
        summary: "A piloted or duo climb from your current tier to an agreed goal.",
        exampleFromAud: 29,
        unit: "per division",
        featured: true,
      },
      {
        id: "placements",
        name: "Placement matches",
        summary: "The new-act placement games, played to a target band you set.",
        exampleFromAud: 18,
        unit: "per match",
      },
      {
        id: "wins",
        name: "Win boost",
        summary: "A set number of ranked wins, without locking a final tier.",
        exampleFromAud: 16,
        unit: "per win",
      },
      {
        id: "coaching",
        name: "Coaching",
        summary: "You play. A high-rank player talks through aim, utility, and mid-round calls.",
        exampleFromAud: 35,
        unit: "per hour",
      },
    ],
  },
  {
    slug: "league-of-legends",
    name: "League of Legends",
    genre: "MOBA",
    blurb: "Division boosts, net wins, and placements on Summoner’s Rift.",
    ladder: "Iron through Challenger, on the queue you name.",
    accent: "#c8aa6e",
    services: [
      {
        id: "rank",
        name: "Division boost",
        summary: "From your current division to a goal division, solo or duo.",
        exampleFromAud: 12,
        unit: "per division",
        featured: true,
      },
      {
        id: "placements",
        name: "Placement matches",
        summary: "Provisional games after a reset or a fresh season.",
        exampleFromAud: 10,
        unit: "per match",
      },
      {
        id: "wins",
        name: "Net wins",
        summary: "A fixed number of ranked wins on your preferred role.",
        exampleFromAud: 8,
        unit: "per win",
      },
      {
        id: "mastery",
        name: "Champion mastery",
        summary: "Mastery tokens and levels on a champion you choose.",
        exampleFromAud: 15,
        unit: "per level",
      },
      {
        id: "coaching",
        name: "Coaching",
        summary: "VOD review or a live session on wave control, vision, and team fights.",
        exampleFromAud: 30,
        unit: "per hour",
      },
    ],
  },
  {
    slug: "cs2",
    name: "Counter-Strike 2",
    genre: "Tactical shooter",
    blurb: "Premier rating, FACEIT levels, Wingman, and placement games.",
    ladder: "Premier rating, competitive rank, and FACEIT levels 1–10.",
    accent: "#f0a04b",
    services: [
      {
        id: "premier",
        name: "Premier rating",
        summary: "A rating target on Premier, played from a region-matched connection.",
        exampleFromAud: 40,
        unit: "per 1,000 rating",
        featured: true,
      },
      {
        id: "faceit",
        name: "FACEIT level",
        summary: "A level climb on FACEIT. Your account details stay in the quote, not this form.",
        exampleFromAud: 25,
        unit: "per level",
      },
      {
        id: "wingman",
        name: "Wingman rank",
        summary: "Competitive or Wingman rank, including a short placement set.",
        exampleFromAud: 20,
        unit: "per rank",
      },
      {
        id: "coaching",
        name: "Coaching",
        summary: "Utility lineups, trade timing, and demo review on a map you pick.",
        exampleFromAud: 35,
        unit: "per hour",
      },
    ],
  },
  {
    slug: "marvel-rivals",
    name: "Marvel Rivals",
    genre: "Hero shooter",
    blurb: "Ranked climbs towards One Above All, plus hero proficiency.",
    ladder: "Bronze through One Above All.",
    accent: "#e85dff",
    services: [
      {
        id: "rank",
        name: "Rank boost",
        summary: "A division climb on the role you prefer, piloted or duo.",
        exampleFromAud: 18,
        unit: "per division",
        featured: true,
      },
      {
        id: "wins",
        name: "Win boost",
        summary: "A set of ranked wins without a fixed destination tier.",
        exampleFromAud: 12,
        unit: "per win",
      },
      {
        id: "placements",
        name: "Placement matches",
        summary: "Placement games after a reset, aimed at a band you choose.",
        exampleFromAud: 14,
        unit: "per match",
      },
      {
        id: "proficiency",
        name: "Hero proficiency",
        summary: "Proficiency progress on heroes you want unlocked or raised.",
        exampleFromAud: 20,
        unit: "per hero",
      },
      {
        id: "coaching",
        name: "Coaching",
        summary: "Ult economy, team-up timing, and how to stop feeding a snowball.",
        exampleFromAud: 30,
        unit: "per hour",
      },
    ],
  },
  {
    slug: "dota-2",
    name: "Dota 2",
    genre: "MOBA",
    blurb: "MMR gains, calibration games, and role-specific coaching.",
    ladder: "Medal and MMR. The medal names on your account are confirmed before play.",
    accent: "#e23b3b",
    services: [
      {
        id: "mmr",
        name: "MMR boost",
        summary: "A target MMR on the role you queue, piloted or party.",
        exampleFromAud: 20,
        unit: "per 100 MMR",
        featured: true,
      },
      {
        id: "calibration",
        name: "Calibration",
        summary: "Calibration matches with a medal band written into the quote.",
        exampleFromAud: 15,
        unit: "per match",
      },
      {
        id: "wins",
        name: "Win boost",
        summary: "A fixed number of ranked wins, role noted up front.",
        exampleFromAud: 12,
        unit: "per win",
      },
      {
        id: "coaching",
        name: "Coaching",
        summary: "Lane equilibrium, item timing, and replay review for one role.",
        exampleFromAud: 35,
        unit: "per hour",
      },
    ],
  },
  {
    slug: "apex-legends",
    name: "Apex Legends",
    genre: "Battle royale",
    blurb: "Ranked tiers through Master and Predator, plus badge hunts.",
    ladder: "Rookie through Predator. The current split is named on the quote.",
    accent: "#da292a",
    services: [
      {
        id: "rank",
        name: "Rank boost",
        summary: "A tier climb in ranked, with your legend pool written down first.",
        exampleFromAud: 22,
        unit: "per division",
        featured: true,
      },
      {
        id: "placements",
        name: "Placement matches",
        summary: "Provisional games at the start of a split.",
        exampleFromAud: 16,
        unit: "per match",
      },
      {
        id: "wins",
        name: "Win boost",
        summary: "Ranked or pubs wins towards a badge or a short streak.",
        exampleFromAud: 14,
        unit: "per win",
      },
      {
        id: "badges",
        name: "Badge hunt",
        summary: "A named badge or damage tracker. If it is unrealistic, we say so.",
        exampleFromAud: 25,
        unit: "per badge",
      },
      {
        id: "coaching",
        name: "Coaching",
        summary: "Rotate timing, legend kits, and why a fight was already lost.",
        exampleFromAud: 32,
        unit: "per hour",
      },
    ],
  },
  {
    slug: "call-of-duty",
    name: "Call of Duty",
    genre: "Shooter",
    blurb: "Ranked Play, camo grinds, and weapon unlocks on the live title.",
    ladder:
      "Ranked divisions and camo challenges. The current game and mode are named on the quote.",
    accent: "#8ea35b",
    services: [
      {
        id: "rank",
        name: "Ranked Play",
        summary: "A division climb in Ranked Play on the current Call of Duty.",
        exampleFromAud: 24,
        unit: "per division",
        featured: true,
      },
      {
        id: "wins",
        name: "Win boost",
        summary: "A set of ranked wins, SR target optional.",
        exampleFromAud: 15,
        unit: "per win",
      },
      {
        id: "camo",
        name: "Camo challenges",
        summary: "Camo progress on weapons you list. Grind length is quoted per weapon.",
        exampleFromAud: 40,
        unit: "per weapon",
      },
      {
        id: "unlocks",
        name: "Weapon unlocks",
        summary: "Level a weapon or finish a named unlock you are stuck on.",
        exampleFromAud: 18,
        unit: "per weapon",
      },
      {
        id: "coaching",
        name: "Coaching",
        summary: "Spawns, hill timing, and how your VODs actually look.",
        exampleFromAud: 30,
        unit: "per hour",
      },
    ],
  },
  {
    slug: "world-of-warcraft",
    name: "World of Warcraft",
    genre: "MMORPG",
    blurb: "Mythic+ keys, raid clears, rated PvP, and achievements for the live season.",
    ladder: "Current-season dungeons, raids, and rated PvP. The patch is confirmed before play.",
    accent: "#4aa3ff",
    services: [
      {
        id: "mythic",
        name: "Mythic+ keys",
        summary: "Keys at a level you name, on a dungeon pool from the live season.",
        exampleFromAud: 25,
        unit: "per run",
        featured: true,
      },
      {
        id: "raid",
        name: "Raid clear",
        summary: "Bosses or a full clear on a difficulty you choose.",
        exampleFromAud: 45,
        unit: "per raid",
      },
      {
        id: "pvp",
        name: "PvP rating",
        summary: "Arena or battleground rating towards a goal you set.",
        exampleFromAud: 30,
        unit: "per bracket step",
      },
      {
        id: "achievements",
        name: "Achievements",
        summary: "A named achievement, mount step, or meta. We decline ones we cannot finish cleanly.",
        exampleFromAud: 20,
        unit: "per achievement",
      },
      {
        id: "leveling",
        name: "Levelling",
        summary: "Level a character through a range you specify.",
        exampleFromAud: 15,
        unit: "per 10 levels",
      },
      {
        id: "coaching",
        name: "Coaching",
        summary: "Routes, defensives, and UI setup for the content you actually run.",
        exampleFromAud: 35,
        unit: "per hour",
      },
    ],
  },
  {
    slug: "destiny-2",
    name: "Destiny 2",
    genre: "Loot shooter",
    blurb: "Raid carries, Trials, power level, and exotic or seal unlocks.",
    ladder: "The live raid, dungeon, and Trials pool. Named on the quote, not guessed here.",
    accent: "#c7b07a",
    services: [
      {
        id: "raid",
        name: "Raid carry",
        summary: "A current raid clear or a single encounter you are missing.",
        exampleFromAud: 35,
        unit: "per encounter",
        featured: true,
      },
      {
        id: "trials",
        name: "Trials",
        summary: "Trials wins or a passage goal. Flawless is only quoted when it is realistic.",
        exampleFromAud: 30,
        unit: "per card",
      },
      {
        id: "power",
        name: "Power level",
        summary: "Seasonal power and a short list of powerful or pinnacle sources.",
        exampleFromAud: 25,
        unit: "per band",
      },
      {
        id: "unlocks",
        name: "Exotics and seals",
        summary: "A named exotic, catalyst step, or seal requirement.",
        exampleFromAud: 20,
        unit: "per unlock",
      },
      {
        id: "coaching",
        name: "Coaching",
        summary: "Encounter roles, build craft, and how to stop dying to the same mechanic.",
        exampleFromAud: 35,
        unit: "per hour",
      },
    ],
  },
  {
    slug: "overwatch-2",
    name: "Overwatch 2",
    genre: "Hero shooter",
    blurb: "Role-queue ranks, placements, and win boosts towards Top 500.",
    ladder: "Bronze through Champion and Top 500, per role queue.",
    accent: "#f59b3a",
    services: [
      {
        id: "rank",
        name: "Rank boost",
        summary: "A division climb on tank, damage, or support. One role per order.",
        exampleFromAud: 20,
        unit: "per division",
        featured: true,
      },
      {
        id: "placements",
        name: "Placement matches",
        summary: "Placement games for a role, aimed at a band you choose.",
        exampleFromAud: 14,
        unit: "per match",
      },
      {
        id: "wins",
        name: "Win boost",
        summary: "A set number of competitive wins on the role you name.",
        exampleFromAud: 12,
        unit: "per win",
      },
      {
        id: "coaching",
        name: "Coaching",
        summary: "Cooldown tracking, positioning, and a VOD of your own games.",
        exampleFromAud: 30,
        unit: "per hour",
      },
    ],
  },
];

export function getGame(slug: string) {
  return games.find((game) => game.slug === slug);
}

export function featuredService(game: Game) {
  return game.services.find((service) => service.featured) ?? game.services[0];
}
