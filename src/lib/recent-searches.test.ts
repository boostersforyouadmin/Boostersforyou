import assert from "node:assert/strict";
import test from "node:test";

import { clearRecentSearches, readRecentSearches, rememberRecentSearch, removeRecentSearch } from "./recent-searches.ts";

const store = new Map<string, string>();

Object.defineProperty(globalThis, "window", {
  value: {
    localStorage: {
      getItem(key: string) {
        return store.get(key) ?? null;
      },
      setItem(key: string, value: string) {
        store.set(key, value);
      },
    },
  },
  configurable: true,
});

test("recent searches persist, dedupe, and can be cleared", () => {
  store.clear();
  assert.deepEqual(readRecentSearches(), []);

  rememberRecentSearch(" gold ");
  rememberRecentSearch("path of exile 2");
  rememberRecentSearch("wow forever");
  rememberRecentSearch("Gold");
  assert.deepEqual(readRecentSearches(), ["Gold", "wow forever", "path of exile 2"]);

  removeRecentSearch("path of exile 2");
  assert.deepEqual(readRecentSearches(), ["Gold", "wow forever"]);

  clearRecentSearches();
  assert.deepEqual(readRecentSearches(), []);
});
