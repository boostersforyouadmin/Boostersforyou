import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { neon } from "@neondatabase/serverless";

import { accountByEmail, accountById } from "@/lib/account-auth";
import { sellerPublicId } from "@/lib/buyer-market";
import { combinedSellerStats, withStore } from "@/lib/marketplace-store";
import { describePresence } from "@/lib/marketplace-config";
import { databaseUrl, mutateStore, type Store } from "@/lib/marketplace-db";
import { readSellerPresence } from "@/lib/seller-presence";

const kinds = ["boosting", "accounts", "currency", "coaching"] as const;
type ListingKind = (typeof kinds)[number];
type Box = "all" | "buyer" | "seller";

type ThreadRow = {
  id: string;
  buyerId: string;
  sellerId: string;
  buyerName: string;
  sellerName: string;
  listingId: string | null;
  listingKind: ListingKind | null;
  listingTitle: string | null;
  listingHref: string | null;
  lastMessageAt: string | null;
  buyerLastReadAt: string | null;
  sellerLastReadAt: string | null;
  createdAt: string;
};

type MessageRow = {
  id: string;
  threadId: string;
  senderId: string;
  body: string;
  listingId: string | null;
  createdAt: string;
};

type FileDb = { threads: ThreadRow[]; messages: MessageRow[] };

export type ThreadSummary = {
  id: string;
  counterpart: string;
  counterpartInitials: string;
  role: "buyer" | "seller";
  listingTitle: string | null;
  listingHref: string | null;
  preview: string;
  updatedAt: string;
  unread: number;
  presence: "online" | "away" | "offline";
};

export type ThreadDetail = {
  id: string;
  counterpart: string;
  counterpartInitials: string;
  counterpartPublicId: string | null;
  role: "buyer" | "seller";
  listingId: string | null;
  listingKind: ListingKind | null;
  listingTitle: string | null;
  listingHref: string | null;
  listingPriceUsd: number | null;
  listingGame: string | null;
  counterpartCompleted: number;
  counterpartPositiveLabel: string | null;
  presence: "online" | "away" | "offline";
  updatedAt: string;
  messages: { id: string; mine: boolean; body: string; listingId: string | null; createdAt: string }[];
};

const file = path.join(process.cwd(), "data", "messages.json");
let schemaReady: Promise<void> | null = null;
let fileQueue: Promise<void> = Promise.resolve();

function sqlClient() {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set.");
  return neon(url);
}

function ensureSchema() {
  if (!databaseUrl()) return Promise.resolve();
  if (!schemaReady) {
    const sql = sqlClient();
    schemaReady = sql`
      CREATE TABLE IF NOT EXISTS message_threads (
        id text PRIMARY KEY,
        buyer_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        seller_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        listing_id text,
        listing_kind text,
        listing_title text,
        listing_href text,
        last_message_at timestamptz,
        buyer_last_read_at timestamptz,
        seller_last_read_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (buyer_id, seller_id)
      )
    `
      .then(() =>
        sql`
          CREATE TABLE IF NOT EXISTS messages (
            id text PRIMARY KEY,
            thread_id text NOT NULL REFERENCES message_threads(id) ON DELETE CASCADE,
            sender_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            body text NOT NULL,
            listing_id text,
            created_at timestamptz NOT NULL DEFAULT now()
          )
        `,
      )
      .then(() => sql`CREATE INDEX IF NOT EXISTS messages_thread_created_idx ON messages (thread_id, created_at)`)
      .then(() => sql`CREATE UNIQUE INDEX IF NOT EXISTS message_threads_pair_idx ON message_threads (LEAST(buyer_id, seller_id), GREATEST(buyer_id, seller_id))`.catch(() => undefined))
      .then(() => undefined)
      .catch((error: unknown) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}

function readFile(): FileDb {
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<FileDb>;
    return { threads: parsed.threads ?? [], messages: parsed.messages ?? [] };
  } catch {
    return { threads: [], messages: [] };
  }
}

function writeFile(db: FileDb) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(db));
}

