-- Buyer accounts, sign-in sessions, and contact/quote requests.
-- Applied automatically on first request, and safe to run by hand against Neon.

CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  password_hash text,
  provider text NOT NULL DEFAULT 'password',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contact_enquiries (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  discord text,
  game text NOT NULL,
  service text NOT NULL,
  current_rank text NOT NULL,
  goal text NOT NULL,
  server text NOT NULL,
  mode text NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);
