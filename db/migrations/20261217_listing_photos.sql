-- Compressed listing photos (WebP, max 1200px). Safe to run more than once.

CREATE TABLE IF NOT EXISTS listing_photos (
  id text PRIMARY KEY,
  seller_email text NOT NULL,
  data text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
