import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import { RANK_BADGE_FILES } from "./rank-badge-map.ts";
import { rankBadgeSrc } from "./rank-badges.ts";
import { ranksForListing } from "./rank-ladders.ts";

test("apex divisions share the tier badge", () => {
  assert.equal(rankBadgeSrc("apex-legends", "Rookie IV"), "/ranks/apex/apex-rookie.png");
  assert.equal(rankBadgeSrc("apex-legends", "Rookie I"), "/ranks/apex/apex-rookie.png");
  assert.equal(rankBadgeSrc("apex-legends", "Bronze II"), "/ranks/apex/apex-bronze.png");
  assert.equal(rankBadgeSrc("apex-legends", "Gold III"), "/ranks/apex/apex-gold.png");
  assert.equal(rankBadgeSrc("apex-legends", "Diamond IV"), "/ranks/apex/apex-diamond.png");
  assert.equal(rankBadgeSrc("apex-legends", "Master"), "/ranks/apex/apex-master.png");
  assert.equal(rankBadgeSrc("apex-legends", "Apex Predator"), "/ranks/apex/apex-predator.png");
});

test("approved games map each slider rank to a badge file", () => {
  const samples: Array<[string, string, string]> = [
    ["valorant", "Iron 1", "/ranks/valorant/01-Iron_1.png"],
    ["valorant", "Radiant", "/ranks/valorant/25-Radiant.png"],
    ["league-of-legends", "Gold IV", "/ranks/league-of-legends/13-Gold_IV.png"],
    ["counter-strike-2", "0–4,999", "/ranks/counter-strike-2/01-0-4999.png"],
    ["counter-strike-2", "30,000+", "/ranks/counter-strike-2/07-30000plus.png"],
    ["dota-2", "Herald 1", "/ranks/dota-2/01-Herald_1.png"],
    ["dota-2", "Immortal", "/ranks/dota-2/36-Immortal.png"],
    ["call-of-duty", "Gold I", "/ranks/call-of-duty/07-Gold_I.png"],
    ["overwatch-2", "Bronze 5", "/ranks/overwatch-2/01-Bronze_5.png"],
    ["overwatch-2", "Top 500", "/ranks/overwatch-2/41-Top_500.png"],
    ["marvel-rivals", "One Above All", "/ranks/marvel-rivals/23-One_Above_All.png"],
    ["rainbow-six-siege", "Copper V", "/ranks/rainbow-six-siege/01-Copper_V.png"],
    ["the-finals", "Ruby", "/ranks/the-finals/21-Ruby.png"],
    ["fragpunk", "Champion", "/ranks/fragpunk/08-Champion.png"],
    ["deadlock", "Initiate I", "/ranks/deadlock/01-Initiate_I.png"],
    ["deadlock", "Eternus VI", "/ranks/deadlock/66-Eternus_VI.png"],
    ["pubg", "Bronze V", "/ranks/pubg/01-Bronze_5.png"],
    ["pubg", "Survivor", "/ranks/pubg/27-Survivor.png"],
    ["pubg-mobile", "Conqueror", "/ranks/pubg-mobile/34-Conqueror.png"],
    ["wow-forever", "PvP Rank 1", "/ranks/wow-forever/01-PvP_Rank_1.png"],
    ["wow-forever", "PvP Rank 14", "/ranks/wow-forever/14-PvP_Rank_14.png"],
  ];
  for (const [game, rank, src] of samples) {
    assert.equal(rankBadgeSrc(game, rank), src);
    assert.equal(existsSync(path.join(process.cwd(), "public", src)), true, src);
  }
});

test("every mapped badge file exists and covers the site ladder", () => {
  for (const [game, ranks] of Object.entries(RANK_BADGE_FILES)) {
    const siteRanks =
      game === "counter-strike-2" ? ranksForListing(game, "Premier Rank Boost") : ranksForListing(game, "Rank Boost");
    assert.deepEqual(Object.keys(ranks), siteRanks, game);
    for (const src of Object.values(ranks)) {
      assert.equal(existsSync(path.join(process.cwd(), "public", src)), true, src);
    }
  }
});

test("games without approved pictures stay empty", () => {
  assert.equal(rankBadgeSrc("ea-sports-fc", "Division 10"), null);
  assert.equal(rankBadgeSrc("counter-strike-2", "The Global Elite"), null);
  assert.equal(rankBadgeSrc("counter-strike-2", "Silver I"), null);
  assert.equal(rankBadgeSrc(undefined, "Master"), null);
});
