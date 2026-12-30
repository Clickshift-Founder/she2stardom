'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { q, one, tx } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { normalisePhone, parseNaira, validDate, lagosMonth, lagosDate, memberNo, receiptNo, naira, monthLabel } from '@/lib/core';
import { readDob } from '@/components/DobFields';
import { logAdmin } from '@/lib/data';

const back = (path: string, msg: string, err = false): never => redirect(`${path}${path.includes('?') ? '&' : '?'}${err ? 'err' : 'msg'}=${encodeURIComponent(msg)}`);
const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const INSURANCE = ['Not enrolled', 'Pending', 'Active', 'Expired'];
/** '' → null, a valid address → lower-cased, anything else → false. */
const cleanEmail = (s: string): string | null | false => (!s ? null : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s.toLowerCase().slice(0, 120) : false);

// ── Members ──
export async function addMember(f: FormData) {
  const admin = await requireAdmin();
  const name = str(f, 'full_name').replace(/\s+/g, ' ');
  const phone = normalisePhone(str(f, 'phone'));
  const dob = readDob(f);
  const planId = Number(str(f, 'plan_id')) || null;
  const email = cleanEmail(str(f, 'email'));
  if (email === false) back('/admin/members', 'That email address does not look right.', true);
  if (name.length < 3) back('/admin/members', 'Enter her full name.', true);
  if (!phone) back('/admin/members', 'Enter a valid Nigerian phone number.', true);
  if (!dob) back('/admin/members', 'Enter her date of birth.', true);
  let no = '';
  try {
    await tx(async (c) => {
      await c.query('LOCK TABLE members IN SHARE ROW EXCLUSIVE MODE');
      const n = await c.query(`SELECT COALESCE(MAX(substring(member_no from '[0-9]+$')::int), 0) + 1 AS n FROM members`);
      no = memberNo(n.rows[0].n);
      const now = Date.now();
      await c.query(`INSERT INTO members (member_no, full_name, phone, dob, plan_id, email, joined_month, created_at, updated_at, source) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8,'admin')`,
        [no, name, phone, dob, planId, email || null, lagosMonth(), now]);
    });
  } catch (e) {
    if ((e as { code?: string }).code === '23505') back('/admin/members', 'A member with this phone number already exists.', true);
    throw e;
  }
  await logAdmin(admin.id, 'member.add', no, name);
  revalidatePath('/admin/members');
  back('/admin/members', `${name} added as ${no}. She signs in with her phone number and date of birth, then creates her PIN.`);
}

export async function updateMember(f: FormData) {
  const admin = await requireAdmin();
  const id = Number(str(f, 'id'));
  const path = `/admin/members/${id}`;
  const name = str(f, 'full_name').replace(/\s+/g, ' ');
  const phone = normalisePhone(str(f, 'phone'));
  const dob = readDob(f);
  const ins = str(f, 'insurance_status');
  const role = str(f, 'role') === 'admin' ? 'admin' : 'member';
  const email = cleanEmail(str(f, 'email'));
  if (email === false) back(path, 'That email address does not look right.', true);
  if (name.length < 3 || !phone || !dob || !INSURANCE.includes(ins)) back(path, 'Check the name, phone number, date of birth and insurance status.', true);
  if (id === admin.id && role !== 'admin') back(path, 'You cannot remove your own admin access.', true);
  try {
    await q(`UPDATE members SET full_name=$1, phone=$2, dob=$3, plan_id=$4, shares_bought=$5, insurance_status=$6, business_type=$7, role=$8, email=$9, updated_at=$10 WHERE id=$11`,
      [name, phone, dob, Number(str(f, 'plan_id')) || null, f.get('shares_bought') === 'on', ins, str(f, 'business_type') || null, role, email || null, Date.now(), id]);
  } catch (e) {
    if ((e as { code?: string }).code === '23505') back(path, 'Another member already has this phone number.', true);
    throw e;
  }
  await logAdmin(admin.id, 'member.update', String(id));
  back(path, 'Saved.');
}

