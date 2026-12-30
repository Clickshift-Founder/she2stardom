import { getSettings } from '@/lib/settings';
import { saveSettings } from '../actions';
import { Flash } from '@/components/Flash';

export default async function SettingsPage({ searchParams }: { searchParams: { msg?: string; err?: string } }) {
  const s = await getSettings();
  return (
    <>
      <Flash sp={searchParams} />
      <h1 className="h1">Settings</h1>
      <form action={saveSettings} className="card mt-5 max-w-xl space-y-4">
        <h2 className="h2">Cooperative bank account</h2>
        <p className="muted">Members see this when they tap PAY THIS MONTH.</p>
        <div><label className="label" htmlFor="bank_name">Bank</label><input id="bank_name" name="bank_name" className="input" defaultValue={s.bank_name} /></div>
        <div><label className="label" htmlFor="account_name">Account name</label><input id="account_name" name="account_name" className="input" defaultValue={s.account_name} /></div>
        <div><label className="label" htmlFor="account_number">Account number</label><input id="account_number" name="account_number" className="input" inputMode="numeric" defaultValue={s.account_number} /></div>
        <h2 className="h2 pt-4">Registration fee</h2>
        <p className="muted">New people see this after they fill the form on the website. Leave the account empty to use the monthly account above.</p>
        <div><label className="label" htmlFor="reg_fee">Registration fee (₦)</label><input id="reg_fee" name="reg_fee" className="input" inputMode="decimal" defaultValue={s.reg_fee_kobo ? s.reg_fee_kobo / 100 : ''} /></div>
        <div><label className="label" htmlFor="reg_bank_name">Bank</label><input id="reg_bank_name" name="reg_bank_name" className="input" defaultValue={s.reg_bank_name} /></div>
        <div><label className="label" htmlFor="reg_account_name">Account name</label><input id="reg_account_name" name="reg_account_name" className="input" defaultValue={s.reg_account_name} /></div>
        <div><label className="label" htmlFor="reg_account_number">Account number</label><input id="reg_account_number" name="reg_account_number" className="input" inputMode="numeric" defaultValue={s.reg_account_number} /></div>
        <h2 className="h2 pt-4">Shares</h2>
        <div><label className="label" htmlFor="share_unit">Price of one share unit (₦)</label><input id="share_unit" name="share_unit" className="input" inputMode="decimal" defaultValue={s.share_unit_kobo / 100} required /></div>
        <div><label className="label" htmlFor="share_months">Months after joining to buy shares and get the bonus</label><input id="share_months" name="share_months" type="number" min={1} max={36} className="input" defaultValue={s.share_months} /></div>
        <div><label className="label" htmlFor="constitution_url">Link to the constitution</label><input id="constitution_url" name="constitution_url" type="url" className="input" defaultValue={s.constitution_url} /></div>
        <h2 className="h2 pt-4">Rules</h2>
        <div><label className="label" htmlFor="due_day">Payment due on day (1–31) of each month</label><input id="due_day" name="due_day" type="number" min={1} max={31} className="input" defaultValue={s.due_day} /></div>
        <div><label className="label" htmlFor="loan_min_months">Months in a row needed for loan eligibility</label><input id="loan_min_months" name="loan_min_months" type="number" min={1} max={24} className="input" defaultValue={s.loan_min_months} /></div>
        <div><label className="label" htmlFor="help_whatsapp">Admin WhatsApp number (Help button)</label><input id="help_whatsapp" name="help_whatsapp" className="input" defaultValue={s.help_whatsapp ? '0' + s.help_whatsapp.slice(3) : ''} /></div>
        <button className="btn-primary btn-big">Save settings</button>
      </form>
    </>
  );
}
