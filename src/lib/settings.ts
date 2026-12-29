import 'server-only';
import { q } from './db';

export type Settings = { due_day: number; loan_min_months: number; help_whatsapp: string; bank_name: string; account_name: string; account_number: string };
export async function getSettings(): Promise<Settings> {
  const rows = await q<{ key: string; value: string }>('SELECT key, value FROM settings');
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    due_day: Number(s.due_day) || 28,
    loan_min_months: Number(s.loan_min_months) || 6,
    help_whatsapp: s.help_whatsapp || '',
    bank_name: s.bank_name || '', account_name: s.account_name || '', account_number: s.account_number || '',
  };
}
