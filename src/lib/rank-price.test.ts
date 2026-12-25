import assert from "node:assert/strict";
import test from "node:test";

import { APEX_RP_BLOCK, APEX_RP_MIN } from "./rank-ladders.ts";
import { listingRankPrices, listingRpPrice, priceRankSelection } from "./rank-price.ts";

function stepKey(from: string, to: string) {
  return `${from} → ${to}`;
}

function priceRank(ranks: string[], prices: Record<string, number>, current: string, desired: string) {
  const from = ranks.indexOf(current);
  const to = ranks.indexOf(desired);
  if (from < 0 || to < 0 || to <= from) return null;
  let total = 0;
  for (let index = from; index < to; index += 1) {
    const amount = prices[stepKey(ranks[index], ranks[index + 1])];
    if (!(amount > 0)) return null;
    total += amount;
  }
  return Math.round(total * 100) / 100;
}

test("rank boost price is the sum of seller steps between the handles", () => {
  const ranks = ["Iron 1", "Iron 2", "Iron 3", "Bronze 1"];
  const prices = {
    "Iron 1 → Iron 2": 5,
    "Iron 2 → Iron 3": 5,
    "Iron 3 → Bronze 1": 8,
  };
  assert.equal(priceRank(ranks, prices, "Iron 1", "Iron 3"), 10);
});

test("desired rank cannot sit on or below current rank", () => {
  assert.equal(priceRank(["Iron 1", "Iron 2"], { "Iron 1 → Iron 2": 5 }, "Iron 2", "Iron 2"), null);
});

test("apex predator uses RP blocks of 100 from the Master floor", () => {
  assert.equal(APEX_RP_MIN, 16000);
  const priced = priceRankSelection({
    gameSlug: "apex-legends",
    serviceType: "Rank Boost",
    rpPricePerBlock: 2,
    currentRp: APEX_RP_MIN,
    desiredRp: APEX_RP_MIN + 3 * APEX_RP_BLOCK,
    mode: "rp",
  });
  assert.equal(priced.ok && priced.usd, 6);
});

test("apex Master to Predator rejects RP below 16000", () => {
  const belowFloor = priceRankSelection({
    gameSlug: "apex-legends",
    serviceType: "Rank Boost",
    rpPricePerBlock: 32,
    currentRp: 10000,
    desiredRp: 10100,
    mode: "rp",
  });
  assert.equal(belowFloor.ok, false);
  const justBelow = priceRankSelection({
    gameSlug: "apex-legends",
    serviceType: "Rank Boost",
    rpPricePerBlock: 32,
    currentRp: 15900,
    desiredRp: 16000,
    mode: "rp",
  });
  assert.equal(justBelow.ok, false);
});

test("default Master to Predator selection still charges one RP block", () => {
  const perBlock = listingRpPrice({ rpPricePerBlock: 32, priceUsd: 32 });
  const priced = priceRankSelection({
    gameSlug: "apex-legends",
    serviceType: "Rank Boost",
    rpPricePerBlock: perBlock,
    currentRp: APEX_RP_MIN,
    desiredRp: APEX_RP_MIN + APEX_RP_BLOCK,
    mode: "rp",
  });
  assert.equal(priced.ok && priced.usd, 32);
  const fallback = listingRpPrice({ priceUsd: 32 });
  const fallbackPrice = priceRankSelection({
    gameSlug: "apex-legends",
    serviceType: "Rank Boost",
    rpPricePerBlock: fallback,
    currentRp: APEX_RP_MIN,
    desiredRp: APEX_RP_MIN + APEX_RP_BLOCK,
    mode: "rp",
  });
  assert.equal(fallbackPrice.ok && fallbackPrice.usd, 32);
});

test("listings without saved step prices charge the listed price for the advertised range", () => {
  const valorant = listingRankPrices({
    gameSlug: "valorant",
    service: "Rank Boost",
    priceUsd: 30,
    currentRank: "Gold 1",
    targetRank: "Platinum 1",
  });
  const overwatch = listingRankPrices({
    gameSlug: "overwatch-2",
    service: "Rank Boost",
    priceUsd: 28,
    currentRank: "Gold 3",
    targetRank: "Platinum 3",
  });
  assert.ok(valorant);
  assert.ok(overwatch);
  const valorantPrice = priceRankSelection({
    gameSlug: "valorant",
    serviceType: "Rank Boost",
    rankStepPrices: valorant,
    currentRank: "Gold 1",
    desiredRank: "Platinum 1",
  });
  assert.equal(valorantPrice.ok && valorantPrice.usd, 30);
  const overwatchPrice = priceRankSelection({
    gameSlug: "overwatch-2",
    serviceType: "Rank Boost",
    rankStepPrices: overwatch,
    currentRank: "Gold 3",
    desiredRank: "Platinum 3",
  });
  assert.equal(overwatchPrice.ok && overwatchPrice.usd, 28);
  assert.equal(valorant["Gold 1 → Gold 2"], valorant["Iron 1 → Iron 2"]);
  assert.equal(overwatch["Gold 3 → Gold 2"], overwatch["Bronze 5 → Bronze 4"]);
});

test("saved step prices stay unchanged", () => {
  const saved = { "Gold 1 → Gold 2": 12, "Gold 2 → Gold 3": 14, "Gold 3 → Platinum 1": 16 };
  assert.equal(
    listingRankPrices({
      gameSlug: "valorant",
      service: "Rank Boost",
      priceUsd: 30,
      currentRank: "Gold 1",
      targetRank: "Platinum 1",
      rankStepPrices: saved,
    }),
    saved,
  );
});

test("missing ranks still keep a usable fallback and never undercharge a matched advertised range", () => {
  const unmatched = listingRankPrices({
    gameSlug: "valorant",
    service: "Rank Boost",
    priceUsd: 30,
    currentRank: "Gold",
    targetRank: "Platinum",
  });
  assert.ok(unmatched);
  const advertised = priceRankSelection({
    gameSlug: "valorant",
    serviceType: "Rank Boost",
    rankStepPrices: unmatched,
    currentRank: "Gold 1",
    desiredRank: "Platinum 1",
  });
  assert.equal(advertised.ok && advertised.usd, 30);

  const missing = listingRankPrices({
    gameSlug: "valorant",
    service: "Rank Boost",
    priceUsd: 30,
  });
  assert.ok(missing);
  assert.ok(Object.values(missing).every((value) => value > 0));
});
