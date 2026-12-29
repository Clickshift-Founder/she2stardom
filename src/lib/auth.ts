import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { one } from './db';

const COOKIE = 's2s';
const DAYS = 30;
function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  return new TextEncoder().encode(s);
}

export type Member = {
  id: number; member_no: string; full_name: string; phone: string; role: 'member' | 'admin';
  pin_hash: string | null; name_confirmed: boolean; active: boolean; session_version: number;
};

export async function startSession(m: { id: number; session_version: number }) {
  const token = await new SignJWT({ v: m.session_version }).setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(m.id)).setIssuedAt().setExpirationTime(`${DAYS}d`).sign(key());
  cookies().set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: DAYS * 86400 });
}
export function endSession() { cookies().delete(COOKIE); }

/** The signed-in member, or null. A deactivated member or a reset PIN (session_version changed) signs her out everywhere. */
export async function currentMember(): Promise<Member | null> {
  const t = cookies().get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key());
    const m = await one<Member>('SELECT id, member_no, full_name, phone, role, pin_hash, name_confirmed, active, session_version FROM members WHERE id = $1', [Number(payload.sub)]);
    if (!m || !m.active || m.session_version !== payload.v) return null;
    return m;
  } catch { return null; }
}

/** Pages for members: signed in, PIN created and name confirmed (otherwise → /welcome). */
export async function requireMember(): Promise<Member> {
  const m = await currentMember();
  if (!m) redirect('/login');
  if (!m.pin_hash || !m.name_confirmed) redirect('/welcome');
  return m;
}
export async function requireAdmin(): Promise<Member> {
  const m = await requireMember();
  if (m.role !== 'admin') redirect('/dashboard');
  return m;
}
