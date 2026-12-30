'use server';
import { redirect } from 'next/navigation';
import { tx } from '@/lib/db';
import { requireMember } from '@/lib/auth';
import { lagosDate, validDate } from '@/lib/core';
import { getSettings } from '@/lib/settings';
import { storeFile } from '@/lib/upload';

export type ShareState = { error?: string };

export async function submitShareReceipt(_: ShareState, f: FormData): Promise<ShareState> {
  const me = await requireMember();
  const s = await getSettings();
  const units = Math.floor(Number(f.get('units')));
  const paidOn = String(f.get('paid_on') || '');
  if (!Number.isInteger(units) || units < 1 || units > 1000) return { error: 'Choose how many units you paid for.' };
  if (!validDate(paidOn) || paidOn > lagosDate()) return { error: 'Please enter the date you paid (it cannot be in the future).' };
  const out = await tx(async (c) => {
    const file = await storeFile(c, f.get('receipt') as File | null, me.id);
    if (file.error) return { error: file.error };
    await c.query(`INSERT INTO share_payments (member_id, units, amount_kobo, paid_on, method, status, receipt_file_id, created_at, source)
                   VALUES ($1,$2,$3,$4,'transfer','pending',$5,$6,'web')`, [me.id, units, units * s.share_unit_kobo, paidOn, file.id, Date.now()]);
    return {};
  }).catch((e: { code?: string }) => (e.code === '23505' ? { error: 'Your share receipt is already waiting for confirmation.' } : Promise.reject(e)));
  if (out.error) return out;
  redirect('/shares?sent=1');
}
