import 'server-only';
import { q, one } from './db';
import { lagosMonth, addMonths, consecutiveMonths, monthStatus, dueDate, type MonthStatus } from './core';
import { getSettings } from './settings';

export type PaymentRow = { id: number; month: string; amount_kobo: string; paid_on: string; method: string; status: string; receipt_no: string | null; reject_reason: string | null; created_at: string };

export async function memberDashboard(memberId: number) {
  const s = await getSettings();
  const month = lagosMonth();
  const m = await one<{ member_no: string; full_name: string; phone: string; shares_bought: boolean; insurance_status: string; business_type: string | null; photo_file_id: string | null; joined_month: string; plan_name: string | null; plan_kobo: string | null }>(
    `SELECT m.member_no, m.full_name, m.phone, m.shares_bought, m.insurance_status, m.business_type, m.photo_file_id, m.joined_month, p.name AS plan_name, p.amount_kobo AS plan_kobo
       FROM members m LEFT JOIN plans p ON p.id = m.plan_id WHERE m.id = $1`, [memberId]);
  const payments = await q<PaymentRow>(
    `SELECT id, month, amount_kobo, to_char(paid_on, 'YYYY-MM-DD') AS paid_on, method, status, receipt_no, reject_reason, created_at
       FROM payments WHERE member_id = $1 ORDER BY month DESC, created_at DESC`, [memberId]);
  const approved = payments.filter((p) => p.status === 'approved');
  const total = approved.reduce((a, p) => a + Number(p.amount_kobo), 0);
  const status: MonthStatus = monthStatus(payments, month);
  const lastRejected = status === 'unpaid' ? payments.find((p) => p.month === month && p.status === 'rejected') ?? null : null;
  const streak = consecutiveMonths(approved.map((p) => p.month), month);
  const next = status === 'paid' ? dueDate(addMonths(month, 1), s.due_day) : dueDate(month, s.due_day);
  const announcements = await q<{ id: number; title: string; body: string; created_at: string }>(
    'SELECT id, title, body, created_at FROM announcements WHERE NOT hidden ORDER BY created_at DESC LIMIT 5');
  const messages = await q<{ id: number; kind: string; title: string; body: string; created_at: string; read_at: string | null }>(
    'SELECT id, kind, title, body, created_at, read_at FROM notifications WHERE member_id = $1 ORDER BY created_at DESC LIMIT 10', [memberId]);
  return { s, month, m: m!, payments, total, status, lastRejected, streak, next, // never "Overdue" in the month she joined (she may have joined after the due day)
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
  const r = await one<{ month_kobo: string; all_kobo: string; pending: string }>(
    `SELECT COALESCE(SUM(amount_kobo) FILTER (WHERE status = 'approved' AND month = $1), 0) AS month_kobo,
            COALESCE(SUM(amount_kobo) FILTER (WHERE status = 'approved'), 0) AS all_kobo,
            COUNT(*) FILTER (WHERE status = 'pending') AS pending
       FROM payments`, [month]);
  return { month: Number(r?.month_kobo || 0), all: Number(r?.all_kobo || 0), pending: Number(r?.pending || 0) };
}

export async function logAdmin(adminId: number, action: string, target: string | null, detail?: string) {
  await q('INSERT INTO admin_actions (admin_id, action, target, detail, at) VALUES ($1,$2,$3,$4,$5)', [adminId, action, target, detail ?? null, Date.now()]);
}
