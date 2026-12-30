'use server';
import { randomBytes } from 'crypto';
import { redirect } from 'next/navigation';
import { tx, one } from '@/lib/db';
import { normalisePhone, parseNaira, RELATIONSHIPS, ID_TYPES } from '@/lib/core';
import { readDob } from '@/components/DobFields';
import { storeFile } from '@/lib/upload';

export type JoinState = { error?: string };
const str = (f: FormData, k: string, max = 120) => String(f.get(k) ?? '').trim().replace(/\s+/g, ' ').slice(0, max);

export async function submitRegistration(_: JoinState, f: FormData): Promise<JoinState> {
  if (str(f, 'website')) return { error: 'Please try again.' };            // hidden field: only bots fill it
  const name = str(f, 'full_name');
  const phone = normalisePhone(str(f, 'phone'));
  const emailRaw = str(f, 'email').toLowerCase();
  const dob = readDob(f);
  const city = str(f, 'city', 80), country = str(f, 'country', 80), street = str(f, 'street_address', 200);
  const nokName = str(f, 'nok_name'), nokRel = str(f, 'nok_relationship');
  const idType = str(f, 'id_type'), idNumber = str(f, 'id_number', 40);
  const business = str(f, 'business_type', 80) || null;
  const planChoice = str(f, 'plan');
  const units = Math.floor(Number(str(f, 'share_units')));

  if (name.length < 3 || !name.includes(' ')) return { error: 'Please enter your full name (first name and surname).' };
  if (!phone) return { error: 'Please enter a valid Nigerian phone number, for example 0803 123 4567.' };
  if (emailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) return { error: 'That email address does not look right. You can leave it empty.' };
  if (!dob) return { error: 'Please choose your date of birth.' };
  if (!city || !country || street.length < 5) return { error: 'Please fill in your street address, city and country of residence.' };
  if (nokName.length < 3) return { error: "Please enter your next of kin's full name." };
  if (!(RELATIONSHIPS as readonly string[]).includes(nokRel)) return { error: 'Please choose how your next of kin is related to you.' };
  if (!(ID_TYPES as readonly string[]).includes(idType) || idNumber.length < 4) return { error: 'Please choose your means of identification and enter its number.' };
  if (!Number.isInteger(units) || units < 1 || units > 1000) return { error: 'Please choose how many share units you want (at least 1).' };
  if (f.get('constitution') !== 'on') return { error: 'Please confirm you have read and agree with the constitution.' };

  let planId: number | null = null, requested: number | null = null;
  if (planChoice === 'other') {
    requested = parseNaira(str(f, 'requested'));
    if (!requested) return { error: 'Please write the amount you can afford each month.' };
  } else {
    const p = await one<{ id: number }>('SELECT id FROM plans WHERE id = $1 AND active', [Number(planChoice) || 0]);
    if (!p) return { error: 'Please choose a monthly plan, or write what you can afford.' };
    planId = p.id;
  }
  if (await one('SELECT 1 FROM members WHERE phone = $1', [phone])) return { error: 'This phone number already belongs to a member. Please sign in instead.' };

  const token = randomBytes(16).toString('hex');
  const out = await tx(async (c) => {
    const photo = await storeFile(c, f.get('photo') as File | null, null, { imagesOnly: true, what: 'your passport photograph' });
    if (photo.error) return { error: photo.error };
    const idf = f.get('id_file') as File | null;
    let idFileId: number | null = null;
    if (idf && idf.size) {
      const r = await storeFile(c, idf, null, { what: 'your means of identification' });
      if (r.error) return { error: r.error };
      idFileId = r.id!;
    }
    await c.query(`INSERT INTO registrations (token, full_name, phone, email, dob, city, country, street_address, nok_name, nok_relationship, id_type, id_number,
        id_file_id, photo_file_id, business_type, plan_id, requested_kobo, share_units, constitution_accepted_at, created_at, source)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$19,'web')`,
      [token, name, phone, emailRaw || null, dob, city, country, street, nokName, nokRel, idType, idNumber, idFileId, photo.id, business, planId, requested, units, Date.now()]);
    return {};
  }).catch((e: { code?: string }) => (e.code === '23505' ? { error: 'We already have a registration from this phone number waiting for confirmation. Please message the admin on WhatsApp.' } : Promise.reject(e)));
  if (out.error) return out;
  redirect(`/join/done/${token}`);
}
