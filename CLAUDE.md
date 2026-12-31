# She2Stardom Cooperative — Project Context

> Read in this order at the start of a session: **this file** (rules and why) → `ARCHITECTURE.md` (the map; update it in the
> same commit as any new page, table, script or route) → `ROADMAP.md` (what's next) → `HANDOFF.md` (current state; update
> it at the end of every session).

## What this is

A members' web app for **She2Stardom Cooperative**, run by **Strong Women Network (SWN)**: "By Women, For Women. Savings.
Business Trainings. Loans. Health Insurance. Sisterhood." Members (women entrepreneurs, many on low-end Android phones and
mobile data) see their contributions and pay their fixed monthly plan; admins confirm payments and manage members.
Built by Emmanuel Ohanwe (ClickShift) for the cooperative's founder.

## Decisions (and why)

- **The address is www.she2stardom.org (2026-12-31). Never change it:** installed apps and their sign-in belong to that address. Old addresses forward to it in `src/middleware.ts`.

- **Sign-in = phone number + date of birth the first time, then phone + 4-digit PIN.** The founder's brief said phone + OTP or
  PIN; Emmanuel decided (2026-12-29) to use the date of birth instead of an OTP: no SMS cost, no SMS provider, and every member's
  date of birth is already on file. Phone alone never signs anyone in. After the PIN exists, the date of birth stops working
  for sign-in; an admin's **Reset PIN** brings back the date-of-birth step. 5 failures per phone in 15 minutes locks that phone
  for 15 minutes (`login_failures`). Weak PINs (1111, 1234, 4321) are refused.
  *Known trade-off:* someone who knows a member's phone and birthday could sign in before she creates her PIN. Get members
  signed in early; an SMS/WhatsApp OTP is on the roadmap if this becomes a concern.
- **A member cannot change her phone number**; only an admin can (Members → Edit). She may correct her name on first login.
- **Fixed plans.** Each member is on one plan; the receipt amount must equal the plan amount (`pay/actions.ts`).
- **Payments are manual in phase 1** (no Paystack/Flutterwave): she transfers, uploads a receipt, an admin checks the bank
  account and approves. **Only approval** makes a month Paid and adds to her total.
- **One live payment per member per month** is enforced by the database (`payments_one_live_per_month` partial unique index):
  no second upload while one is pending, none after approval; a rejected one doesn't count, so she can re-upload.
- **Receipts are compressed in the phone** (max 1400 px JPEG) before upload; PDFs up to 3 MB. The server checks the real
  type from the file's bytes (`sniffMime`), never the file name. Files are stored in Postgres (`files`) and served only to
  the uploader or an admin (`/api/files/[id]`).
- **Notifications are in-app** (shown at the top of her dashboard) plus **one-tap WhatsApp messages** for the admin
  (`wa.me` links with the text ready). No paid SMS/WhatsApp API in phase 1.
- **Admins are members with `role = 'admin'`.** The first admin is created with `scripts/make-admin.mjs`; after that,
  admins promote others in Members → Edit. Every admin action is written to `admin_actions`.
- **Tracking starts January 2027 (founder, 2026-12-30):** `START_MONTH` in core.ts; use `trackingMonth()`, never `lagosMonth()`, for "this month".
- **Two ways to become a member (founder, 2026-12-30):** the admin adds her, or she fills the form at `/` → `/join`, pays the registration fee, sends the receipt on WhatsApp, and an admin confirms on Registrations. Nobody signs in before confirmation.
- **Every member must buy shares (founder, 2026-12-30):** ₦10,000 a unit, she chooses how many; at least one within 6 months of joining earns the share-capital bonus; after that no bonus and one unit is taken from her savings (an admin presses the button; never automatic).
- **Months are Lagos months** (`lagosMonth()`), stored as `YYYY-MM`. Loan eligibility = the setting `loan_min_months`
  (default 6) months in a row with an approved payment (`consecutiveMonths`).

## Conventions

- **Time:** BIGINT epoch milliseconds (`Date.now()`), never `TIMESTAMP`. Calendar dates (birth date, date paid) are `DATE`.
- **Money:** BIGINT **kobo** (₦1 = 100). Convert only for display (`naira()`) and input (`parseNaira()`).
- **`source` column** on rows a person creates: `import` / `admin` / `web`.
- **Pure rules live in `src/lib/core.ts`** and are tested in `tests/core.test.ts` (`npm test`, Node's own test runner).
  Add a test when you add a rule.
- **Database changes go in `db/schema.sql`**, written so it can run again safely (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`).
  Apply with `npm run migrate`. Never edit data by hand in a console; write a script in `scripts/`.
- **Personal data never goes in git.** Member sheets (names, phones, dates of birth) stay outside the repo; `.gitignore`
  blocks `*.xlsx`, `*.csv` and `private/`. Import with `scripts/import-members.mjs <path>` (dry run first).
  Never log a phone number, date of birth or PIN.
- **Accessibility is a requirement, not polish** (founder brief): base text ~19 px, high contrast (purple `#4A1268` on white;
  gold `#C8962E` is decoration only, never text on white), every button has words, real `<label>`s, `role="alert"` on errors,
  44 px+ tap targets, works at 390 px wide first.
- **Secrets** only in `.env.local` / Vercel env: `DATABASE_URL`, `SESSION_SECRET` (32+ chars). Nothing secret behind
  `NEXT_PUBLIC_`.

## Working rules

- Verify before asserting; run `npm test`, `npm run typecheck` and `npm run build` before pushing.
- One change per commit where possible; behaviour changes are agreed with Emmanuel first.
- The brand comes from the cooperative's flyer: deep purple + gold, "She2Stardom Cooperative", SWN's contact line.
