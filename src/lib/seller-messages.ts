import { randomUUID } from "node:crypto";

import { sellerPublicId } from "@/lib/buyer-market";
import { mutateStore, type Store } from "@/lib/marketplace-db";
import type { SellerThread } from "@/lib/marketplace-store";

const kinds = ["boosting", "accounts", "currency", "coaching"] as const;
type ListingKind = (typeof kinds)[number];

export type ThreadSummary = {
  id: string;
  counterpart: string;
  listingTitle: string | null;
  listingHref: string | null;
  preview: string;
  updatedAt: string;
};

export type ThreadDetail = {
  id: string;
  counterpart: string;
  listingTitle: string | null;
  listingHref: string | null;
  updatedAt: string;
  messages: { id: string; mine: boolean; body: string; createdAt: string }[];
};

function sellerEmails(store: Store) {
  const emails = new Set<string>();
  for (const application of store.applications) emails.add(application.email);
  for (const listing of store.listings) emails.add(listing.sellerEmail);
  for (const listing of store.accountListings ?? []) emails.add(listing.sellerEmail);
  for (const listing of store.coachingListings ?? []) emails.add(listing.sellerEmail);
  for (const listing of store.boostListings ?? []) emails.add(listing.sellerEmail);
  return emails;
}

function sellerName(store: Store, email: string) {
  const names = [
    ...store.applications.filter((item) => item.email === email).map((item) => item.name),
    ...store.listings.filter((item) => item.sellerEmail === email).map((item) => item.sellerName),
    ...(store.accountListings ?? []).filter((item) => item.sellerEmail === email).map((item) => item.sellerName),
    ...(store.coachingListings ?? []).filter((item) => item.sellerEmail === email).map((item) => item.sellerName),
    ...(store.boostListings ?? []).filter((item) => item.sellerEmail === email).map((item) => item.sellerName),
  ].filter((name) => name && !name.includes("@"));
  return names[0] || "Seller";
}

function listingOf(store: Store, email: string, kind: ListingKind, id: string) {
  if (kind === "currency") {
    const row = store.listings.find((item) => item.id === id && item.sellerEmail === email);
    return row ? { title: row.server ? `${row.server} currency` : "Currency listing", href: `/offers/currency/${row.id}` } : null;
  }
  if (kind === "accounts") {
    const row = (store.accountListings ?? []).find((item) => item.id === id && item.sellerEmail === email);
    return row ? { title: row.title, href: `/offers/accounts/${row.id}` } : null;
  }
  if (kind === "coaching") {
    const row = (store.coachingListings ?? []).find((item) => item.id === id && item.sellerEmail === email);
    return row ? { title: row.title, href: `/offers/coaching/${row.id}` } : null;
  }
  const row = (store.boostListings ?? []).find((item) => item.id === id && item.sellerEmail === email);
  return row ? { title: row.title, href: `/offers/boosting/${row.id}` } : null;
}

function threadsOf(store: Store) {
  store.threads ??= [];
  return store.threads;
}

function summary(thread: SellerThread, viewer: string): ThreadSummary {
  const last = thread.messages[thread.messages.length - 1];
  return {
    id: thread.id,
    counterpart: viewer === thread.buyerEmail ? thread.sellerName : thread.buyerName,
    listingTitle: thread.listingTitle,
    listingHref: thread.listingHref,
    preview: last?.body ?? "No messages yet",
    updatedAt: thread.updatedAt,
  };
}

function detail(thread: SellerThread, viewer: string): ThreadDetail {
  const mine = viewer === thread.buyerEmail ? "buyer" : "seller";
  return {
    id: thread.id,
    counterpart: viewer === thread.buyerEmail ? thread.sellerName : thread.buyerName,
    listingTitle: thread.listingTitle,
    listingHref: thread.listingHref,
    updatedAt: thread.updatedAt,
    messages: thread.messages.map((message) => ({
      id: message.id,
      mine: message.author === mine,
      body: message.body,
      createdAt: message.createdAt,
    })),
  };
}

