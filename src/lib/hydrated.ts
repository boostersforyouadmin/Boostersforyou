"use client";

import { useSyncExternalStore } from "react";

function subscribe() {
  return () => undefined;
}

/** False during SSR and hydration; true after the client has hydrated. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
