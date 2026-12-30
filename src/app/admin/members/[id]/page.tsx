import { notFound } from 'next/navigation';
import { one, q } from '@/lib/db';
import { naira, monthLabel, isPlaceholderPhone } from '@/lib/core';
import { updateMember, setActive, resetPin } from '../../actions';
import { Flash } from '@/components/Flash';
import { DobFields } from '@/components/DobFields';

const INSURANCE = ['Not enrolled', 'Pending', 'Active', 'Expired'];

export default async function EditMember({ params, searchParams }: { params: { id: string }; searchParams: { msg?: string; err?: string } }) {
  const id = Number(params.id) || 0;
  const m = await one<{ id: number; member_no: string; full_name: string; phone: string; dob: string; plan_id: number | null; shares_bought: boolean; insurance_status: string; business_type: string | null; email: string | null; role: string; active: boolean; pin_hash: string | null }>(
    `SELECT id, member_no, full_name, phone, to_char(dob,'YYYY-MM-DD') AS dob, plan_id, shares_bought, insurance_status, business_type, email, role, active, pin_hash FROM members WHERE id = $1`, [id]);
  if (!m) notFound();
  const [plans, pays] = await Promise.all([
    q<{ id: number; name: string; amount_kobo: string; active: boolean }>('SELECT id, name, amount_kobo, active FROM plans ORDER BY amount_kobo'),
    q<{ id: number; month: string; amount_kobo: string; method: string; status: string; receipt_no: string | null }>('SELECT id, month, amount_kobo, method, status, receipt_no FROM payments WHERE member_id = $1 ORDER BY month DESC, created_at DESC', [id]),
  ]);
  return (
    <>
      <Flash sp={searchParams} />
      <a href="/admin/members">← All members</a>
      <h1 className="h1 mt-2">{m.full_name} <span className="text-xl muted">({m.member_no})</span></h1>
      <p className="mt-1">{m.active ? 'Active' : 'Deactivated'} · {m.pin_hash ? 'PIN set' : 'Has not created a PIN yet'}</p>
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <form action={updateMember} className="card space-y-4">
          <input type="hidden" name="id" value={m.id} />
          <div><label className="label" htmlFor="full_name">Full name</label><input id="full_name" name="full_name" className="input" defaultValue={m.full_name} required /></div>
          <div><label className="label" htmlFor="phone">Phone number</label>
            {isPlaceholderPhone(m.phone) && <p className="alert-warn mb-2">This is a stand-in number. Replace it with her real phone number so she can sign in.</p>}
            <input id="phone" name="phone" className="input" defaultValue={'0' + m.phone.slice(3)} required /></div>
          <div><label className="label" htmlFor="email">Email (optional)</label><input id="email" name="email" type="email" className="input" defaultValue={m.email || ''} /></div>
          <DobFields value={m.dob} />
          <div><label className="label" htmlFor="plan_id">Monthly plan</label>
            <select id="plan_id" name="plan_id" className="input" defaultValue={m.plan_id ?? ''}>
              <option value="">No plan</option>
              {plans.map((p) => <option key={p.id} value={p.id}>{p.name} · {naira(p.amount_kobo)}{p.active ? '' : ' (retired)'}</option>)}
            </select></div>
          <label className="flex min-h-[44px] items-center gap-3 text-lg"><input type="checkbox" name="shares_bought" defaultChecked={m.shares_bought} className="h-6 w-6" /> Shares bought</label>
          <div><label className="label" htmlFor="insurance_status">Health insurance</label>
            <select id="insurance_status" name="insurance_status" className="input" defaultValue={m.insurance_status}>{INSURANCE.map((i) => <option key={i}>{i}</option>)}</select></div>
          <div><label className="label" htmlFor="business_type">Business type</label><input id="business_type" name="business_type" className="input" defaultValue={m.business_type || ''} /></div>
          <div><label className="label" htmlFor="role">Access</label>
            <select id="role" name="role" className="input" defaultValue={m.role}><option value="member">Member</option><option value="admin">Admin (can manage members and payments)</option></select></div>
          <button className="btn-primary btn-big">Save changes</button>
        </form>
        <div className="space-y-5">
          <form action={resetPin} className="card"><input type="hidden" name="id" value={m.id} />
            <h2 className="h2">Reset PIN</h2><p className="mt-1">She forgot her PIN? After a reset she signs in with her phone number and date of birth, and creates a new PIN.</p>
            <button className="btn-secondary mt-3 w-full">Reset her PIN</button></form>
          <form action={setActive} className="card"><input type="hidden" name="id" value={m.id} /><input type="hidden" name="active" value={m.active ? '0' : '1'} />
            <h2 className="h2">{m.active ? 'Deactivate' : 'Reactivate'}</h2><p className="mt-1">{m.active ? 'She will be signed out and cannot sign in. Her payment history is kept.' : 'She can sign in again.'}</p>
            <button className={`${m.active ? 'btn-danger' : 'btn-primary'} mt-3 w-full`}>{m.active ? 'Deactivate member' : 'Reactivate member'}</button></form>
          <section className="card"><h2 className="h2">Payments</h2>
            {pays.length === 0 ? <p className="mt-2 muted">None yet.</p> : (
              <table className="table mt-2"><thead><tr><th scope="col">Month</th><th scope="col">Amount</th><th scope="col">How</th><th scope="col">Status</th></tr></thead>
                <tbody>{pays.map((p) => <tr key={p.id}><td data-label="Month">{monthLabel(p.month)}</td><td data-label="Amount">{naira(p.amount_kobo)}</td><td data-label="How">{p.method === 'cash' ? 'Cash' : 'Transfer'}</td><td data-label="Status">{p.status}{p.receipt_no ? ` · ${p.receipt_no}` : ''}</td></tr>)}</tbody></table>)}
          </section>
        </div>
      </div>
    </>
  );
}
