import 'server-only';
import { q, one } from './db';
import { trackingMonth, lagosDate, addMonths, START_MONTH, START_DATE, consecutiveMonths, monthStatus, dueDate, sharesStatus, type MonthStatus } from './core';
import { getSettings } from './settings';

export type PaymentRow = { id: number; month: string; amount_kobo: string; paid_on: string; method: string; status: string; receipt_no: string | null; reject_reason: string | null; created_at: string };

export async function memberDashboard(memberId: number) {
  const s = await getSettings();
  const month = trackingMonth();
  const m = await one<{ member_no: string; full_name: string; phone: string; shares_bought: boolean; share_units: number; joined_on: string; insurance_status: string; business_type: string | null; photo_file_id: string | null; joined_month: string; plan_name: string | null; plan_kobo: string | null }>(
    `SELECT m.member_no, m.full_name, m.phone, m.shares_bought, m.share_units, to_char(m.joined_on, 'YYYY-MM-DD') AS joined_on, m.insurance_status, m.business_type, m.photo_file_id, m.joined_month, p.name AS plan_name, p.amount_kobo AS plan_kobo
       FROM members m LEFT JOIN plans p ON p.id = m.plan_id WHERE m.id = $1`, [memberId]);
  const payments = await q<PaymentRow>(
    `SELECT id, month, amount_kobo, to_char(paid_on, 'YYYY-MM-DD') AS paid_on, method, status, receipt_no, reject_reason, created_at
       FROM payments WHERE member_id = $1 ORDER BY month DESC, created_at DESC`, [memberId]);
  const approved = payments.filter((p) => p.status === 'approved');
  const sh = await memberShares(memberId, s, m?.share_units ?? 1, m?.joined_on || lagosDate(), m?.shares_bought);
  const total = approved.reduce((a, p) => a + Number(p.amount_kobo), 0) - sh.fromSavingsKobo;
  const status: MonthStatus = monthStatus(payments, month);
  const lastRejected = status === 'unpaid' ? payments.find((p) => p.month === month && p.status === 'rejected') ?? null : null;
  const streak = consecutiveMonths(approved.map((p) => p.month), month);
  const next = status === 'paid' ? dueDate(addMonths(month, 1), s.due_day) : dueDate(month, s.due_day);
  const announcements = await q<{ id: number; title: string; body: string; created_at: string }>(
    'SELECT id, title, body, created_at FROM announcements WHERE NOT hidden ORDER BY created_at DESC LIMIT 5');
  const messages = await q<{ id: number; kind: string; title: string; body: string; created_at: string; read_at: string | null }>(
    'SELECT id, kind, title, body, created_at, read_at FROM notifications WHERE member_id = $1 ORDER BY created_at DESC LIMIT 10', [memberId]);
  return { s, month, m: m!, payments, total, shares: sh, status, lastRejected, streak, next, // never "Overdue" in the month she joined (she may have joined after the due day)
    overdue: status !== 'paid' && month !== m!.joined_month && next < new Date().toISOString().slice(0, 10),
    eligible: streak >= s.loan_min_months, announcements, messages };
}

/** Every active member with her status for a month (admin overview, reminders). */
export async function monthBoard(month: string) {
  return q<{ id: number; member_no: string; full_name: string; phone: string; plan_kobo: string | null; status: MonthStatus }>(
    `SELECT m.id, m.member_no, m.full_name, m.phone, p.amount_kobo AS plan_kobo,
            CASE WHEN EXISTS (SELECT 1 FROM payments x WHERE x.member_id = m.id AND x.month = $1 AND x.status = 'approved') THEN 'paid'
                 WHEN EXISTS (SELECT 1 FROM payments x WHERE x.member_id = m.id AND x.month = $1 AND x.status = 'pending') THEN 'pending'
                 ELSE 'unpaid' END AS status
       FROM members m LEFT JOIN plans p ON p.id = m.plan_id
      WHERE m.active ORDER BY m.member_no`, [month]);
}

export async function totals(month: string) {
  const r = await one<{ month_kobo: string; all_kobo: string; pending: string; regs: string }>(
    `SELECT COALESCE(SUM(amount_kobo) FILTER (WHERE status = 'approved' AND month = $1), 0) AS month_kobo,
            COALESCE(SUM(amount_kobo) FILTER (WHERE status = 'approved'), 0) AS all_kobo,
            COUNT(*) FILTER (WHERE status = 'pending') + (SELECT COUNT(*) FROM share_payments WHERE status = 'pending') AS pending,
            (SELECT COUNT(*) FROM registrations WHERE status = 'pending') AS regs
       FROM payments`, [month]);
  return { month: Number(r?.month_kobo || 0), all: Number(r?.all_kobo || 0), pending: Number(r?.pending || 0), registrations: Number(r?.regs || 0) };
}

export async function logAdmin(adminId: number, action: string, target: string | null, detail?: string) {
  await q('INSERT INTO admin_actions (admin_id, action, target, detail, at) VALUES ($1,$2,$3,$4,$5)', [adminId, action, target, detail ?? null, Date.now()]);
}

