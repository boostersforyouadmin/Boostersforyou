export type CartPriceRef =
  | { type: "example-account"; gameSlug: string; listingId: string }
  | { type: "configurator"; gameSlug: string; serviceSlug: string; current?: string; desired?: string; amount?: number; addons: string[] }
  | { type: "catalogue"; gameSlug: string; serviceSlug: string; choiceIds: string[] }
  | { type: "offer"; kind: "boosting" | "accounts" | "currency" | "coaching"; listingId: string; amount?: number; raidRunId?: string; currentRank?: string; desiredRank?: string; currentRp?: number; desiredRp?: number; rankMode?: "rank" | "rp" };

export function isCartPriceRef(value: unknown): value is CartPriceRef {
  if (!value || typeof value !== "object") return false;
  const item = value as { type?: string; gameSlug?: string; listingId?: string; serviceSlug?: string; kind?: string };
  if (item.type === "example-account") return Boolean(item.gameSlug && item.listingId);
  if (item.type === "configurator" || item.type === "catalogue") return Boolean(item.gameSlug && item.serviceSlug);
  if (item.type === "offer") return item.kind === "boosting" || item.kind === "accounts" || item.kind === "currency" || item.kind === "coaching" ? Boolean(item.listingId) : false;
  return false;
}
