import assert from "node:assert/strict";
import test from "node:test";

import {
  buyerCurrencyPriceLabel,
  buyerCurrencyTitleUnit,
  currencyTypesFor,
  defaultListingSpec,
  getGameSchema,
  hasCurrencyTypeChoice,
  listingCurrencySaveError,
  normalizeListingCurrency,
  sellerCurrencyPriceLabel,
} from "./game-schemas.ts";

test("Path of Exile 2 lists the approved currencies and not Gold", () => {
  const types = currencyTypesFor("path-of-exile-2");
  assert.equal(types.length, 27);
  assert.equal(types[0], "Divine Orb");
  assert.equal(types.includes("Exalted Orb"), true);
  assert.equal(types.includes("Gold"), false);
  assert.equal(hasCurrencyTypeChoice("world-of-warcraft"), false);
});

test("Path of Exile keeps Face-to-Face Trade and its own currency list", () => {
  const spec = defaultListingSpec("path-of-exile", "currency");
  assert.equal(spec.currencyUnit, "Divine Orb");
  assert.deepEqual(currencyTypesFor("path-of-exile").includes("Orb of Fusing"), true);
  assert.equal(currencyTypesFor("path-of-exile").includes("Artificer's Orb"), false);
  assert.deepEqual(getGameSchema("path-of-exile")?.currency?.deliveryMethods, ["Face-to-Face Trade"]);
});

test("seller price label follows the chosen currency", () => {
  assert.equal(sellerCurrencyPriceLabel("path-of-exile-2", { currencyUnit: "Divine Orb" }), "per Divine Orb");
  assert.equal(sellerCurrencyPriceLabel("path-of-exile-2", { currencyUnit: "Exalted Orb" }), "per Exalted Orb");
  assert.equal(sellerCurrencyPriceLabel("path-of-exile-2", { currencyOther: true, currencyUnit: "" }), "per currency unit");
  assert.equal(sellerCurrencyPriceLabel("path-of-exile-2", { currencyOther: true, currencyUnit: "Gemcutter's Prism" }), "per Gemcutter's Prism");
  assert.equal(sellerCurrencyPriceLabel("world-of-warcraft", {}), "per 1k Gold");
});

test("buyers keep the old unit when a listing has no chosen currency", () => {
  assert.equal(buyerCurrencyPriceLabel("path-of-exile-2", {}, "per Divine Orb"), "per Divine Orb");
  assert.equal(buyerCurrencyTitleUnit("path-of-exile-2", { currencyUnit: "Divine Orbs" }, "Divine orbs"), "Divine orbs");
  assert.equal(buyerCurrencyPriceLabel("path-of-exile-2", { currencyUnit: "Exalted Orb" }, "per Divine Orb"), "per Exalted Orb");
  assert.equal(buyerCurrencyTitleUnit("path-of-exile-2", { currencyUnit: "Exalted Orb" }, "Divine orbs"), "Exalted Orb");
});

test("Other requires a typed currency name before save", () => {
  assert.equal(listingCurrencySaveError("path-of-exile-2", { currencyOther: true, currencyUnit: "" }), "Type the currency name.");
  assert.equal(listingCurrencySaveError("path-of-exile-2", { currencyOther: true, currencyUnit: "Gemcutter's Prism" }), "");
  assert.equal(normalizeListingCurrency("path-of-exile-2", { currencyUnit: "Exalted Orb" })?.currencyUnit, "Exalted Orb");
  assert.equal(listingCurrencySaveError("world-of-warcraft", {}), "");
});
