'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { q, one } from '@/lib/db';
import { startSession, endSession } from '@/lib/auth';
import { normalisePhone, isPin } from '@/lib/core';
import { readDob } from '@/components/DobFields';

/** notFound: no member has this number (offer Register, or WhatsApp the admin if she is already a member). */
export type LoginState = { step: 'phone' | 'pin' | 'dob'; phone?: string; error?: string; notFound?: 'none' | 'waiting' | 'inactive' };

const WINDOW = 15 * 60_000, MAX_FAILS = 5;
async function locked(phone: string) {
  const r = await one<{ n: string }>('SELECT COUNT(*) AS n FROM login_failures WHERE phone = $1 AND at > $2', [phone, Date.now() - WINDOW]);
  return Number(r?.n || 0) >= MAX_FAILS;
}
async function fail(phone: string) { await q('INSERT INTO login_failures (phone, at) VALUES ($1, $2)', [phone, Date.now()]); }
const LOCKED = 'Too many tries. Please wait 15 minutes, or tap Help to message the admin.';

type M = { id: number; pin_hash: string | null; dob: string; active: boolean; session_version: number };

export async function loginStep(prev: LoginState, f: FormData): Promise<LoginState> {
  // Step 1: phone number → ask for her PIN, or her date of birth if she has no PIN yet.
  const phone = normalisePhone(String(f.get('phone') || prev.phone || ''));
  if (!phone) return { step: 'phone', error: 'Please enter your phone number, for example 0803 123 4567.' };
  const m = await one<M>(`SELECT id, pin_hash, to_char(dob, 'YYYY-MM-DD') AS dob, active, session_version FROM members WHERE phone = $1`, [phone]);
  if (!m) {
    const waiting = await one(`SELECT 1 FROM registrations WHERE phone = $1 AND status = 'pending'`, [phone]);
    return { step: 'phone', phone, notFound: waiting ? 'waiting' : 'none' };
  }
  if (!m.active) return { step: 'phone', phone, notFound: 'inactive' };
  const want: LoginState['step'] = m.pin_hash ? 'pin' : 'dob';
  if (prev.step === 'phone' || prev.phone !== phone || f.get('step') !== want) return { step: want, phone };

  if (await locked(phone)) return { step: want, phone, error: LOCKED };
  if (want === 'pin') {
    const pin = String(f.get('pin') || '');
    if (!isPin(pin) || !(await bcrypt.compare(pin, m.pin_hash!))) { await fail(phone); return { step: 'pin', phone, error: 'That PIN is not correct. Please try again.' }; }
  } else {
    const dob = readDob(f);
    if (!dob || dob !== m.dob) { await fail(phone); return { step: 'dob', phone, error: 'That date of birth does not match our records. Please try again.' }; }
  }
  await q('DELETE FROM login_failures WHERE phone = $1', [phone]);
  await startSession(m);
  redirect(m.pin_hash ? '/dashboard' : '/welcome');
}

export async function logout() { endSession(); redirect('/login'); }
