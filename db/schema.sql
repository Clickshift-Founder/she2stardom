-- She2Stardom Cooperative. Run with: npm run migrate  (idempotent).
-- Conventions: time = BIGINT epoch ms; money = BIGINT kobo (₦1 = 100); every row a person creates carries `source`.

CREATE TABLE IF NOT EXISTS plans (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  amount_kobo  BIGINT NOT NULL CHECK (amount_kobo > 0),
  active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS files (
  id          BIGSERIAL PRIMARY KEY,
  owner_id    INTEGER,                 -- members.id of the uploader (NULL for admin uploads)
  mime        TEXT NOT NULL,
  size        INTEGER NOT NULL,
  data        BYTEA NOT NULL,          -- small, compressed in the browser; move to object storage if volume grows
  created_at  BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS members (
  id               SERIAL PRIMARY KEY,
  member_no        TEXT UNIQUE NOT NULL,          -- S2S-001
  full_name        TEXT NOT NULL,
  phone            TEXT UNIQUE NOT NULL,          -- 234XXXXXXXXXX
  dob              DATE NOT NULL,                 -- first login (and after a PIN reset) is phone + date of birth
  pin_hash         TEXT,                          -- NULL until she creates her PIN
  session_version  INTEGER NOT NULL DEFAULT 1,    -- bumped on PIN reset / deactivation: signs out every device
  role             TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member','admin')),
  active           BOOLEAN NOT NULL DEFAULT TRUE,
  plan_id          INTEGER REFERENCES plans(id),
  shares_bought    BOOLEAN NOT NULL DEFAULT FALSE,
  insurance_status TEXT NOT NULL DEFAULT 'Not enrolled',
  business_type    TEXT,
  photo_file_id    BIGINT REFERENCES files(id),
  name_confirmed   BOOLEAN NOT NULL DEFAULT FALSE,
  joined_month     TEXT NOT NULL,                 -- YYYY-MM
  created_at       BIGINT NOT NULL,
  updated_at       BIGINT NOT NULL,
  source           TEXT NOT NULL DEFAULT 'admin'  -- 'import' | 'admin'
);

CREATE TABLE IF NOT EXISTS payments (
  id             BIGSERIAL PRIMARY KEY,
  member_id      INTEGER NOT NULL REFERENCES members(id),
  month          TEXT NOT NULL,                  -- YYYY-MM the payment is for
  amount_kobo    BIGINT NOT NULL CHECK (amount_kobo > 0),
  paid_on        DATE NOT NULL,                  -- date she says she paid
  method         TEXT NOT NULL CHECK (method IN ('transfer','cash')),
  status         TEXT NOT NULL CHECK (status IN ('pending','approved','rejected')),
  receipt_file_id BIGINT REFERENCES files(id),
  receipt_no     TEXT UNIQUE,                    -- given on approval
  reject_reason  TEXT,
  created_at     BIGINT NOT NULL,
  decided_at     BIGINT,
  decided_by     INTEGER REFERENCES members(id),
  source         TEXT NOT NULL DEFAULT 'web'     -- 'web' (member upload) | 'admin' (cash)
);
-- One live payment per member per month: no second upload while one is pending, none after approval. Rejected ones don't count.
CREATE UNIQUE INDEX IF NOT EXISTS payments_one_live_per_month ON payments (member_id, month) WHERE status IN ('pending','approved');
CREATE INDEX IF NOT EXISTS payments_status ON payments (status, month);

CREATE TABLE IF NOT EXISTS notifications (
  id          BIGSERIAL PRIMARY KEY,
  member_id   INTEGER NOT NULL REFERENCES members(id),
  kind        TEXT NOT NULL,                     -- approved | rejected | reminder
  title       TEXT NOT NULL,
  body        TEXT NOT NULL,
  created_at  BIGINT NOT NULL,
  read_at     BIGINT
);
CREATE INDEX IF NOT EXISTS notifications_member ON notifications (member_id, created_at DESC);

CREATE TABLE IF NOT EXISTS announcements (
  id          SERIAL PRIMARY KEY,
  title       TEXT NOT NULL,
  body        TEXT NOT NULL,
  created_by  INTEGER REFERENCES members(id),
  created_at  BIGINT NOT NULL,
  hidden      BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS settings (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS login_failures (
  phone  TEXT NOT NULL,
  at     BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS login_failures_phone ON login_failures (phone, at);

CREATE TABLE IF NOT EXISTS admin_actions (
  id         BIGSERIAL PRIMARY KEY,
  admin_id   INTEGER REFERENCES members(id),
  action     TEXT NOT NULL,
  target     TEXT,
  detail     TEXT,
  at         BIGINT NOT NULL
);

-- 2026-12-30: optional email (admins, the founder)
ALTER TABLE members ADD COLUMN IF NOT EXISTS email TEXT;

INSERT INTO settings (key, value) VALUES
  ('due_day', '28'), ('loan_min_months', '6'), ('help_whatsapp', '2348131500655'),
  ('bank_name', ''), ('account_name', ''), ('account_number', '')
ON CONFLICT (key) DO NOTHING;

-- 2026-12-30: registration through the public form, more member details, shares in units.
ALTER TABLE members ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS street_address TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS nok_name TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS nok_relationship TEXT;          -- Mother | Daughter | Sister
ALTER TABLE members ADD COLUMN IF NOT EXISTS id_type TEXT;                   -- National ID (NIN) | International passport | ...
ALTER TABLE members ADD COLUMN IF NOT EXISTS id_number TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS id_file_id BIGINT REFERENCES files(id);
ALTER TABLE members ADD COLUMN IF NOT EXISTS share_units INTEGER NOT NULL DEFAULT 1;   -- units she chose (₦10,000 each by default)
ALTER TABLE members ADD COLUMN IF NOT EXISTS joined_on DATE;                -- the 6-month shares window starts here
UPDATE members SET joined_on = to_timestamp(created_at / 1000)::date WHERE joined_on IS NULL;
ALTER TABLE members ADD COLUMN IF NOT EXISTS constitution_accepted_at BIGINT;

-- A person who filled the public form. Becomes a member when an admin confirms the registration fee was paid.
CREATE TABLE IF NOT EXISTS registrations (
  id                    BIGSERIAL PRIMARY KEY,
  full_name             TEXT NOT NULL,
  phone                 TEXT NOT NULL,
  email                 TEXT,
  dob                   DATE NOT NULL,
  city                  TEXT NOT NULL,
  country               TEXT NOT NULL,
  street_address        TEXT NOT NULL,
  nok_name              TEXT NOT NULL,
  nok_relationship      TEXT NOT NULL,
  id_type               TEXT NOT NULL,
  id_number             TEXT NOT NULL,
  id_file_id            BIGINT REFERENCES files(id),
  photo_file_id         BIGINT REFERENCES files(id),
  business_type         TEXT,
  plan_id               INTEGER REFERENCES plans(id),     -- a plan she chose, or
  requested_kobo        BIGINT,                           -- what she can afford a month (the admin makes a plan for it)
  share_units           INTEGER NOT NULL DEFAULT 1,
  constitution_accepted_at BIGINT NOT NULL,
  status                TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','declined')),
  decline_reason        TEXT,
  member_id             INTEGER REFERENCES members(id),
  created_at            BIGINT NOT NULL,
  decided_at            BIGINT,
  decided_by            INTEGER REFERENCES members(id),
  source                TEXT NOT NULL DEFAULT 'web'
);
ALTER TABLE registrations ADD COLUMN IF NOT EXISTS token TEXT UNIQUE;   -- private link to her payment page (/join/done/<token>)
CREATE UNIQUE INDEX IF NOT EXISTS registrations_one_pending_phone ON registrations (phone) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS registrations_status ON registrations (status, created_at);

-- Shares are paid separately from monthly contributions. method 'savings' = a unit taken from her savings after the
-- 6-month window (it lowers her contributions total).
CREATE TABLE IF NOT EXISTS share_payments (
  id              BIGSERIAL PRIMARY KEY,
  member_id       INTEGER NOT NULL REFERENCES members(id),
  units           INTEGER NOT NULL CHECK (units > 0),
  amount_kobo     BIGINT NOT NULL CHECK (amount_kobo > 0),
  paid_on         DATE NOT NULL,
  method          TEXT NOT NULL CHECK (method IN ('transfer','cash','savings')),
  status          TEXT NOT NULL CHECK (status IN ('pending','approved','rejected')),
  receipt_file_id BIGINT REFERENCES files(id),
  receipt_no      TEXT UNIQUE,
  reject_reason   TEXT,
  created_at      BIGINT NOT NULL,
  decided_at      BIGINT,
  decided_by      INTEGER REFERENCES members(id),
  source          TEXT NOT NULL DEFAULT 'web'
);
CREATE UNIQUE INDEX IF NOT EXISTS share_payments_one_pending ON share_payments (member_id) WHERE status = 'pending';

-- Registration fee and its account (founder, 2026-12-30). Only filled when missing: admins change them in Settings.
INSERT INTO settings (key, value) VALUES
  ('reg_fee_kobo', '200000'), ('reg_bank_name', 'Moniepoint MFB'), ('reg_account_name', 'Strong Women Network'),
  ('reg_account_number', '6846506767'), ('share_unit_kobo', '1000000'), ('share_months', '6')
ON CONFLICT (key) DO NOTHING;
