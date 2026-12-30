# Architecture

Next.js 14 (App Router, TypeScript, Tailwind) on Vercel · Postgres (Neon) via `pg` · server actions for every form ·
signed httpOnly cookie session (`jose`, 30 days) · `bcryptjs` for PINs · `exceljs` for the Excel export.

## Pages

| Path | Who | What |
|---|---|---|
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