function visible(thread: SellerThread, email: string) {
  return thread.buyerEmail === email || thread.sellerEmail === email;
}

function inBox(thread: SellerThread, viewer: string, box: "buyer" | "seller") {
  return box === "buyer" ? thread.buyerEmail === viewer : thread.sellerEmail === viewer;
}

export async function listThreads(email: string, box: "buyer" | "seller") {
  const viewer = email.trim().toLowerCase();
  return mutateStore((store) =>
    threadsOf(store)
      .filter((thread) => inBox(thread, viewer, box))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((thread) => summary(thread, viewer)),
  );
}

export async function readThread(email: string, id: string, box: "buyer" | "seller") {
  const viewer = email.trim().toLowerCase();
  return mutateStore((store) => {
    const thread = threadsOf(store).find((item) => item.id === id && inBox(item, viewer, box));
    return thread ? detail(thread, viewer) : null;
  });
}

export async function openThread(buyer: { email: string; name: string }, input: { sellerId: string; listingKind?: string; listingId?: string }) {
  const buyerEmail = buyer.email.trim().toLowerCase();
  const sellerId = input.sellerId.trim().toLowerCase();
  if (!/^[a-f0-9]{12}$/.test(sellerId)) return { ok: false as const, error: "That seller is not available." };
  const kind = input.listingKind && kinds.includes(input.listingKind as ListingKind) ? (input.listingKind as ListingKind) : null;
  const listingId = input.listingId?.trim() || "";
  if ((kind && !listingId) || (!kind && listingId)) return { ok: false as const, error: "That listing is not available." };
  if (listingId && !/^[A-Za-z0-9_-]{6,80}$/.test(listingId)) return { ok: false as const, error: "That listing is not available." };

  return mutateStore((store) => {
    const sellerEmail = [...sellerEmails(store)].find((item) => sellerPublicId(item) === sellerId);
    if (!sellerEmail) return { ok: false as const, error: "That seller is not available." };
    if (sellerEmail === buyerEmail) return { ok: false as const, error: "You can't message your own listing." };
    const listing = kind && listingId ? listingOf(store, sellerEmail, kind, listingId) : null;
    if (kind && listingId && !listing) return { ok: false as const, error: "That listing is not available." };
    const threads = threadsOf(store);
    const existing = threads.find(
      (thread) =>
        thread.buyerEmail === buyerEmail &&
        thread.sellerEmail === sellerEmail &&
        thread.listingKind === kind &&
        thread.listingId === (listingId || null),
    );
    if (existing) return { ok: true as const, thread: detail(existing, buyerEmail) };
    const now = new Date().toISOString();
    const thread: SellerThread = {
      id: randomUUID(),
      buyerEmail,
      buyerName: buyer.name.trim() || "Buyer",
      sellerEmail,
      sellerName: sellerName(store, sellerEmail),
      listingKind: kind,
      listingId: listingId || null,
      listingTitle: listing?.title ?? null,
      listingHref: listing?.href ?? null,
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    threads.push(thread);
    return { ok: true as const, thread: detail(thread, buyerEmail) };
  });
}

export async function sendThreadMessage(email: string, threadId: string, body: string) {
  const viewer = email.trim().toLowerCase();
  const text = body.replace(/\s+/g, " ").trim();
  if (!text || text.length > 2000) return { ok: false as const, error: "Write a message up to 2,000 characters." };
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(threadId)) return { ok: false as const, error: "That conversation is not available." };
  return mutateStore((store) => {
    const thread = threadsOf(store).find((item) => item.id === threadId && visible(item, viewer));
    if (!thread) return { ok: false as const, error: "That conversation is not available." };
    if (thread.messages.length >= 500) return { ok: false as const, error: "This conversation is full." };
    const now = new Date().toISOString();
    thread.messages.push({
      id: randomUUID(),
      author: viewer === thread.buyerEmail ? "buyer" : "seller",
      body: text,
      createdAt: now,
    });
    thread.updatedAt = now;
    return { ok: true as const, thread: detail(thread, viewer) };
  });
}
