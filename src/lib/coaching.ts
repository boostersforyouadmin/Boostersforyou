import { realArt } from "@/lib/real-art";

export type CoachingGame = {
  slug: string;
  name: string;
  art: string | null;
};

/** Games with official key art already in the repo. Teamfight Tactics has no separate cover here. */
export const coachingGames: CoachingGame[] = [
  ["league-of-legends", "League of Legends"],
  ["valorant", "Valorant"],
  ["world-of-warcraft", "World of Warcraft"],
  ["counter-strike-2", "Counter-Strike 2"],
  ["path-of-exile-2", "Path of Exile 2"],
  ["overwatch-2", "Overwatch"],
  ["dota-2", "Dota 2"],
  ["apex-legends", "Apex Legends"],
  ["fortnite", "Fortnite"],
  ["rocket-league", "Rocket League"],
  ["marvel-rivals", "Marvel Rivals"],
  ["call-of-duty", "Call of Duty"],
  ["rainbow-six-siege", "Rainbow Six Siege"],
  ["deadlock", "Deadlock"],
].map(([slug, name]) => ({
  slug,
  name,
  art: realArt(slug).hero?.path ?? null,
}));

export function getCoachingGame(slug: string) {
  return coachingGames.find((game) => game.slug === slug) ?? null;
}
