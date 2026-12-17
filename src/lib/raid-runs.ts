import { neon } from "@neondatabase/serverless";

import { databaseUrl } from "@/lib/marketplace-db";
import type { RaidRun } from "@/lib/game-schemas";

let schemaReady: Promise<void> | null = null;

function sqlClient() {
  return neon(databaseUrl());
}

function ensureSchema() {
  if (!databaseUrl()) return Promise.resolve();
  if (!schemaReady) {
    schemaReady = sqlClient()`
      CREATE TABLE IF NOT EXISTS raid_runs (
        id text PRIMARY KEY,
        listing_id text NOT NULL,
        seller_email text NOT NULL,
        game_slug text NOT NULL,
        raid_name text NOT NULL,
        difficulty text NOT NULL,
        start_utc timestamptz NOT NULL,
        display_time_zone text NOT NULL,
        loot_type text NOT NULL,
        open_slots integer NOT NULL,
        price_per_slot_usd numeric NOT NULL,
        region text,
        realm text,
        faction text,
        play_mode text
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

export async function replaceRaidRuns(email: string, gameSlug: string, listingId: string, runs: RaidRun[]) {
  if (!databaseUrl()) return;
  await ensureSchema();
  const sql = sqlClient();
  await sql`DELETE FROM raid_runs WHERE listing_id = ${listingId}`;
  for (const run of runs) {
    await sql`
      INSERT INTO raid_runs (id, listing_id, seller_email, game_slug, raid_name, difficulty, start_utc, display_time_zone, loot_type, open_slots, price_per_slot_usd, region, realm, faction, play_mode)
      VALUES (${run.id}, ${listingId}, ${email}, ${gameSlug}, ${run.raidName}, ${run.difficulty}, ${run.startUtc}, ${run.displayTimeZone}, ${run.lootType}, ${run.openSlots}, ${run.pricePerSlotUsd}, ${run.region ?? null}, ${run.realm ?? null}, ${run.faction ?? null}, ${run.playMode ?? null})
      ON CONFLICT (id) DO UPDATE SET
        listing_id = EXCLUDED.listing_id,
        open_slots = EXCLUDED.open_slots,
        price_per_slot_usd = EXCLUDED.price_per_slot_usd,
        start_utc = EXCLUDED.start_utc,
        raid_name = EXCLUDED.raid_name,
        difficulty = EXCLUDED.difficulty,
        loot_type = EXCLUDED.loot_type
    `;
  }
}
