import assert from "node:assert/strict";
import test from "node:test";

import {
  buyerDeliveryLabel,
  customDurationError,
  formatCustomDeliveryTime,
  normalizeDeliveryTime,
  parseDeliveryTime,
} from "./delivery-time.ts";

test("custom 45 minutes formats like the preset labels", () => {
  assert.equal(formatCustomDeliveryTime(45, "minutes"), "Within 45 min");
  assert.equal(formatCustomDeliveryTime(1, "hours"), "Within 1 hour");
  assert.equal(formatCustomDeliveryTime(6, "hours"), "Within 6 hours");
  assert.equal(formatCustomDeliveryTime(1, "days"), "Within 1 day");
  assert.equal(formatCustomDeliveryTime(2, "days"), "Within 2 days");
});

test("saved custom durations parse back to amount and unit", () => {
  assert.deepEqual(parseDeliveryTime("Within 45 min"), { kind: "custom", amount: 45, unit: "minutes", value: "Within 45 min" });
  assert.deepEqual(parseDeliveryTime("Within 6 hours"), { kind: "custom", amount: 6, unit: "hours", value: "Within 6 hours" });
  assert.deepEqual(parseDeliveryTime("15 min"), { kind: "preset", value: "Within 15 min" });
  assert.equal(parseDeliveryTime("Within 1 hour")?.kind, "preset");
  assert.equal(parseDeliveryTime("1–3 days")?.kind, "preset");
});

test("normalize keeps presets and formats loose custom text", () => {
  assert.equal(normalizeDeliveryTime("Within 24 hours"), "Within 24 hours");
  assert.equal(normalizeDeliveryTime("45 minutes"), "Within 45 min");
  assert.equal(normalizeDeliveryTime("6 hrs"), "Within 6 hours");
  assert.equal(buyerDeliveryLabel("Within 45 min"), "Within 45 min");
});

test("custom duration rejects empty, zero, and oversized values", () => {
  assert.equal(customDurationError("", "minutes"), "Enter a whole number of at least 1.");
  assert.equal(customDurationError("0", "hours"), "Enter a whole number of at least 1.");
  assert.equal(customDurationError("45.5", "minutes"), "Enter a whole number of at least 1.");
  assert.equal(customDurationError("2000", "minutes"), "Enter 1,440 minutes or fewer.");
  assert.equal(customDurationError("45", "minutes"), "");
});