export async function setActive(f: FormData) {
  const admin = await requireAdmin();
  const id = Number(str(f, 'id')), active = str(f, 'active') === '1';
  if (id === admin.id) back(`/admin/members/${id}`, 'You cannot deactivate yourself.', true);
  await q('UPDATE members SET active=$1, session_version = session_version + 1, updated_at=$2 WHERE id=$3', [active, Date.now(), id]);
  await logAdmin(admin.id, active ? 'member.activate' : 'member.deactivate', String(id));
  back(`/admin/members/${id}`, active ? 'Member reactivated.' : 'Member deactivated. She can no longer sign in.');
}

export async function resetPin(f: FormData) {
  const admin = await requireAdmin();
  const id = Number(str(f, 'id'));
  await q('UPDATE members SET pin_hash = NULL, session_version = session_version + 1, updated_at=$1 WHERE id=$2', [Date.now(), id]);
  await q('DELETE FROM login_failures WHERE phone = (SELECT phone FROM members WHERE id = $1)', [id]);
  await logAdmin(admin.id, 'member.reset_pin', String(id));
  back(`/admin/members/${id}`, 'PIN reset. She signs in next with her phone number and date of birth, then creates a new PIN.');
}

// ── Receipts ──
async function approveIn(c: import('pg').PoolClient, paymentId: number, adminId: number) {
  const r = await c.query(`UPDATE payments SET status='approved', decided_at=$1, decided_by=$2 WHERE id=$3 AND status='pending' RETURNING member_id, month, amount_kobo`, [Date.now(), adminId, paymentId]);
  if (!r.rows.length) return null;
  const p = r.rows[0];
  const rn = receiptNo(p.month, paymentId);
  await c.query('UPDATE payments SET receipt_no=$1 WHERE id=$2', [rn, paymentId]);
  const t = await c.query(`SELECT COALESCE(SUM(amount_kobo),0) AS t FROM payments WHERE member_id=$1 AND status='approved'`, [p.member_id]);
  await c.query(`INSERT INTO notifications (member_id, kind, title, body, created_at) VALUES ($1,'approved',$2,$3,$4)`,
    [p.member_id, 'Payment confirmed', `We have confirmed ${naira(p.amount_kobo)} for ${monthLabel(p.month)} (receipt ${rn}). Your new total is ${naira(t.rows[0].t)}. Thank you!`, Date.now()]);
  return rn;
}

export async function approveReceipt(f: FormData) {
  const admin = await requireAdmin();
  const id = Number(str(f, 'id'));
  const rn = await tx((c) => approveIn(c, id, admin.id));
  if (!rn) back('/admin/receipts', 'This receipt was already decided.', true);
  await logAdmin(admin.id, 'receipt.approve', String(id), rn!);
  back('/admin/receipts', `Approved. Receipt ${rn}. She has been notified in the app.`);
}

export async function rejectReceipt(f: FormData) {
  const admin = await requireAdmin();
  const id = Number(str(f, 'id'));
  const reason = str(f, 'reason').slice(0, 300);
  if (reason.length < 3) back('/admin/receipts', 'Write a reason so she knows what to fix.', true);
  const p = await one<{ member_id: number; month: string }>(`UPDATE payments SET status='rejected', reject_reason=$1, decided_at=$2, decided_by=$3 WHERE id=$4 AND status='pending' RETURNING member_id, month`, [reason, Date.now(), admin.id, id]);
  if (!p) back('/admin/receipts', 'This receipt was already decided.', true);
  await q(`INSERT INTO notifications (member_id, kind, title, body, created_at) VALUES ($1,'rejected',$2,$3,$4)`,
    [p!.member_id, 'Receipt not accepted', `Your receipt for ${monthLabel(p!.month)} was not accepted: ${reason}. Please upload it again.`, Date.now()]);
  await logAdmin(admin.id, 'receipt.reject', String(id), reason);
  back('/admin/receipts', 'Rejected. She has been told the reason and can upload again.');
}

