import assert from "node:assert/strict";
import test from "node:test";

import { closestMatchingGame, gameMatchScore, gameMatchesQuery } from "./game-aliases.ts";

const worldGames = [
  { slug: "world-of-warcraft", name: "World of Warcraft" },
  { slug: "new-world", name: "New World" },
  { slug: "world-of-tanks", name: "World of Tanks" },
];

test("world matches the three world titles", () => {
  for (const game of worldGames) assert.equal(gameMatchesQuery(game, "world"), true);
});

test("world is closest to World of Warcraft", () => {
  assert.equal(closestMatchingGame(worldGames, "world")?.slug, "world-of-warcraft");
  assert.ok(gameMatchScore(worldGames[0], "world") > gameMatchScore(worldGames[1], "world"));
});

test("wow is closest to World of Warcraft", () => {
  const wowGames = [
    { slug: "world-of-warcraft", name: "World of Warcraft" },
    { slug: "wow-mists-of-pandaria", name: "WoW Mists of Pandaria" },
    { slug: "wow-tbc-anniversary", name: "WoW TBC Anniversary" },
  ];
  assert.equal(closestMatchingGame(wowGames, "wow")?.slug, "world-of-warcraft");
});
