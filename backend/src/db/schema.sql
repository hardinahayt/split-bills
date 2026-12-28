-- All money columns are whole paise (90000 = ₹900.00).

-- People who can log in. There is no sign-up, db:setup adds the three demo users.
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);

-- One row per trip or shared flat.
CREATE TABLE IF NOT EXISTS groups (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES users (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Who is in which group. A user can be in many groups and a group has many users,
-- so the link between them needs its own table.
CREATE TABLE IF NOT EXISTS group_members (
  group_id UUID NOT NULL REFERENCES groups (id),
  user_id  UUID NOT NULL REFERENCES users (id),
  -- The same person cannot be added to a group twice.
  PRIMARY KEY (group_id, user_id)
);

-- What was bought and who paid. 100 paise = ₹1 and 10000000 paise = ₹1,00,000.
-- The API checks these limits too, this is a second safety net.
CREATE TABLE IF NOT EXISTS expenses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    UUID NOT NULL REFERENCES groups (id),
  description TEXT NOT NULL,
  amount      BIGINT NOT NULL CHECK (amount BETWEEN 100 AND 10000000),
  paid_by     UUID NOT NULL REFERENCES users (id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- How much of each expense each member is responsible for.
CREATE TABLE IF NOT EXISTS expense_shares (
  expense_id UUID NOT NULL REFERENCES expenses (id),
  user_id    UUID NOT NULL REFERENCES users (id),
  amount     BIGINT NOT NULL CHECK (amount >= 0),
  PRIMARY KEY (expense_id, user_id)
);

-- "Settle up" payments from one member to another.
CREATE TABLE IF NOT EXISTS settlements (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id   UUID NOT NULL REFERENCES groups (id),
  from_user  UUID NOT NULL REFERENCES users (id),
  to_user    UUID NOT NULL REFERENCES users (id),
  amount     BIGINT NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (from_user <> to_user)
);

-- Indexes make our most common lookups fast: "my groups" and "everything in this group".
CREATE INDEX IF NOT EXISTS group_members_user_idx ON group_members (user_id);
CREATE INDEX IF NOT EXISTS expenses_group_idx ON expenses (group_id, created_at DESC);
CREATE INDEX IF NOT EXISTS settlements_group_idx ON settlements (group_id, created_at DESC);
