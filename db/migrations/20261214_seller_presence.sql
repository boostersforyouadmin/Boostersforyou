-- Last time a signed-in seller was active on the site.
-- Applied automatically on first request, and safe to run by hand against Neon.

CREATE TABLE IF NOT EXISTS seller_presence (
  email text PRIMARY KEY,
  last_seen_at timestamptz NOT NULL
);
