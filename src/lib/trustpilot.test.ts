import assert from "node:assert/strict";
import test from "node:test";

import {
  averageStarsFromCounts,
  filledTrustpilotStars,
  formatTrustpilotReviewCount,
  formatTrustpilotStars,
  parseTrustpilotWidgetData,
} from "./trustpilot.ts";

const livePayload = {
  businessUnit: {
    stars: 3.5,
    trustScore: 3.7,
    numberOfReviews: {
      total: 1,
      oneStar: 0,
      twoStars: 0,
      threeStars: 0,
      fourStars: 0,
      fiveStars: 1,
    },
  },
};

test("reads the live review count and the actual 5-star rating", () => {
  const summary = parseTrustpilotWidgetData(livePayload);
  assert.deepEqual(summary, { reviewCount: 1, averageStars: 5 });
  assert.equal(formatTrustpilotStars(summary!.averageStars), "5 stars");
  assert.equal(formatTrustpilotReviewCount(summary!.reviewCount), "1 review");
  assert.equal(filledTrustpilotStars(summary!.averageStars), 5);
});

test("does not use TrustScore or Trustpilot's mapped star value", () => {
  const summary = parseTrustpilotWidgetData(livePayload);
  assert.notEqual(summary?.averageStars, 3.7);
  assert.notEqual(summary?.averageStars, 3.5);
});

test("follows a later review-count change from the same histogram", () => {
  const summary = parseTrustpilotWidgetData({
    businessUnit: {
      stars: 4,
      trustScore: 4.2,
      numberOfReviews: {
        total: 3,
        oneStar: 0,
        twoStars: 0,
        threeStars: 0,
        fourStars: 1,
        fiveStars: 2,
      },
    },
  });
  assert.equal(summary?.reviewCount, 3);
  assert.equal(summary?.averageStars, 14 / 3);
  assert.equal(formatTrustpilotReviewCount(3), "3 reviews");
  assert.equal(formatTrustpilotStars(14 / 3), "4.7 stars");
});

test("rejects payloads that omit review counts", () => {
  assert.equal(parseTrustpilotWidgetData({ businessUnit: { trustScore: 3.7 } }), null);
  assert.equal(averageStarsFromCounts({ total: 0, oneStar: 0, twoStars: 0, threeStars: 0, fourStars: 0, fiveStars: 0 }), 0);
});