/** Admin overview: approved collections per month for the last `n` months (oldest first), and recent admin activity. */
export async function collectionsByMonth(endMonth: string, n = 6) {
  // n months ending at endMonth, but starting no earlier than START_MONTH (the first months then show what is ahead)
  let first = addMonths(endMonth, -(n - 1));
  if (first < START_MONTH) first = START_MONTH;
  const months = Array.from({ length: n }, (_, i) => addMonths(first, i));
  const rows = await q<{ month: string; kobo: string; payers: string }>(
    `SELECT month, SUM(amount_kobo) AS kobo, COUNT(DISTINCT member_id) AS payers FROM payments
      WHERE status = 'approved' AND month = ANY($1) GROUP BY month`, [months]);
  const by = new Map(rows.map((r) => [r.month, r]));
  return months.map((m) => ({ month: m, kobo: Number(by.get(m)?.kobo || 0), payers: Number(by.get(m)?.payers || 0) }));
}

export async function recentActivity(limit = 8) {
  return q<{ id: string; action: string; target: string | null; detail: string | null; at: string; admin: string | null }>(
    `SELECT a.id, a.action, a.target, a.detail, a.at, m.full_name AS admin FROM admin_actions a LEFT JOIN members m ON m.id = a.admin_id
      ORDER BY a.at DESC LIMIT $1`, [limit]);
}

export async function attention() {
  const s = await getSettings();
  const extra = await one<{ regs: string; share_receipts: string; past_deadline: string }>(
    `SELECT (SELECT COUNT(*) FROM registrations WHERE status='pending') AS regs,
            (SELECT COUNT(*) FROM share_payments WHERE status='pending') AS share_receipts,
            (SELECT COUNT(*) FROM members m WHERE m.active AND NOT m.shares_bought AND m.joined_on IS NOT NULL
               AND (GREATEST(m.joined_on, DATE '2027-01-01') + make_interval(months => $1)) < (now() AT TIME ZONE 'Africa/Lagos')::date
               AND NOT EXISTS (SELECT 1 FROM share_payments x WHERE x.member_id = m.id AND x.status = 'approved')) AS past_deadline`, [s.share_months]);
  const r = await one<{ placeholders: string; no_plan: string; never_signed: string }>(
    `SELECT COUNT(*) FILTER (WHERE phone LIKE '2347000000%') AS placeholders,
            COUNT(*) FILTER (WHERE plan_id IS NULL) AS no_plan,
            COUNT(*) FILTER (WHERE pin_hash IS NULL) AS never_signed
       FROM members WHERE active`);
  return { placeholders: Number(r?.placeholders || 0), noPlan: Number(r?.no_plan || 0), neverSigned: Number(r?.never_signed || 0),
    registrations: Number(extra?.regs || 0), shareReceipts: Number(extra?.share_receipts || 0), pastDeadline: Number(extra?.past_deadline || 0) };
}

export type SharePaymentRow = { id: number; units: number; amount_kobo: string; paid_on: string; method: string; status: string; receipt_no: string | null; reject_reason: string | null };

/** Her shares: what she chose, what is paid (approved), what is pending, and the 6-month window. */
export async function memberShares(memberId: number, s: Awaited<ReturnType<typeof getSettings>>, units: number, joinedOn: string, legacyBought = false) {
  const rows = await q<SharePaymentRow>(
    `SELECT id, units, amount_kobo, to_char(paid_on,'YYYY-MM-DD') AS paid_on, method, status, receipt_no, reject_reason
       FROM share_payments WHERE member_id = $1 ORDER BY created_at DESC`, [memberId]);
  const ok = rows.filter((r) => r.status === 'approved');
  // members imported with "shares bought" before the app count as one unit until a payment is recorded
  const paidUnits = Math.max(ok.reduce((a, r) => a + r.units, 0), legacyBought ? 1 : 0);
  const fromSavingsKobo = ok.filter((r) => r.method === 'savings').reduce((a, r) => a + Number(r.amount_kobo), 0);
  const st = sharesStatus({ units, unitKobo: s.share_unit_kobo, paidUnits, joinedOn: joinedOn < START_DATE ? START_DATE : joinedOn, months: s.share_months, today: lagosDate() });
  return { ...st, unitKobo: s.share_unit_kobo, rows, pending: rows.find((r) => r.status === 'pending') ?? null, fromSavingsKobo,
    lastRejected: rows[0]?.status === 'rejected' ? rows[0] : null };
}

/** Savings total for a member: approved contributions minus any share unit taken from savings. */
export async function savingsTotal(memberId: number, c?: import('pg').PoolClient) {
  const sql = `SELECT (SELECT COALESCE(SUM(amount_kobo),0) FROM payments WHERE member_id=$1 AND status='approved')
     - (SELECT COALESCE(SUM(amount_kobo),0) FROM share_payments WHERE member_id=$1 AND status='approved' AND method='savings') AS t`;
  const rows = c ? (await c.query(sql, [memberId])).rows : await q<{ t: string }>(sql, [memberId]);
  return Number(rows[0].t);
}
