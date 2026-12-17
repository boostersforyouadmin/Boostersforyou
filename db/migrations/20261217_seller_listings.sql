-- Listing text, screenshot URLs, and payout events.
-- The marketplace document already stores listings as JSON. Screenshot values are https URLs only.
-- This table records each Stripe transfer so the seller desk can show payout history.

CREATE TABLE IF NOT EXISTS seller_payout_events (
  id text PRIMARY KEY,
  seller_email text NOT NULL,
  order_id text NOT NULL,
  kind text NOT NULL,
  amount_usd numeric NOT NULL,
  stripe_transfer_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
