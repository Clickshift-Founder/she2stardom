# Roadmap

## Phase 1: built (2026-12-29)
- [x] Sign-in with phone + date of birth (first time) then phone + PIN; name confirmation; lockout after 5 failures
- [x] Member dashboard, payment history, progress to loan eligibility, benefits, announcements, WhatsApp help, profile
- [x] Fixed monthly plans; manual payment with receipt upload (compressed), Pending Confirmation, one per month
- [x] Admin: members (add, edit, deactivate, reset PIN, plan, shares, insurance, admin role), month board and totals,
      pending receipts approve/reject with reason, cash payments, reminders (in-app + WhatsApp), announcements, plans,
      settings, Excel export; audit log of admin actions
- [x] Notifications on approval (amount, month, new total) and rejection (reason), in the app + WhatsApp button for the admin

## Before launch (needs the founder)
- [ ] Phone numbers for the first members (the sheet received has names and dates of birth only), and their plans
- [ ] Plan names and amounts; cooperative bank account; payment due day
- [ ] Who the admins are (phone + date of birth)
- [ ] Neon database + Vercel project + domain; set `DATABASE_URL` and `SESSION_SECRET`
- [ ] Test on a real low-end Android phone with a screen reader (TalkBack)

## Phase 2: Loans (planned, not built)
The dashboard already shows a disabled **GET A LOAN · Coming soon** button (founder's request, 2026-12-29); replace it with the real flow.
Members can request a loan once eligible (`loan_min_months` months in a row, default 6), naming referees from other members.
- `loans` table: member, amount_kobo, purpose, tenor_months, status (requested → referees_confirmed → approved | rejected → disbursed → repaid),
  decided_by, reason, created_at, `source`.
- `loan_referees` table: loan_id, referee member_id, status (asked | accepted | declined), responded_at.
- Member: **Request a loan** (only when eligible; one open request at a time), amount within a cap the admin sets, purpose,
  choose referees from a searchable list of active members (not herself; a referee must be in good standing; minimum number of
  referees is a setting).
- Referee: sees "X asked you to be her referee" on her dashboard with Accept / Decline.
- Admin: loan requests list with the member's contribution record and referees' answers; **Accept** or **Reject with reason**;
  record disbursement; repayment schedule and recording (manual first, like contributions); overdue view.
- Notifications to the member and referees at each step (in-app + WhatsApp button), as for contributions.
- Rules to agree with the founder: loan cap (e.g. a multiple of total contributions), interest, tenor, referee count,
  what happens when a borrower defaults (referee obligations).

## Later
- [ ] SMS or WhatsApp OTP as an alternative to date of birth (if the founder wants it)
- [ ] Online payment (Paystack / Flutterwave) with automatic confirmation by webhook
- [ ] Automatic reminders a few days before the due day (cron)
- [ ] Shares purchase flow and records; health insurance (HMO) enrolment tracking
- [ ] Business training sessions: schedule, attendance
- [ ] Move receipt files to object storage if volume grows
- [ ] Yoruba / Hausa / Igbo / Pidgin interface text
