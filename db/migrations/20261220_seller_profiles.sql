-- Optional seller storefront fields. Safe to run more than once.
-- Applied at runtime as well. Existing rows stay valid because every new column is nullable.

CREATE TABLE IF NOT EXISTS seller_profiles (
  user_id text PRIMARY KEY,
  bio text,
  languages text,
  banner_photo_id text,
  avatar_photo_id text,
  showcase_photo_id text,
  featured_listing_ids text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS bio text;
ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS languages text;
ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS banner_photo_id text;
ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS avatar_photo_id text;
ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS showcase_photo_id text;
ALTER TABLE seller_profiles ADD COLUMN IF NOT EXISTS featured_listing_ids text;

CREATE TABLE IF NOT EXISTS seller_profile_photos (
  id text PRIMARY KEY,
  seller_email text NOT NULL,
  kind text,
  data text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE seller_profile_photos ADD COLUMN IF NOT EXISTS kind text;

CREATE TABLE IF NOT EXISTS seller_follows (
  follower_id text NOT NULL,
  seller_user_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, seller_user_id)
);
