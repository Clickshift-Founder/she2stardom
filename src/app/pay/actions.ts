'use server';
import { redirect } from 'next/navigation';
import { tx, one } from '@/lib/db';
import { requireMember } from '@/lib/auth';
import { trackingMonth, lagosDate, parseNaira, validDate, naira } from '@/lib/core';
import { storeFile } from '@/lib/upload';

export type PayState = { error?: string };

export async function submitReceipt(_: PayState, f: FormData): Promise<PayState> {
  const me = await requireMember();
  const month = trackingMonth();
  const plan = await one<{ amount_kobo: string }>('SELECT p.amount_kobo FROM members m JOIN plans p ON p.id = m.plan_id WHERE m.id = $1', [me.id]);
  if (!plan) return { error: 'You have no monthly plan yet. Please contact the admin.' };
  const amount = parseNaira(String(f.get('amount') || ''));
  if (amount === null) return { error: 'Please enter the amount you paid.' };
  if (amount !== Number(plan.amount_kobo)) return { error: `Your monthly plan is ${naira(plan.amount_kobo)}. Please pay exactly that amount and enter it here.` };
  const paidOn = String(f.get('paid_on') || '');
  if (!validDate(paidOn) || paidOn > lagosDate()) return { error: 'Please enter the date you paid (it cannot be in the future).' };

  const out = await tx(async (c) => {
    const live = await c.query(`SELECT status FROM payments WHERE member_id = $1 AND month = $2 AND status IN ('pending','approved') FOR UPDATE`, [me.id, month]);
    if (live.rows.length) return { error: live.rows[0].status === 'approved' ? 'This month is already paid.' : 'Your receipt for this month is already waiting for confirmation.' };
    const file = await storeFile(c, f.get('receipt') as File | null, me.id);
    if (file.error) return { error: file.error };
    await c.query(`INSERT INTO payments (member_id, month, amount_kobo, paid_on, method, status, receipt_file_id, created_at, source)
                   VALUES ($1,$2,$3,$4,'transfer','pending',$5,$6,'web')`, [me.id, month, amount, paidOn, file.id, Date.now()]);
    return {};
  }).catch((e: { code?: string }) => (e.code === '23505' ? { error: 'Your receipt for this month is already waiting for confirmation.' } : Promise.reject(e)));
  if (out.error) return out;
  redirect('/pay?sent=1');
}
