import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  coachingView,
  findCoachingOption,
  fromPriceUsd,
  optionSubtotal,
  plainTextFromHtml,
  sanitizeCoachingHtml,
  validateBookingAnswers,
} from "./coaching-listing.ts";

describe("sanitizeCoachingHtml", () => {
  it("keeps bold, lists, and safe links", () => {
    const html = sanitizeCoachingHtml('<p>Hello <strong>coach</strong></p><ul><li>One</li></ul><a href="https://example.com">clip</a><script>alert(1)</script>');
    assert.match(html, /<strong>coach<\/strong>/);
    assert.match(html, /<ul><li>One<\/li><\/ul>/);
    assert.match(html, /href="https:\/\/example.com"/);
    assert.doesNotMatch(html, /script/);
  });

  it("drops javascript links", () => {
    const html = sanitizeCoachingHtml('<a href="javascript:alert(1)">bad</a>');
    assert.doesNotMatch(html, /javascript/);
  });
});

describe("legacy coaching listings", () => {
  const legacy = {
    id: "old-1",
    title: "Arena coaching",
    description: "Live sessions for arena.",
    priceUsd: 25,
    region: "EU",
    language: "English",
    rank: "Gladiator",
    availability: "Within 24 hours",
    screenshots: ["/api/listing-photos/abc123"],
    spec: { coachingFormat: "Live session" },
  };

  it("still displays and stays purchasable", () => {
    const view = coachingView(legacy);
    assert.equal(view.custom, false);
    assert.equal(view.fromPriceUsd, 25);
    assert.equal(view.languages[0], "English");
    assert.equal(view.media[0]?.url, "/api/listing-photos/abc123");
    assert.equal(view.options[0]?.priceUsd, 25);
    assert.equal(findCoachingOption(legacy)?.id, "legacy");
    assert.equal(optionSubtotal(view.options[0], 2), 50);
  });
});

describe("custom coaching listings", () => {
  it("uses the lowest bookable option as the from price", () => {
    const view = coachingView({
      id: "new-1",
      title: "Custom coaching",
      priceUsd: 30,
      options: [
        { id: "a", name: "Live session", description: "", priceType: "per_session", priceUsd: 30, included: [] },
        { id: "b", name: "VOD review", description: "", priceType: "per_review", priceUsd: 18, included: [] },
        { id: "c", name: "Custom", description: "", priceType: "custom_quote", priceUsd: 0, included: [] },
      ],
    });
    assert.equal(view.custom, true);
    assert.equal(view.fromPriceUsd, 18);
    assert.equal(view.priceFrom, true);
    assert.equal(fromPriceUsd(view.options, 30), 18);
    assert.equal(findCoachingOption({ id: "new-1", title: "Custom coaching", priceUsd: 30, options: view.options }, "b")?.name, "VOD review");
  });

  it("requires answers for required booking questions", () => {
    const missing = validateBookingAnswers([{ id: "q1", text: "Which spec?", required: true }], {});
    assert.equal(missing.ok, false);
    const ok = validateBookingAnswers([{ id: "q1", text: "Which spec?", required: true }], { q1: "Frost mage" });
    assert.equal(ok.ok, true);
  });

  it("counts description text without tags", () => {
    assert.equal(plainTextFromHtml("<p>Hello <strong>coach</strong></p>"), "Hello coach");
  });
});
