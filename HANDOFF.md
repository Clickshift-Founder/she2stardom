# Handoff

**Last updated:** 2026-12-29 · `main`

## State
Phase 1 is built and tested locally (not deployed). Tests: `npm test` 6/6; type check and production build clean.
An end-to-end browser run at 390 px against a temporary Postgres passed every step:
- wrong date of birth refused; first sign-in → welcome → weak PIN refused → dashboard
- wrong amount refused; receipt upload → Pending; second upload blocked
- admin rejects with a reason → the member sees the reason → she re-uploads → admin approves → Paid, total and "1 month in a row"
- cash payment, add member (S2S-004), settings, announcement, in-app reminders, Excel export (200, .xlsx)
- a member is kept out of /admin and the export (403); Reset PIN signs her out; admin PIN sign-in works; lockout after 5 tries

Dashboard shows **GET A LOAN · Coming soon** (disabled) under the pay button, waiting for the founder's loan rules.

## Data received
`DOB.xlsx` (kept in the founder's Downloads, never in git): 10 members, name + date of birth, no phones. Emmanuel (2026-12-30): import
them with stand-in numbers (`--fake-phones`: 0700 000 0001…0010); admins replace them in Members → Edit ("Real number needed").
Main admin: the cooperative's founder, created with `scripts/make-admin.mjs` (her details are not kept in this repo).
Test account (admin): phone 0700 000 1999, date of birth 1 Jan 2000 (`scripts/add-test-account.mjs`); deactivate before launch.
Plans: waiting for the founder to confirm whether there are plans; today the admin assigns a plan to each member.
Vercel runs `vercel-build` = migrate + build, so every deploy applies `db/schema.sql` (needs DATABASE_URL in Vercel).

## 2026-12-30 redesign
New look (plum/berry/rose/gold, serif headings, icons), phone tab bar, installable app with an "Install the app" card (Android and iPhone),
offline page, admin console with sidebar/drawer, collections chart, attention panel, activity log, member search and filters.
Checked at 390 px and 1440 px against a test database; build clean.

## 2026-12-30 registration and shares
Public landing at `/`, registration form, fee page with WhatsApp receipt and Talk to a person, admin Registrations page, extra member
details (address, next of kin, ID, shares) on the form and on Add/Edit member, shares card on the dashboard + `/shares` payment,
share receipts in Receipts, take-a-unit-from-savings button, settings for fee/account/shares/constitution, Excel export updated,
tracking from January 2027. Fixed the member search (its SQL placeholders were broken). End-to-end test passed on a test database.
The migration runs on the next Vercel deploy (`vercel-build`); it fills the ₦2,000 fee and Moniepoint account only if not set.

Sign-in (2026-12-30): a number not found offers Register to join and Speak to the admin on WhatsApp (message names the number typed); a pending registration or a deactivated account says so.

## 2026-12-31 domain

- **www.she2stardom.org is the app's address** (bought on Cloudflare; DNS records grey-cloud, Vercel issues the certificate). she2stardom.org and she2stardom.vercel.app forward to it with a 308 (`src/middleware.ts`, `src/lib/site.ts`); preview deployments are not forwarded.
- WhatsApp texts (welcome after registration, receipt rejected, reminders) now carry the link; `metadataBase` + Open Graph use it.
- Anyone who installed the app from the vercel.app address should remove it and add it again from www.she2stardom.org, and sign in once more (the sign-in cookie belongs to the old address).

## Next
1. Get phone numbers (and plans) for the members; add a "Phone number" column to the sheet; import with `--apply`.
2. Create the Neon database and Vercel project; set `DATABASE_URL` and `SESSION_SECRET`; `npm run migrate`.
3. `node scripts/make-admin.mjs <admin phone> --name "…" --dob YYYY-MM-DD`; admin sets plans, bank account and due day in the app.
4. Test on a real phone; then members sign in.

## Open questions for the founder
Plan amounts and names · bank account · due day (default 28) · who the admins are · insurance status wording · whether a
member may pay for a missed earlier month herself (today: only the current month; the admin records others as cash).

- 2026-12-30: no logo. The cooperative has none and wants the name only on the platform; the star mark was removed. App icons show "She2 Stardom" (favicon "S2S").
