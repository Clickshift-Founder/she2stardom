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
