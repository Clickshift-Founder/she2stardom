import { notFound } from 'next/navigation';
import { one, q } from '@/lib/db';
import { naira, monthLabel, isPlaceholderPhone } from '@/lib/core';
import { updateMember, setActive, resetPin, recordShares } from '../../actions';
import { MemberDetailsFields } from '@/components/MemberDetailsFields';
import { getSettings } from '@/lib/settings';
import { memberShares, savingsTotal } from '@/lib/data';
import { lagosDate } from '@/lib/core';
import { Flash } from '@/components/Flash';
import { DobFields } from '@/components/DobFields';

const INSURANCE = ['Not enrolled', 'Pending', 'Active', 'Expired'];

export default async function EditMember({ params, searchParams }: { params: { id: string }; searchParams: { msg?: string; err?: string } }) {
  const id = Number(params.id) || 0;
  const m = await one<{ id: number; member_no: string; full_name: string; phone: string; dob: string; plan_id: number | null; shares_bought: boolean; insurance_status: string; business_type: string | null; email: string | null; role: string; active: boolean; pin_hash: string | null;
    city: string | null; country: string | null; street_address: string | null; nok_name: string | null; nok_relationship: string | null; id_type: string | null; id_number: string | null;
    share_units: number; joined_on: string | null; photo_file_id: string | null; id_file_id: string | null; source: string }>(
    `SELECT id, member_no, full_name, phone, to_char(dob,'YYYY-MM-DD') AS dob, plan_id, shares_bought, insurance_status, business_type, email, role, active, pin_hash,
      city, country, street_address, nok_name, nok_relationship, id_type, id_number, share_units, to_char(joined_on,'YYYY-MM-DD') AS joined_on, photo_file_id, id_file_id, source FROM members WHERE id = $1`, [id]);
  if (!m) notFound();
  const s = await getSettings();
  const sh = await memberShares(id, s, m.share_units, m.joined_on || lagosDate(), m.shares_bought);
  const savings = await savingsTotal(id);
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
          <MemberDetailsFields v={m} unitNaira={naira(s.share_unit_kobo)} />
          <div><label className="label" htmlFor="insurance_status">Health insurance</label>
            <select id="insurance_status" name="insurance_status" className="input" defaultValue={m.insurance_status}>{INSURANCE.map((i) => <option key={i}>{i}</option>)}</select></div>
          <div><label className="label" htmlFor="business_type">Business type</label><input id="business_type" name="business_type" className="input" defaultValue={m.business_type || ''} /></div>
          <div><label className="label" htmlFor="role">Access</label>
            <select id="role" name="role" className="input" defaultValue={m.role}><option value="member">Member</option><option value="admin">Admin (can manage members and payments)</option></select></div>
          <button className="btn-primary btn-big">Save changes</button>
        </form>
        <div className="space-y-5">
          {(m.photo_file_id || m.id_file_id) && (
            <section className="card grid grid-cols-2 gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {m.photo_file_id && <div><p className="label">Photo</p><a href={`/api/files/${m.photo_file_id}`} target="_blank" rel="noopener"><img src={`/api/files/${m.photo_file_id}`} alt={`Photo of ${m.full_name}`} className="h-40 w-full rounded-xl object-cover" /></a></div>}
              {m.id_file_id && <div><p className="label">ID</p><a className="btn-secondary w-full" href={`/api/files/${m.id_file_id}`} target="_blank" rel="noopener">Open her ID</a></div>}
            </section>)}
          <section className="card space-y-3">
            <h2 className="h2">Shares</h2>
            <p className="text-lg">{sh.paidUnits} of {sh.units} {sh.units === 1 ? 'unit' : 'units'} paid ({naira(sh.paidKobo)} of {naira(sh.totalKobo)}). Window for the bonus: until {sh.deadline}.</p>
            {sh.bonus === 'missed' && <p className="alert-bad">No shares after {s.share_months} months: no bonus. One unit should be taken from her savings (savings now {naira(savings)}).</p>}
            <form action={recordShares} className="space-y-2 rounded-2xl bg-lilac/60 p-4">
              <input type="hidden" name="member_id" value={m.id} /><input type="hidden" name="method" value="cash" />
              <p className="font-bold text-plum">Record shares paid in cash</p>
              <div className="grid grid-cols-2 gap-2">
                <label><span className="label">Units</span><input name="units" type="number" min={1} max={1000} defaultValue={Math.max(1, sh.remainingUnits)} className="input" /></label>
                <label><span className="label">Date paid</span><input name="paid_on" type="date" max={lagosDate()} defaultValue={lagosDate()} className="input" /></label>
              </div>
              <button className="btn-secondary w-full">Record cash shares</button>
            </form>
            {sh.needsDeduction && (
              <form action={recordShares}><input type="hidden" name="member_id" value={m.id} /><input type="hidden" name="method" value="savings" />
                <button className="btn-danger w-full">Take 1 unit ({naira(s.share_unit_kobo)}) from her savings</button></form>)}
          </section>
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
