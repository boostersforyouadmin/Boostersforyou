-- Scheduled WoW raid runs for boosting listings. Safe to run more than once.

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
);
