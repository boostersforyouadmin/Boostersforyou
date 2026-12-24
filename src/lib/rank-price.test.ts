import assert from "node:assert/strict";
import test from "node:test";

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

test("apex predator uses RP blocks of 100", () => {
  const current = 10000;
  const desired = 10300;
  const blocks = Math.ceil((desired - current) / 100);
  assert.equal(blocks * 2, 6);
});
