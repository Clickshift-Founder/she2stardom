import 'server-only';
import { one } from './db';

export type Registration = {
  id: number; token: string; full_name: string; phone: string; email: string | null; dob: string; city: string; country: string;
  street_address: string; nok_name: string; nok_relationship: string; id_type: string; id_number: string;
  id_file_id: string | null; photo_file_id: string | null; business_type: string | null; plan_id: number | null; plan_name: string | null;
  plan_kobo: string | null; requested_kobo: string | null; share_units: number; status: string; decline_reason: string | null; created_at: string;
};
export const REG_SELECT = `SELECT r.id, r.token, r.full_name, r.phone, r.email, to_char(r.dob,'YYYY-MM-DD') AS dob, r.city, r.country, r.street_address,
  r.nok_name, r.nok_relationship, r.id_type, r.id_number, r.id_file_id, r.photo_file_id, r.business_type, r.plan_id, p.name AS plan_name,
  p.amount_kobo AS plan_kobo, r.requested_kobo, r.share_units, r.status, r.decline_reason, r.created_at
  FROM registrations r LEFT JOIN plans p ON p.id = r.plan_id`;

export async function registrationByToken(token: string) {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  return one<Registration>(`${REG_SELECT} WHERE r.token = $1`, [token]);
}
