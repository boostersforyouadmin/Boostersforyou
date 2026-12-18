import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { neon } from "@neondatabase/serverless";

import type { AccountListing, AccountOrder, BoostJob, BoostListing, BoostOrder, CoachingListing, CoachingOrder, MarketplaceOrder, PlatformCharge, SellerApplication, SellerListing, SellerThread, StaffApplication } from "@/lib/marketplace-store";

export type Store = {
  applications: SellerApplication[];
  listings: SellerListing[];
  accountListings: AccountListing[];
  orders: MarketplaceOrder[];
  coachingListings: CoachingListing[];
  coachingOrders: CoachingOrder[];
  staffApplications: StaffApplication[];
  boostJobs: BoostJob[];
  boostListings: BoostListing[];
  boostOrders: BoostOrder[];
  accountOrders: AccountOrder[];
  platformCharges: PlatformCharge[];
  threads: SellerThread[];
};

const file = path.join(process.cwd(), "data", "marketplace-store.json");

/** Pooled Neon URL. The Vercel Neon integration sets DATABASE_URL. Older Vercel Postgres projects set POSTGRES_URL. */
export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

export function emptyStore(): Store {
  return { applications: [], listings: [], accountListings: [], orders: [], coachingListings: [], coachingOrders: [], staffApplications: [], boostJobs: [], boostListings: [], boostOrders: [], accountOrders: [], platformCharges: [], threads: [] };
}

function normalize(value: unknown): Store {
  const parsed = typeof value === "string" ? (JSON.parse(value) as Partial<Store>) : (value as Partial<Store> | null);
  return {
    applications: parsed?.applications ?? [],
    listings: parsed?.listings ?? [],
    accountListings: parsed?.accountListings ?? [],
    orders: parsed?.orders ?? [],
    coachingListings: parsed?.coachingListings ?? [],
    coachingOrders: parsed?.coachingOrders ?? [],
    staffApplications: parsed?.staffApplications ?? [],
    boostJobs: parsed?.boostJobs ?? [],
    boostListings: parsed?.boostListings ?? [],
    boostOrders: parsed?.boostOrders ?? [],
    accountOrders: parsed?.accountOrders ?? [],
    platformCharges: parsed?.platformCharges ?? [],
    threads: parsed?.threads ?? [],
  };
}

function readFileStore(): Store {
  try {
    return normalize(JSON.parse(readFileSync(file, "utf8")) as unknown);
  } catch {
    return emptyStore();
  }
}

function writeFileStore(store: Store) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(store, null, 2));
}

let fileQueue: Promise<void> = Promise.resolve();

function mutateFile<T>(fn: (store: Store) => T): Promise<T> {
  const run = fileQueue.then(() => {
    const store = readFileStore();
    const before = JSON.stringify(store);
    const result = fn(store);
    if (JSON.stringify(store) !== before) writeFileStore(store);
    return result;
  });
  fileQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

let schemaReady: Promise<void> | null = null;

function client() {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set.");
  return neon(url);
}

function ensureSchema() {
  if (!schemaReady) {
    const sql = client();
    schemaReady = sql`
      CREATE TABLE IF NOT EXISTS marketplace_store (
        id text PRIMARY KEY,
        data jsonb NOT NULL,
        version integer NOT NULL DEFAULT 1,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `
      .then(() =>
        sql`
          INSERT INTO marketplace_store (id, data, version)
          VALUES ('default', ${JSON.stringify(emptyStore())}::jsonb, 1)
          ON CONFLICT (id) DO NOTHING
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

async function mutatePostgres<T>(fn: (store: Store) => T): Promise<T> {
  const sql = client();
  await ensureSchema();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const rows = await sql`SELECT data, version FROM marketplace_store WHERE id = 'default'`;
    const row = rows[0] as { data: unknown; version: number | string } | undefined;
    if (!row) {
      await sql`
        INSERT INTO marketplace_store (id, data, version)
        VALUES ('default', ${JSON.stringify(emptyStore())}::jsonb, 1)
        ON CONFLICT (id) DO NOTHING
      `;
      continue;
    }
    const store = normalize(row.data);
    const before = JSON.stringify(store);
    const result = fn(store);
    const after = JSON.stringify(store);
    if (after === before) return result;
    const updated = await sql`
      UPDATE marketplace_store
      SET data = ${after}::jsonb, version = version + 1, updated_at = now()
      WHERE id = 'default' AND version = ${Number(row.version)}
      RETURNING version
    `;
    if (updated.length > 0) return result;
  }
  throw new Error("Marketplace save conflicted. Try again.");
}

/** Runs the callback against the marketplace document and saves it. Uses Postgres when a URL is set, otherwise the local JSON file. */
export function mutateStore<T>(fn: (store: Store) => T): Promise<T> {
  if (databaseUrl()) return mutatePostgres(fn);
  return mutateFile(fn);
}
