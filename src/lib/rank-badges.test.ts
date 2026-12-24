import assert from "node:assert/strict";
import test from "node:test";

import { rankBadgeSrc } from "./rank-badges.ts";

test("apex divisions share the tier badge", () => {
  assert.equal(rankBadgeSrc("apex-legends", "Rookie IV"), "/ranks/apex/apex-rookie.png");
  assert.equal(rankBadgeSrc("apex-legends", "Rookie I"), "/ranks/apex/apex-rookie.png");
  assert.equal(rankBadgeSrc("apex-legends", "Bronze II"), "/ranks/apex/apex-bronze.png");
  assert.equal(rankBadgeSrc("apex-legends", "Gold III"), "/ranks/apex/apex-gold.png");
  assert.equal(rankBadgeSrc("apex-legends", "Diamond IV"), "/ranks/apex/apex-diamond.png");
  assert.equal(rankBadgeSrc("apex-legends", "Master"), "/ranks/apex/apex-master.png");
  assert.equal(rankBadgeSrc("apex-legends", "Apex Predator"), "/ranks/apex/apex-predator.png");
});

test("other games do not receive rank pictures", () => {
  assert.equal(rankBadgeSrc("valorant", "Gold 1"), null);
  assert.equal(rankBadgeSrc("league-of-legends", "Gold IV"), null);
  assert.equal(rankBadgeSrc(undefined, "Master"), null);
});
