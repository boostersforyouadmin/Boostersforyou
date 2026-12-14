import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { neon } from "@neondatabase/serverless";

import { databaseUrl, mutateStore } from "@/lib/marketplace-db";
import { PRESENCE } from "@/lib/marketplace-config";

const file = path.join(process.cwd(), "data", "seller-presence.json");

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
      CREATE TABLE IF NOT EXISTS seller_presence (
        email text PRIMARY KEY,
        last_seen_at timestamptz NOT NULL
      )
    `
      .then(() => undefined)
      .catch((error: unknown) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}

function readFileMap(): Record<string, string> {
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Record<string, string>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeFileMap(map: Record<string, string>) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(map));
}

async function isApprovedSeller(email: string) {
  return mutateStore((store) => store.applications.some((item) => item.email === email && item.status === "approved"));
}

/** Records activity for an approved seller. Writes at most once per minute. Signed-out callers never reach this. */
export async function touchSellerPresence(email: string) {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !(await isApprovedSeller(normalized))) return { tracked: false as const };
  if (!databaseUrl()) {
    const map = readFileMap();
    const previous = map[normalized] ? Date.parse(map[normalized]) : 0;
    if (Date.now() - previous < PRESENCE.heartbeatMs) return { tracked: true as const };
    map[normalized] = new Date().toISOString();
    writeFileMap(map);
    return { tracked: true as const };
  }
  await ensureSchema();
  const sql = sqlClient();
  await sql`
    INSERT INTO seller_presence (email, last_seen_at)
    VALUES (${normalized}, now())
    ON CONFLICT (email) DO UPDATE
    SET last_seen_at = now()
    WHERE seller_presence.last_seen_at <= now() - interval '1 minute'
  `;
  return { tracked: true as const };
}

export async function readSellerPresence(): Promise<Map<string, string>> {
  if (!databaseUrl()) {
    return new Map(Object.entries(readFileMap()));
  }
  await ensureSchema();
  const sql = sqlClient();
  const rows = await sql`SELECT email, last_seen_at FROM seller_presence`;
  const map = new Map<string, string>();
  for (const row of rows as Array<{ email: string; last_seen_at: string | Date }>) {
    map.set(row.email, new Date(row.last_seen_at).toISOString());
  }
  return map;
}
