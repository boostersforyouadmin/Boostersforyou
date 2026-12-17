import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { neon } from "@neondatabase/serverless";

import { databaseUrl } from "@/lib/marketplace-db";

export type SellerConnect = {
  email: string;
  stripeAccountId: string | null;
  chargesEnabled: boolean;
  payoutsEnabled: boolean;
  detailsSubmitted: boolean;
};

const file = path.join(process.cwd(), "data", "seller-connect.json");
const eventsFile = path.join(process.cwd(), "data", "stripe-events.json");
const payoutsFile = path.join(process.cwd(), "data", "payout-events.json");

export type PayoutEvent = {
  id: string;
  sellerEmail: string;
  orderId: string;
  kind: string;
  amountUsd: number;
  stripeTransferId: string;
  createdAt: string;
};

let schemaReady: Promise<void> | null = null;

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
      CREATE TABLE IF NOT EXISTS seller_connect (
        email text PRIMARY KEY,
        stripe_account_id text,
        charges_enabled boolean NOT NULL DEFAULT false,
        payouts_enabled boolean NOT NULL DEFAULT false,
        details_submitted boolean NOT NULL DEFAULT false,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `
      .then(() =>
        sql`
          CREATE TABLE IF NOT EXISTS stripe_events (
            id text PRIMARY KEY,
            type text NOT NULL,
            received_at timestamptz NOT NULL DEFAULT now()
          )
        `,
      )
      .then(() =>
        sql`
          CREATE TABLE IF NOT EXISTS seller_payout_events (
            id text PRIMARY KEY,
            seller_email text NOT NULL,
            order_id text NOT NULL,
            kind text NOT NULL,
            amount_usd numeric NOT NULL,
            stripe_transfer_id text,
            created_at timestamptz NOT NULL DEFAULT now()
          )
        `,
      )
      .then(() => undefined)
      .catch((error: unknown) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}

function readJson<T>(target: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(target, "utf8")) as T;
  } catch {
    return fallback;
  }
}

function writeJson(target: string, value: unknown) {
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(value));
}

export async function readSellerConnect(email: string): Promise<SellerConnect | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  if (!databaseUrl()) {
    const rows = readJson<SellerConnect[]>(file, []);
    return rows.find((row) => row.email === normalized) ?? null;
  }
  await ensureSchema();
  const rows = await sqlClient()`
    SELECT email, stripe_account_id, charges_enabled, payouts_enabled, details_submitted
    FROM seller_connect WHERE email = ${normalized}
  `;
  const row = rows[0] as
    | { email: string; stripe_account_id: string | null; charges_enabled: boolean; payouts_enabled: boolean; details_submitted: boolean }
    | undefined;
  if (!row) return null;
  return {
    email: row.email,
    stripeAccountId: row.stripe_account_id,
    chargesEnabled: row.charges_enabled,
    payoutsEnabled: row.payouts_enabled,
    detailsSubmitted: row.details_submitted,
  };
}

export async function readSellerConnectByAccount(accountId: string): Promise<SellerConnect | null> {
  if (!accountId) return null;
  if (!databaseUrl()) {
    const rows = readJson<SellerConnect[]>(file, []);
    return rows.find((row) => row.stripeAccountId === accountId) ?? null;
  }
  await ensureSchema();
  const rows = await sqlClient()`
    SELECT email, stripe_account_id, charges_enabled, payouts_enabled, details_submitted
    FROM seller_connect WHERE stripe_account_id = ${accountId}
  `;
  const row = rows[0] as
    | { email: string; stripe_account_id: string | null; charges_enabled: boolean; payouts_enabled: boolean; details_submitted: boolean }
    | undefined;
  if (!row) return null;
  return {
    email: row.email,
    stripeAccountId: row.stripe_account_id,
    chargesEnabled: row.charges_enabled,
    payoutsEnabled: row.payouts_enabled,
    detailsSubmitted: row.details_submitted,
  };
}

export async function saveSellerConnect(input: SellerConnect) {
  const row: SellerConnect = { ...input, email: input.email.trim().toLowerCase() };
  if (!databaseUrl()) {
    const rows = readJson<SellerConnect[]>(file, []).filter((item) => item.email !== row.email);
    rows.push(row);
    writeJson(file, rows);
    return row;
  }
  await ensureSchema();
  await sqlClient()`
    INSERT INTO seller_connect (email, stripe_account_id, charges_enabled, payouts_enabled, details_submitted, updated_at)
    VALUES (${row.email}, ${row.stripeAccountId}, ${row.chargesEnabled}, ${row.payoutsEnabled}, ${row.detailsSubmitted}, now())
    ON CONFLICT (email) DO UPDATE SET
      stripe_account_id = EXCLUDED.stripe_account_id,
      charges_enabled = EXCLUDED.charges_enabled,
      payouts_enabled = EXCLUDED.payouts_enabled,
      details_submitted = EXCLUDED.details_submitted,
      updated_at = now()
  `;
  return row;
}

export function sellerCanReceiveOrders(row: SellerConnect | null) {
  return Boolean(row?.stripeAccountId && row.chargesEnabled && row.payoutsEnabled);
}

/** Returns false when this event id was already stored. */
export async function claimStripeEvent(id: string, type: string) {
  if (!databaseUrl()) {
    const seen = readJson<string[]>(eventsFile, []);
    if (seen.includes(id)) return false;
    seen.push(id);
    writeJson(eventsFile, seen);
    return true;
  }
  await ensureSchema();
  const inserted = await sqlClient()`
    INSERT INTO stripe_events (id, type)
    VALUES (${id}, ${type})
    ON CONFLICT (id) DO NOTHING
    RETURNING id
  `;
  return inserted.length > 0;
}

export async function recordPayoutEvent(input: PayoutEvent) {
  const row = { ...input, sellerEmail: input.sellerEmail.trim().toLowerCase() };
  if (!databaseUrl()) {
    const rows = readJson<PayoutEvent[]>(payoutsFile, []).filter((item) => item.id !== row.id);
    rows.unshift(row);
    writeJson(payoutsFile, rows.slice(0, 200));
    return;
  }
  await ensureSchema();
  await sqlClient()`
    INSERT INTO seller_payout_events (id, seller_email, order_id, kind, amount_usd, stripe_transfer_id, created_at)
    VALUES (${row.id}, ${row.sellerEmail}, ${row.orderId}, ${row.kind}, ${row.amountUsd}, ${row.stripeTransferId}, ${row.createdAt})
    ON CONFLICT (id) DO NOTHING
  `;
}

export async function listPayoutEvents(email: string): Promise<PayoutEvent[]> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return [];
  if (!databaseUrl()) {
    return readJson<PayoutEvent[]>(payoutsFile, []).filter((item) => item.sellerEmail === normalized);
  }
  await ensureSchema();
  const rows = await sqlClient()`
    SELECT id, seller_email, order_id, kind, amount_usd, stripe_transfer_id, created_at
    FROM seller_payout_events
    WHERE seller_email = ${normalized}
    ORDER BY created_at DESC
    LIMIT 50
  `;
  return (rows as Array<{ id: string; seller_email: string; order_id: string; kind: string; amount_usd: string | number; stripe_transfer_id: string | null; created_at: string | Date }>).map((row) => ({
    id: row.id,
    sellerEmail: row.seller_email,
    orderId: row.order_id,
    kind: row.kind,
    amountUsd: Number(row.amount_usd),
    stripeTransferId: row.stripe_transfer_id ?? "",
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function releaseStripeEvent(id: string) {
  if (!databaseUrl()) {
    const seen = readJson<string[]>(eventsFile, []).filter((item) => item !== id);
    writeJson(eventsFile, seen);
    return;
  }
  await ensureSchema();
  await sqlClient()`DELETE FROM stripe_events WHERE id = ${id}`;
}
