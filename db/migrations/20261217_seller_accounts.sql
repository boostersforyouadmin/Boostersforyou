-- Marks a buyer account that has activated selling.
-- Applied at runtime as well. Safe to run more than once.

ALTER TABLE users ADD COLUMN IF NOT EXISTS seller boolean NOT NULL DEFAULT false;
