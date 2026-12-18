-- Buyer-seller conversations. Applied automatically on first request, and safe to run by hand against Neon.

CREATE TABLE IF NOT EXISTS message_threads (
  id text PRIMARY KEY,
  buyer_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id text,
  listing_kind text,
  listing_title text,
  listing_href text,
  last_message_at timestamptz,
  buyer_last_read_at timestamptz,
  seller_last_read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (buyer_id, seller_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id text PRIMARY KEY,
  thread_id text NOT NULL REFERENCES message_threads(id) ON DELETE CASCADE,
  sender_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL,
  listing_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS messages_thread_created_idx ON messages (thread_id, created_at);