// ── Cash ──
export async function recordCash(f: FormData) {
  const admin = await requireAdmin();
  const memberId = Number(str(f, 'member_id'));
  const month = str(f, 'month');
  const amount = parseNaira(str(f, 'amount'));
  const paidOn = str(f, 'paid_on');
  if (!memberId || !/^\d{4}-\d{2}$/.test(month) || !amount || !validDate(paidOn) || paidOn > lagosDate()) back('/admin/cash', 'Choose the member and month, and enter the amount and date.', true);
  let rn: string | null = null;
  try {
    rn = await tx(async (c) => {
      const r = await c.query(`INSERT INTO payments (member_id, month, amount_kobo, paid_on, method, status, created_at, source) VALUES ($1,$2,$3,$4,'cash','pending',$5,'admin') RETURNING id`, [memberId, month, amount, paidOn, Date.now()]);
      return approveIn(c, Number(r.rows[0].id), admin.id);
    });
  } catch (e) {
    if ((e as { code?: string }).code === '23505') back('/admin/cash', 'This member already has a paid or pending payment for that month. Decide the pending receipt first.', true);
    throw e;
  }
  await logAdmin(admin.id, 'payment.cash', String(memberId), `${month} ${amount}`);
  back('/admin/cash', `Cash payment recorded. Receipt ${rn}.`);
}

// ── Reminders ──
export async function sendReminders() {
  const admin = await requireAdmin();
  const month = lagosMonth();
  const r = await q<{ id: number }>(`INSERT INTO notifications (member_id, kind, title, body, created_at)
      SELECT m.id, 'reminder', 'Reminder: monthly contribution', $2, $3 FROM members m
       WHERE m.active AND m.role IN ('member','admin') AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.member_id = m.id AND p.month = $1 AND p.status IN ('pending','approved'))
      RETURNING id`, [month, `Your contribution for ${monthLabel(month)} is not paid yet. Tap PAY THIS MONTH on your dashboard.`, Date.now()]);
  await logAdmin(admin.id, 'reminders.send', month, String(r.length));
  back('/admin/reminders', `In-app reminder sent to ${r.length} ${r.length === 1 ? 'member' : 'members'}.`);
}

// ── Announcements ──
export async function postAnnouncement(f: FormData) {
  const admin = await requireAdmin();
  const title = str(f, 'title').slice(0, 120), body = str(f, 'body').slice(0, 3000);
  if (!title || !body) back('/admin/announcements', 'Write a title and a message.', true);
  await q('INSERT INTO announcements (title, body, created_by, created_at) VALUES ($1,$2,$3,$4)', [title, body, admin.id, Date.now()]);
  await logAdmin(admin.id, 'announcement.post', title);
  back('/admin/announcements', 'Announcement posted. Members see it on their dashboard.');
}
export async function hideAnnouncement(f: FormData) {
  const admin = await requireAdmin();
  await q('UPDATE announcements SET hidden = TRUE WHERE id = $1', [Number(str(f, 'id'))]);
  await logAdmin(admin.id, 'announcement.hide', str(f, 'id'));
  back('/admin/announcements', 'Announcement removed.');
}

// ── Plans ──
export async function savePlan(f: FormData) {
  const admin = await requireAdmin();
  const id = Number(str(f, 'id')) || null;
  const name = str(f, 'name').slice(0, 60);
  const amount = parseNaira(str(f, 'amount'));
  if (!name || !amount) back('/admin/plans', 'Enter a plan name and monthly amount.', true);
  if (id) await q('UPDATE plans SET name=$1, amount_kobo=$2, active=$3 WHERE id=$4', [name, amount, f.get('active') === 'on', id]);
  else await q('INSERT INTO plans (name, amount_kobo, created_at) VALUES ($1,$2,$3)', [name, amount, Date.now()]);
  await logAdmin(admin.id, id ? 'plan.update' : 'plan.add', name, String(amount));
  back('/admin/plans', 'Plan saved.');
}

// ── Settings ──
export async function saveSettings(f: FormData) {
  const admin = await requireAdmin();
  const due = Math.min(31, Math.max(1, Number(str(f, 'due_day')) || 28));
  const loan = Math.min(24, Math.max(1, Number(str(f, 'loan_min_months')) || 6));
  const help = normalisePhone(str(f, 'help_whatsapp'));
  const acct = str(f, 'account_number').replace(/\D/g, '');
  if (acct && acct.length !== 10) back('/admin/settings', 'A Nigerian account number has 10 digits.', true);
  const values: [string, string][] = [['due_day', String(due)], ['loan_min_months', String(loan)], ['help_whatsapp', help || ''],
    ['bank_name', str(f, 'bank_name').slice(0, 80)], ['account_name', str(f, 'account_name').slice(0, 120)], ['account_number', acct]];
  for (const [k, v] of values) await q('INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', [k, v]);
  await logAdmin(admin.id, 'settings.save', null);
  back('/admin/settings', 'Settings saved.');
}
