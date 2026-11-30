import type { CartItem } from "@/lib/cart";
import { formatFromAud } from "@/lib/currency";

export type OrderStatus = "in-progress" | "completed";
export type OrderSource = "checkout" | "example";

export type AccountOrder = {
  id: string;
  orderId?: string;
  source: OrderSource;
  gameSlug: string;
  gameName: string;
  serviceSlug: string;
  serviceName: string;
  image: string;
  summary: string;
  exampleAud: number;
  tipAud?: number;
  status: OrderStatus;
  placedAt: string;
  region: string;
  queue: string;
  addons: string[];
  current?: string;
  desired?: string;
  amount?: number;
};

const storageKey = "bfy-orders";

/** Shown only when this browser has no checkout orders. Swap or delete when real orders exist. */
export const exampleOrders: AccountOrder[] = [
  {
    id: "example-valorant-rank",
    source: "example",
    gameSlug: "valorant",
    gameName: "Valorant",
    serviceSlug: "rank-boost",
    serviceName: "Rank climb",
    image: "/art/valorant/rank-boost.webp",
    summary: "Iron 1 → Bronze 1 · Competitive",
    exampleAud: 59,
    status: "in-progress",
    placedAt: "2026-11-27T16:02:00Z",
    region: "North America",
    queue: "Competitive",
    addons: [],
    current: "Iron 1",
    desired: "Bronze 1",
  },
  {
    id: "example-wow-raid",
    source: "example",
    gameSlug: "world-of-warcraft",
    gameName: "World of Warcraft",
    serviceSlug: "raids",
    serviceName: "Raid clear",
    image: "/art/world-of-warcraft/raids.webp",
    summary: "Normal raid clear",
    exampleAud: 89,
    status: "completed",
    placedAt: "2026-09-24T21:16:00Z",
    region: "Europe",
    queue: "Normal",
    addons: [],
  },
  {
    id: "example-apex-placements",
    source: "example",
    gameSlug: "apex-legends",
    gameName: "Apex Legends",
    serviceSlug: "placement-matches",
    serviceName: "Placement matches",
    image: "/art/apex-legends/placement-matches.webp",
    summary: "5 placement matches",
    exampleAud: 45,
    status: "completed",
    placedAt: "2026-10-12T11:40:00Z",
    region: "North America",
    queue: "Ranked",
    addons: [],
    amount: 5,
  },
];

export function readCheckoutOrders(): AccountOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return [];
    const parsed = JSON.parse(saved) as AccountOrder[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const orderAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function createOrderId() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let code = "";
  for (const byte of bytes) code += orderAlphabet[byte % orderAlphabet.length];
  return `BFY-${code}`;
}

export function recordCheckoutOrders(items: CartItem[], orderId = createOrderId(), tipAud = 0) {
  const placedAt = new Date().toISOString();
  const created: AccountOrder[] = items.map((item, index) => ({
    id: crypto.randomUUID(),
    orderId,
    source: "checkout",
    gameSlug: item.gameSlug,
    gameName: item.gameName,
    serviceSlug: item.serviceSlug,
    serviceName: item.serviceName,
    image: `/art/${item.gameSlug}/${item.serviceSlug}.webp`,
    summary: item.summary,
    exampleAud: item.exampleAud,
    tipAud: index === 0 ? tipAud : 0,
    status: "in-progress",
    placedAt,
    region: item.region,
    queue: item.queue,
    addons: item.addons,
    current: item.current,
    desired: item.desired,
    amount: item.amount,
  }));
  const existing = readCheckoutOrders();
  localStorage.setItem(storageKey, JSON.stringify([...created, ...existing]));
}

export function findOrder(id: string) {
  return readCheckoutOrders().find((order) => order.id === id) ?? exampleOrders.find((order) => order.id === id) ?? null;
}

export function formatOrderWhen(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export function formatOrderPrice(amount: number) {
  return formatFromAud(amount, "USD");
}
