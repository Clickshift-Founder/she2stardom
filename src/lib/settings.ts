import 'server-only';
import { q } from './db';

export const CONSTITUTION_URL = 'https://docs.google.com/document/d/1ptB0WxPwOBnnu1gw_p-gZzGQfSZo5GyjxuM1JwatUiE/edit?tab=t.0';

export type Settings = {
  due_day: number; loan_min_months: number; help_whatsapp: string;
  bank_name: string; account_name: string; account_number: string;
  /** registration fee and the account it is paid into (falls back to the monthly account when empty) */
  reg_fee_kobo: number; reg_bank_name: string; reg_account_name: string; reg_account_number: string;
  share_unit_kobo: number; share_months: number; constitution_url: string;
};
export async function getSettings(): Promise<Settings> {
  const rows = await q<{ key: string; value: string }>('SELECT key, value FROM settings');
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    due_day: Number(s.due_day) || 28,
    loan_min_months: Number(s.loan_min_months) || 6,
    help_whatsapp: s.help_whatsapp || '',
    bank_name: s.bank_name || '', account_name: s.account_name || '', account_number: s.account_number || '',
    reg_fee_kobo: Number(s.reg_fee_kobo) || 0,
    reg_bank_name: s.reg_bank_name || '', reg_account_name: s.reg_account_name || '', reg_account_number: s.reg_account_number || '',
    share_unit_kobo: Number(s.share_unit_kobo) || 1_000_000, // ₦10,000 a unit (founder, 2026-12-30)
    share_months: Number(s.share_months) || 6,
    constitution_url: s.constitution_url || CONSTITUTION_URL,
  };
}

/** The account a registration fee goes to: its own if set, else the monthly one. */
export const regAccount = (s: Settings) => (s.reg_account_number
  ? { bank: s.reg_bank_name, name: s.reg_account_name, number: s.reg_account_number }
  : { bank: s.bank_name, name: s.account_name, number: s.account_number });