function mutateFile<T>(fn: (db: FileDb) => T): Promise<T> {
  const run = fileQueue.then(() => {
    const db = readFile();
    const before = JSON.stringify(db);
    const result = fn(db);
    if (JSON.stringify(db) !== before) writeFile(db);
    return result;
  });
  fileQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function iso(value: string | Date | null | undefined) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function roleOf(thread: { buyerId: string; sellerId: string }, userId: string): "buyer" | "seller" | null {
  if (thread.buyerId === userId) return "buyer";
  if (thread.sellerId === userId) return "seller";
  return null;
}

function readStamp(thread: ThreadRow, role: "buyer" | "seller") {
  return role === "buyer" ? thread.buyerLastReadAt : thread.sellerLastReadAt;
}

function unreadFor(thread: ThreadRow, messages: MessageRow[], userId: string) {
  const role = roleOf(thread, userId);
  if (!role) return 0;
  const seen = readStamp(thread, role);
  return messages.filter((message) => message.threadId === thread.id && message.senderId !== userId && (!seen || message.createdAt > seen)).length;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "S";
}

function summary(thread: ThreadRow, messages: MessageRow[], userId: string, presence: Map<string, string> = new Map(), emails: Map<string, string> = new Map()): ThreadSummary {
  const role = roleOf(thread, userId) ?? "buyer";
  const last = messages.filter((message) => message.threadId === thread.id).at(-1);
  const counterpart = role === "seller" ? thread.buyerName : thread.sellerName;
  const counterpartId = role === "seller" ? thread.buyerId : thread.sellerId;
  const email = emails.get(counterpartId);
  const seen = describePresence(email ? presence.get(email) ?? null : null);
  return {
    id: thread.id,
    counterpart,
    counterpartInitials: initials(counterpart),
    role,
    listingTitle: thread.listingTitle,
    listingHref: thread.listingHref,
    preview: last?.body ?? "No messages yet",
    updatedAt: thread.lastMessageAt ?? thread.createdAt,
    unread: unreadFor(thread, messages, userId),
    presence: seen.status,
  };
}

function listingMeta(store: Store, thread: ThreadRow) {
  if (!thread.listingId || !thread.listingKind) return { priceUsd: null as number | null, game: null as string | null };
  if (thread.listingKind === "currency") {
    const row = store.listings.find((item) => item.id === thread.listingId);
    return { priceUsd: row?.rateUsd ?? null, game: row?.gameSlug ?? null };
  }
  if (thread.listingKind === "accounts") {
    const row = (store.accountListings ?? []).find((item) => item.id === thread.listingId);
    return { priceUsd: row?.priceUsd ?? null, game: row?.gameSlug ?? null };
  }
  if (thread.listingKind === "coaching") {
    const row = (store.coachingListings ?? []).find((item) => item.id === thread.listingId);
    return { priceUsd: row?.priceUsd ?? null, game: row?.gameSlug ?? null };
  }
  const row = (store.boostListings ?? []).find((item) => item.id === thread.listingId);
  return { priceUsd: row?.priceUsd ?? null, game: row?.gameSlug ?? null };
}

function detail(
  thread: ThreadRow,
  messages: MessageRow[],
  userId: string,
  extra?: {
    presence: Map<string, string>;
    emails: Map<string, string>;
    stats?: { completed: number; positiveRate: number };
    listing?: { priceUsd: number | null; game: string | null };
  },
): ThreadDetail {
  const role = roleOf(thread, userId) ?? "buyer";
  const counterpart = role === "seller" ? thread.buyerName : thread.sellerName;
  const counterpartId = role === "seller" ? thread.buyerId : thread.sellerId;
  const email = extra?.emails.get(counterpartId);
  const seen = describePresence(email ? extra?.presence.get(email) ?? null : null);
  const stats = extra?.stats;
  return {
    id: thread.id,
    counterpart,
    counterpartInitials: initials(counterpart),
    counterpartPublicId: role === "buyer" && email ? sellerPublicId(email) : null,
    role,
    listingId: thread.listingId,
    listingKind: thread.listingKind,
    listingTitle: thread.listingTitle,
    listingHref: thread.listingHref,
    listingPriceUsd: extra?.listing?.priceUsd ?? null,
    listingGame: extra?.listing?.game ?? null,
    counterpartCompleted: stats?.completed ?? 0,
    counterpartPositiveLabel: stats && stats.completed > 0 ? `${Math.round(stats.positiveRate * 100)}% positive` : null,
    presence: seen.status,
    updatedAt: thread.lastMessageAt ?? thread.createdAt,
    messages: messages
      .filter((message) => message.threadId === thread.id)
      .map((message) => ({
        id: message.id,
        mine: message.senderId === userId,
        body: message.body,
        listingId: message.listingId,
        createdAt: message.createdAt,
      })),
  };
}

async function enrichDetail(thread: ThreadRow, messages: MessageRow[], userId: string) {
  const presence = await readSellerPresence();
  const emails = await emailsFor([thread.buyerId, thread.sellerId]);
  const role = roleOf(thread, userId) ?? "buyer";
  const counterpartId = role === "seller" ? thread.buyerId : thread.sellerId;
  const email = emails.get(counterpartId);
  const listing = await withStore((store) => listingMeta(store, thread));
  const stats = email && role === "buyer" ? await withStore((store) => combinedSellerStats(store, email)) : undefined;
  return detail(thread, messages, userId, { presence, emails, stats, listing });
}

async function emailsFor(ids: string[]) {
  const emails = new Map<string, string>();
  await Promise.all(
    [...new Set(ids)].map(async (id) => {
      const user = await accountById(id);
      if (user?.email) emails.set(id, user.email.trim().toLowerCase());
    }),
  );
  return emails;
}

function sellerEmails(store: Store) {
  const emails = new Set<string>();
  for (const application of store.applications) emails.add(application.email);
  for (const listing of store.listings) emails.add(listing.sellerEmail);
  for (const listing of store.accountListings ?? []) emails.add(listing.sellerEmail);
  for (const listing of store.coachingListings ?? []) emails.add(listing.sellerEmail);
  for (const listing of store.boostListings ?? []) emails.add(listing.sellerEmail);
  return emails;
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

async function namesFor(ids: string[]) {
  const unique = [...new Set(ids)];
  const names = new Map<string, string>();
  await Promise.all(
    unique.map(async (id) => {
      const rows = databaseUrl()
        ? ((await sqlClient()`SELECT id, name FROM users WHERE id = ${id}`) as Array<{ id: string; name: string }>)
        : [];
      if (rows[0]?.name) names.set(id, rows[0].name);
    }),
  );
  return names;
}

function mapThread(row: Record<string, unknown>, names: Map<string, string>): ThreadRow {
  const buyerId = String(row.buyer_id);
  const sellerId = String(row.seller_id);
  const kind = kinds.includes(row.listing_kind as ListingKind) ? (row.listing_kind as ListingKind) : null;
  return {
    id: String(row.id),
    buyerId,
    sellerId,
    buyerName: names.get(buyerId) || "Buyer",
    sellerName: names.get(sellerId) || "Seller",
    listingId: row.listing_id ? String(row.listing_id) : null,
    listingKind: kind,
    listingTitle: row.listing_title ? String(row.listing_title) : null,
    listingHref: row.listing_href ? String(row.listing_href) : null,
    lastMessageAt: iso(row.last_message_at as string | Date | null),
    buyerLastReadAt: iso(row.buyer_last_read_at as string | Date | null),
    sellerLastReadAt: iso(row.seller_last_read_at as string | Date | null),
    createdAt: iso(row.created_at as string | Date) ?? new Date().toISOString(),
  };
}

function mapMessage(row: Record<string, unknown>): MessageRow {
  return {
    id: String(row.id),
    threadId: String(row.thread_id),
    senderId: String(row.sender_id),
    body: String(row.body),
    listingId: row.listing_id ? String(row.listing_id) : null,
    createdAt: iso(row.created_at as string | Date) ?? new Date().toISOString(),
  };
}

async function loadRows(userId: string, box: Box) {
  if (!databaseUrl()) {
    return mutateFile((db) => {
      const threads = db.threads
        .filter((thread) => (box === "buyer" ? thread.buyerId === userId : box === "seller" ? thread.sellerId === userId : thread.buyerId === userId || thread.sellerId === userId))
        .sort((a, b) => (b.lastMessageAt ?? b.createdAt).localeCompare(a.lastMessageAt ?? a.createdAt));
      const ids = new Set(threads.map((thread) => thread.id));
      const messages = db.messages.filter((message) => ids.has(message.threadId)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return { threads, messages };
    });
  }
  await ensureSchema();
  const sql = sqlClient();
  const rows = (await sql`
    SELECT id, buyer_id, seller_id, listing_id, listing_kind, listing_title, listing_href, last_message_at, buyer_last_read_at, seller_last_read_at, created_at
    FROM message_threads
    WHERE (${box} <> 'buyer' AND seller_id = ${userId}) OR (${box} <> 'seller' AND buyer_id = ${userId})
    ORDER BY COALESCE(last_message_at, created_at) DESC
  `) as Record<string, unknown>[];
  const names = await namesFor(rows.flatMap((row) => [String(row.buyer_id), String(row.seller_id)]));
  const threads = rows.map((row) => mapThread(row, names));
  const messageRows = threads.length
    ? ((await sql`
        SELECT m.id, m.thread_id, m.sender_id, m.body, m.listing_id, m.created_at
        FROM messages m
        JOIN message_threads t ON t.id = m.thread_id
        WHERE (${box} <> 'buyer' AND t.seller_id = ${userId}) OR (${box} <> 'seller' AND t.buyer_id = ${userId})
        ORDER BY m.created_at ASC
      `) as Record<string, unknown>[])
    : [];
  return { threads, messages: messageRows.map(mapMessage) };
}

export async function unreadCount(userId: string) {
  const { threads, messages } = await loadRows(userId, "all");
  return threads.reduce((sum, thread) => sum + unreadFor(thread, messages, userId), 0);
}

export async function listThreads(userId: string, box: Box = "all") {
  const { threads, messages } = await loadRows(userId, box);
  const presence = await readSellerPresence();
  const emails = await emailsFor(threads.flatMap((thread) => [thread.buyerId, thread.sellerId]));
  return threads.map((thread) => summary(thread, messages, userId, presence, emails));
}

async function threadById(id: string): Promise<ThreadRow | null> {
  if (!databaseUrl()) return mutateFile((db) => db.threads.find((thread) => thread.id === id) ?? null);
  await ensureSchema();
  const rows = (await sqlClient()`
    SELECT id, buyer_id, seller_id, listing_id, listing_kind, listing_title, listing_href, last_message_at, buyer_last_read_at, seller_last_read_at, created_at
    FROM message_threads WHERE id = ${id}
  `) as Record<string, unknown>[];
  if (!rows[0]) return null;
  const names = await namesFor([String(rows[0].buyer_id), String(rows[0].seller_id)]);
  return mapThread(rows[0], names);
}

export async function readThread(userId: string, id: string) {
  const thread = await threadById(id);
  if (!thread) return { status: 404 as const };
  if (!roleOf(thread, userId)) return { status: 403 as const };
  const now = new Date().toISOString();
  if (!databaseUrl()) {
    const viewed = await mutateFile((db) => {
      const row = db.threads.find((item) => item.id === id);
      if (!row) return null;
      if (row.buyerId === userId) row.buyerLastReadAt = now;
      else row.sellerLastReadAt = now;
      return { row, messages: db.messages.filter((message) => message.threadId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)) };
    });
    return viewed ? { status: 200 as const, thread: await enrichDetail(viewed.row, viewed.messages, userId) } : { status: 404 as const };
  }
  await ensureSchema();
  const sql = sqlClient();
  if (thread.buyerId === userId) await sql`UPDATE message_threads SET buyer_last_read_at = now() WHERE id = ${id}`;
  else await sql`UPDATE message_threads SET seller_last_read_at = now() WHERE id = ${id}`;
  const fresh = await threadById(id);
  const messages = ((await sql`
    SELECT id, thread_id, sender_id, body, listing_id, created_at
    FROM messages WHERE thread_id = ${id} ORDER BY created_at ASC
  `) as Record<string, unknown>[]).map(mapMessage);
  return fresh ? { status: 200 as const, thread: await enrichDetail(fresh, messages, userId) } : { status: 404 as const };
}

export async function openThread(buyer: { id: string; name: string }, input: { sellerId: string; listingKind?: string; listingId?: string }) {
  const sellerKey = input.sellerId.trim().toLowerCase();
  if (!/^[a-f0-9]{12}$/.test(sellerKey)) return { ok: false as const, status: 400, error: "That seller is not available." };
  const kind = input.listingKind && kinds.includes(input.listingKind as ListingKind) ? (input.listingKind as ListingKind) : null;
  const listingId = input.listingId?.trim() || "";
  if ((kind && !listingId) || (!kind && listingId)) return { ok: false as const, status: 400, error: "That listing is not available." };
  if (listingId && !/^[A-Za-z0-9_-]{6,80}$/.test(listingId)) return { ok: false as const, status: 400, error: "That listing is not available." };

  const sellerEmail = await mutateStore((store) => [...sellerEmails(store)].find((item) => sellerPublicId(item) === sellerKey) ?? null);
  if (!sellerEmail) return { ok: false as const, status: 400, error: "That seller is not available." };
  const seller = await accountByEmail(sellerEmail);
  if (!seller) return { ok: false as const, status: 400, error: "That seller is not available." };
  if (seller.id === buyer.id) return { ok: false as const, status: 400, error: "You can't message your own listing." };
  const listing = kind && listingId ? await mutateStore((store) => listingOf(store, sellerEmail, kind, listingId)) : null;
  if (kind && listingId && !listing) return { ok: false as const, status: 400, error: "That listing is not available." };

  const now = new Date().toISOString();
  if (!databaseUrl()) {
    const thread = await mutateFile((db) => {
      let row = db.threads.find((item) => (item.buyerId === buyer.id && item.sellerId === seller.id) || (item.buyerId === seller.id && item.sellerId === buyer.id));
      if (!row) {
        row = {
          id: randomUUID(),
          buyerId: buyer.id,
          sellerId: seller.id,
          buyerName: buyer.name.trim() || "Buyer",
          sellerName: seller.name,
          listingId: listing ? listingId : null,
          listingKind: listing ? kind : null,
          listingTitle: listing?.title ?? null,
          listingHref: listing?.href ?? null,
          lastMessageAt: null,
          buyerLastReadAt: now,
          sellerLastReadAt: null,
          createdAt: now,
        };
        db.threads.push(row);
      } else if (listing) {
        row.listingId = listingId;
        row.listingKind = kind;
        row.listingTitle = listing.title;
        row.listingHref = listing.href;
        if (row.buyerId === buyer.id) row.buyerName = buyer.name.trim() || row.buyerName;
        else row.sellerName = buyer.name.trim() || row.sellerName;
      }
      if (row.buyerId === buyer.id) row.buyerLastReadAt = now;
      else row.sellerLastReadAt = now;
      return row.id;
    });
    const opened = await readThread(buyer.id, thread);
    if (opened.status !== 200) return { ok: false as const, status: opened.status, error: "That conversation is not available." };
    return { ok: true as const, thread: opened.thread };
  }

  await ensureSchema();
  const sql = sqlClient();
  const existing = (await sql`
    SELECT id, buyer_id FROM message_threads
    WHERE (buyer_id = ${buyer.id} AND seller_id = ${seller.id}) OR (buyer_id = ${seller.id} AND seller_id = ${buyer.id})
    LIMIT 1
  `) as Array<{ id: string; buyer_id: string }>;
  let threadId = existing[0]?.id;
  if (threadId) {
    if (listing) {
      await sql`
        UPDATE message_threads SET
          listing_id = ${listingId},
          listing_kind = ${kind},
          listing_title = ${listing.title},
          listing_href = ${listing.href}
        WHERE id = ${threadId}
      `;
    }
    if (existing[0]?.buyer_id === buyer.id) await sql`UPDATE message_threads SET buyer_last_read_at = now() WHERE id = ${threadId}`;
    else await sql`UPDATE message_threads SET seller_last_read_at = now() WHERE id = ${threadId}`;
  } else {
    threadId = randomUUID();
    await sql`
      INSERT INTO message_threads (id, buyer_id, seller_id, listing_id, listing_kind, listing_title, listing_href, buyer_last_read_at, created_at)
      VALUES (${threadId}, ${buyer.id}, ${seller.id}, ${listing ? listingId : null}, ${listing ? kind : null}, ${listing?.title ?? null}, ${listing?.href ?? null}, now(), now())
      ON CONFLICT (buyer_id, seller_id) DO UPDATE SET
        listing_id = COALESCE(EXCLUDED.listing_id, message_threads.listing_id),
        listing_kind = COALESCE(EXCLUDED.listing_kind, message_threads.listing_kind),
        listing_title = COALESCE(EXCLUDED.listing_title, message_threads.listing_title),
        listing_href = COALESCE(EXCLUDED.listing_href, message_threads.listing_href)
    `;
  }
  const opened = await readThread(buyer.id, threadId);
  if (opened.status !== 200) return { ok: false as const, status: opened.status, error: "That conversation is not available." };
  return { ok: true as const, thread: opened.thread };
}

export async function sendThreadMessage(userId: string, threadId: string, body: string, listingId?: string) {
  const text = body.replace(/\r\n/g, "\n").trim();
  if (!text || text.length > 2000) return { ok: false as const, status: 400, error: "Write a message up to 2,000 characters." };
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(threadId)) return { ok: false as const, status: 404, error: "That conversation is not available." };
  const attached = listingId && /^[A-Za-z0-9_-]{6,80}$/.test(listingId) ? listingId : null;
  const existing = await threadById(threadId);
  if (!existing) return { ok: false as const, status: 404, error: "That conversation is not available." };
  if (!roleOf(existing, userId)) return { ok: false as const, status: 403, error: "That conversation belongs to someone else." };
  if (!databaseUrl()) {
    const count = await mutateFile((db) => db.messages.filter((message) => message.threadId === threadId).length);
    if (count >= 500) return { ok: false as const, status: 400, error: "This conversation is full." };
    const thread = await mutateFile((db) => {
      const row = db.threads.find((item) => item.id === threadId);
      if (!row) return null;
      const now = new Date().toISOString();
      db.messages.push({ id: randomUUID(), threadId, senderId: userId, body: text, listingId: attached, createdAt: now });
      row.lastMessageAt = now;
      if (row.buyerId === userId) row.buyerLastReadAt = now;
      else row.sellerLastReadAt = now;
      return row.id;
    });
    if (!thread) return { ok: false as const, status: 404, error: "That conversation is not available." };
    const opened = await readThread(userId, threadId);
    if (opened.status !== 200) return { ok: false as const, status: opened.status, error: "That conversation is not available." };
    return { ok: true as const, thread: opened.thread };
  }
  await ensureSchema();
  const sql = sqlClient();
  const countRows = (await sql`SELECT count(*)::int AS count FROM messages WHERE thread_id = ${threadId}`) as Array<{ count: number }>;
  if (Number(countRows[0]?.count ?? 0) >= 500) return { ok: false as const, status: 400, error: "This conversation is full." };
  await sql`
    INSERT INTO messages (id, thread_id, sender_id, body, listing_id)
    VALUES (${randomUUID()}, ${threadId}, ${userId}, ${text}, ${attached})
  `;
  if (existing.buyerId === userId) {
    await sql`UPDATE message_threads SET last_message_at = now(), buyer_last_read_at = now() WHERE id = ${threadId}`;
  } else {
    await sql`UPDATE message_threads SET last_message_at = now(), seller_last_read_at = now() WHERE id = ${threadId}`;
  }
  const opened = await readThread(userId, threadId);
  if (opened.status !== 200) return { ok: false as const, status: opened.status, error: "That conversation is not available." };
  return { ok: true as const, thread: opened.thread };
}
