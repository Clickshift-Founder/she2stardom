# Architecture

Next.js 14 (App Router, TypeScript, Tailwind) on Vercel · Postgres (Neon) via `pg` · server actions for every form ·
signed httpOnly cookie session (`jose`, 30 days) · `bcryptjs` for PINs · `exceljs` for the Excel export.

## Pages

| Path | Who | What |
|---|---|---|
| `/` | anyone (signed in → `/dashboard`) | about the cooperative: benefits, plans, shares rule, how to join, constitution link, Join button |
| `/join` | anyone | registration form (`join/JoinForm.tsx`, `join/actions.ts submitRegistration`) → `registrations` row |
| `/join/done/[token]` | holder of the private link | registration fee + account, REG reference, Send receipt on WhatsApp, Talk to a person; shows confirmed/declined later |
| `/shares` | member | pay for share units: account details + receipt upload → `share_payments` pending |
| `/admin/registrations` | admin | pending registrations with photo and ID; choose plan, Confirm (creates the member) or Decline with reason |
| `/login` | anyone | phone → PIN, or date of birth if she has no PIN yet (`login/actions.ts loginStep`) |
| `/welcome` | signed in, no PIN or name unconfirmed | confirm name spelling + create PIN |
| `/dashboard` | member | header, welcome + Member ID, 5 boxes (total, shares, this month, plan, next due), PAY THIS MONTH, new messages, history, progress to loan eligibility, benefits, announcements, WhatsApp help |
| `/pay` | member | bank details + Copy, plan amount, narration = Member ID; I HAVE PAID form (amount, date, receipt) → Pending |
| `/profile` | member | name, Member ID, phone (read-only), business type, optional photo |
| `/admin` | admin | month board (Paid / Pending / Not paid), collected this month and overall; previous months |
| `/admin/receipts` | admin | pending receipts with image/PDF, Approve / Reject with reason; recently decided + WhatsApp buttons |
| `/admin/members` | admin | list, add member (name, phone, DOB, plan); `/admin/members/[id]`: edit, plan, shares, insurance, role, reset PIN, deactivate, her payments |
| `/admin/cash` | admin | record a cash payment for any of the last 12 months (approved at once) |
| `/admin/reminders` | admin | who hasn't paid this month; in-app reminder to all; WhatsApp reminder per member |
| `/admin/announcements` | admin | post / remove |
| `/admin/plans` | admin | add / edit / retire monthly plans |
| `/admin/settings` | admin | bank account, due day, months for loan eligibility, admin WhatsApp number |
| `/admin/export` | admin | `.xlsx` with Members and Payments sheets |
| `/api/files/[id]` | owner or admin | serves a receipt or photo |
| `/logout` (POST) | anyone | clears the cookie |

## Code map

- `src/lib/core.ts`: pure rules (phones, Lagos months, due dates, streak, money, ids, file sniffing, WhatsApp links). Tested.
- `src/lib/db.ts`: pool, `q`, `one`, `tx`. `src/lib/auth.ts`: session cookie, `currentMember`, `requireMember`, `requireAdmin`.
- `src/lib/data.ts`: `memberDashboard`, `monthBoard`, `totals`, `logAdmin`. `src/lib/settings.ts`. `src/lib/upload.ts`: `storeFile`.
- `src/app/admin/actions.ts`: every admin write (members, receipts, cash, reminders, announcements, plans, settings).
- `src/components/`: `Brand`/`Shell`, `MemberNav`, `DobFields` (+ `readDob`), `CopyButton`, `Submit`, `Flash`, `compress.ts`.

## Registration, shares, start month (2026-12-30)
- Two ways in: admin adds a member, or the public form → admin confirms the registration fee → `approveRegistration` copies every detail into `members` (source `form`), gives the files to her, notifies her.
- Member details added: city, country, street address, next of kin + relationship (Mother/Daughter/Sister), ID type/number/photo, share units, joined_on, constitution_accepted_at.
- Shares: unit price `share_unit_kobo` (default ₦10,000), window `share_months` (default 6) from max(joined_on, 2027-01-01). `sharesStatus()` in core; `memberShares()` / `savingsTotal()` in data. Admin: approve/reject share receipts (Receipts page), record cash shares, take 1 unit from savings (member page; method `savings` lowers her total).
- Settings: registration fee + account (defaults: ₦2,000, Strong Women Network, Moniepoint MFB), share unit, share months, constitution link.
- `START_MONTH = '2027-01'` (core): `trackingMonth()` replaces the current month everywhere; nothing before January 2027 is due, shown in the chart or selectable.

## Tables (`db/schema.sql`)

`plans` · `members` (member_no S2S-001, phone 234…, dob, pin_hash, session_version, role, active, plan_id, shares_bought,
insurance_status, business_type, photo_file_id, name_confirmed, joined_month) · `payments` (month YYYY-MM, amount_kobo,
paid_on, method transfer|cash, status pending|approved|rejected, receipt_file_id, receipt_no, reject_reason, decided_by) ·
`files` · `notifications` · `announcements` · `settings` (key/value) · `login_failures` · `admin_actions`.

## Scripts

- `npm run migrate`: apply the schema (safe to re-run).
- `node scripts/import-members.mjs <sheet.xlsx> [--apply]`: import members (name, phone, date of birth, optional plan).
- `node scripts/make-admin.mjs <phone> [--name … --dob YYYY-MM-DD --email …]`: make or create an admin.
- `node scripts/import-members.mjs <sheet> --fake-phones --apply`: rows without a phone get stand-ins 0700 000 0001… (`isPlaceholderPhone`).
- `node scripts/add-test-account.mjs`: test admin (0700 000 1999 / 1 Jan 2000); re-run resets its PIN.
- `npm run vercel-build` (what Vercel runs): migrate, then build.
- `src/app/error.tsx`: friendly error page instead of a blank one.
- `npm test`: core rules. `npm run typecheck`. `npm run build`.

## Design and installable app (2026-12-30)
- Palette in `tailwind.config.ts`: plum, berry, rose, blush, lilac, cream, gold; fonts Plus Jakarta Sans + DM Serif Display (`layout.tsx`).
  Shared classes in `globals.css` (btn-*, card, input, pill-*, alert-*, hero-bg, soft-bg). Tables become stacked cards under 640 px (`td data-label`).
- Member pages: `AppShell` (sticky top bar + `BottomNav` tab bar on phones). Sign-in / welcome: `PublicShell` (hero + card).
- Admin: `AdminChrome` in `components/AdminNav.tsx`: fixed sidebar (lg+), top bar + slide-out drawer on phones.
  Overview: KPI row, `CollectionsChart` (6 months, `collectionsByMonth`), Needs your attention (`attention()`), Recent activity (`recentActivity()`).
  Members: search (name, ID, phone) and filter chips (?f=phone|plan|signin).
- Admins sign in on the same /login page; the Admin button (member pages) and /admin open the console.
- PWA: `app/manifest.ts`, `public/sw.js` (pages always from the network, offline page `public/offline.html`; static files cached),
  icons in `public/icons` (192, 512, maskable, apple-touch; the name only, no logo: founder 2026-12-30). `InstallApp` card: Android install prompt; iPhone Share → Add to Home Screen steps;
  hidden when installed or snoozed for 14 days. Bump `VERSION` in sw.js when the offline page or cached icons change.
