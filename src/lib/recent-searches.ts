const storageKey = "bfy-recent-searches";
const maxRecent = 8;
const listeners = new Set<() => void>();

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function normalize(query: string) {
  return query.trim().replace(/\s+/g, " ");
}

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeRecentSearches(listener: () => void) {
  listeners.add(listener);
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) listener();
  }
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function readRecentSearches(): string[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const items: string[] = [];
    for (const value of parsed) {
      if (typeof value !== "string") continue;
      const item = normalize(value);
      const key = item.toLowerCase();
      if (!item || seen.has(key)) continue;
      seen.add(key);
      items.push(item);
      if (items.length >= maxRecent) break;
    }
    return items;
  } catch {
    return [];
  }
}

export function getRecentSearchesSnapshot() {
  return JSON.stringify(readRecentSearches());
}

export function getRecentSearchesServerSnapshot() {
  return "[]";
}

function writeRecentSearches(items: string[]) {
  if (!canUseStorage()) return items;
  window.localStorage.setItem(storageKey, JSON.stringify(items));
  emit();
  return items;
}

export function rememberRecentSearch(query: string): string[] {
  const item = normalize(query);
  if (!item) return readRecentSearches();
  const key = item.toLowerCase();
  const next = [item, ...readRecentSearches().filter((entry) => entry.toLowerCase() !== key)].slice(0, maxRecent);
  return writeRecentSearches(next);
}

export function removeRecentSearch(query: string): string[] {
  const key = normalize(query).toLowerCase();
  return writeRecentSearches(readRecentSearches().filter((entry) => entry.toLowerCase() !== key));
}

export function clearRecentSearches(): string[] {
  return writeRecentSearches([]);
}
