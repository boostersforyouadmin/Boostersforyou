import assert from "node:assert/strict";
import test from "node:test";

import {
  checkoutQuote,
  commissionRate,
  handlingFeeUsd,
  paymentFeeUsd,
  quoteLineItems,
  sellerTransferUsd,
  usdToCents,
} from "./marketplace-config.ts";

test("$20 card order matches the published fee rules", () => {
  const quote = checkoutQuote(20, "card");
  assert.equal(handlingFeeUsd(20), 0.5);
  assert.equal(paymentFeeUsd("card", 20), 0.8);
  assert.equal(quote.handlingFeeUsd, 0.5);
  assert.equal(quote.paymentFeeUsd, 0.8);
  assert.equal(quote.totalUsd, 21.3);
});

test("handling fee is 2% once that exceeds the $0.50 minimum", () => {
  assert.equal(handlingFeeUsd(100), 2);
  assert.equal(checkoutQuote(100, "card").totalUsd, 105.99);
});

test("Amex, Apple Pay, and Google Pay use their own surcharges", () => {
  assert.equal(paymentFeeUsd("amex", 20), 1);
  assert.equal(checkoutQuote(20, "amex").totalUsd, 21.5);
  assert.equal(paymentFeeUsd("apple_pay", 20), 1);
  assert.equal(paymentFeeUsd("google_pay", 20), 1);
  assert.equal(checkoutQuote(20, "apple_pay").totalUsd, 21.5);
});

test("a tip is added after fees and is not included in the fee base", () => {
  const quote = checkoutQuote(20, "card", 5);
  assert.equal(quote.handlingFeeUsd, 0.5);
  assert.equal(quote.paymentFeeUsd, 0.8);
  assert.equal(quote.tipUsd, 5);
  assert.equal(quote.totalUsd, 26.3);
});

test("seller fee is 8%, or 4% after 100 sales and a 90% rating, and tips are not cut", () => {
  assert.equal(commissionRate(0, 1), 0.08);
  assert.equal(commissionRate(100, 0.9), 0.04);
  assert.equal(commissionRate(100, 0.89), 0.08);
  assert.equal(sellerTransferUsd(20, 0, 10, 1), 18.4);
  assert.equal(sellerTransferUsd(20, 5, 10, 1), 23.4);
  assert.equal(sellerTransferUsd(20, 5, 100, 0.9), 24.2);
});

test("Stripe line items add up to the checkout total", () => {
  for (const method of ["card", "amex", "apple_pay", "google_pay"] as const) {
    for (const tip of [0, 5]) {
      const quote = checkoutQuote(20, method, tip);
      const lines = quoteLineItems(quote);
      const sum = lines.reduce((total, line) => total + line.amountCents, 0);
      assert.equal(sum, usdToCents(quote.totalUsd));
    }
  }
});
