'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { q } from '@/lib/db';
import { currentMember, startSession } from '@/lib/auth';
import { isPin } from '@/lib/core';

export type WelcomeState = { error?: string };

export async function finishWelcome(_: WelcomeState, f: FormData): Promise<WelcomeState> {
  const m = await currentMember();
  if (!m) redirect('/login');
  const name = String(f.get('full_name') || '').replace(/\s+/g, ' ').trim();
  if (name.length < 3 || name.length > 80) return { error: 'Please enter your full name.' };
  const pin = String(f.get('pin') || ''), pin2 = String(f.get('pin2') || '');
  if (!m.pin_hash) {
    if (!isPin(pin)) return { error: 'Your PIN must be exactly 4 numbers.' };
    if (/^(\d)\1{3}$/.test(pin) || pin === '1234' || pin === '4321') return { error: 'Please choose a PIN that is harder to guess (not 1111 or 1234).' };
    if (pin !== pin2) return { error: 'The two PINs are not the same. Please type them again.' };
    const hash = await bcrypt.hash(pin, 10);
    const r = await q<{ session_version: number }>(
      'UPDATE members SET full_name = $1, pin_hash = $2, name_confirmed = TRUE, session_version = session_version + 1, updated_at = $3 WHERE id = $4 RETURNING session_version',
      [name, hash, Date.now(), m.id]);
    await startSession({ id: m.id, session_version: r[0].session_version });   // other devices signed in by date of birth are signed out
  } else {
    await q('UPDATE members SET full_name = $1, name_confirmed = TRUE, updated_at = $2 WHERE id = $3', [name, Date.now(), m.id]);
  }
  redirect('/dashboard');
}
