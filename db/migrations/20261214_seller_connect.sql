-- Stripe Connect account for a seller, and processed webhook ids.
-- Applied automatically on first request, and safe to run by hand against Neon.

CREATE TABLE IF NOT EXISTS seller_connect (
  email text PRIMARY KEY,
  stripe_account_id text,
  charges_enabled boolean NOT NULL DEFAULT false,
  payouts_enabled boolean NOT NULL DEFAULT false,
  details_submitted boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stripe_events (
  id text PRIMARY KEY,
  type text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
