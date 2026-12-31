import { SITE_URL } from '@/lib/site';
import { q } from '@/lib/db';
import { naira, regRef, displayPhone, whatsappLink } from '@/lib/core';
import { getSettings } from '@/lib/settings';
import { REG_SELECT, type Registration } from '@/lib/registration';
import { approveRegistration, declineRegistration } from '../actions';
import { Flash } from '@/components/Flash';

export const dynamic = 'force-dynamic';

function FileView({ id, alt, mime }: { id: string | null; alt: string; mime?: string | null }) {
  if (!id) return <p className="muted">Not uploaded</p>;
  if (mime === 'application/pdf') return <a className="btn-secondary w-full" href={`/api/files/${id}`} target="_blank" rel="noopener">Open PDF</a>;
  // eslint-disable-next-line @next/next/no-img-element
  return <a href={`/api/files/${id}`} target="_blank" rel="noopener"><img src={`/api/files/${id}`} alt={alt} className="max-h-60 w-full rounded-xl border bg-white object-contain" /></a>;
}

export default async function Registrations({ searchParams }: { searchParams: { msg?: string; err?: string } }) {
  const s = await getSettings();
  const [rows, plans, recent] = await Promise.all([
    q<Registration & { id_mime: string | null }>(`SELECT x.*, f.mime AS id_mime FROM (${REG_SELECT} WHERE r.status = 'pending') x LEFT JOIN files f ON f.id = x.id_file_id ORDER BY x.created_at`),
    q<{ id: number; name: string; amount_kobo: string }>('SELECT id, name, amount_kobo FROM plans WHERE active ORDER BY amount_kobo'),
    q<{ id: number; full_name: string; phone: string; status: string; decline_reason: string | null; member_no: string | null }>(
      `SELECT r.id, r.full_name, r.phone, r.status, r.decline_reason, m.member_no FROM registrations r LEFT JOIN members m ON m.id = r.member_id
        WHERE r.status <> 'pending' ORDER BY r.decided_at DESC LIMIT 8`),
  ]);
  return (
    <>
      <Flash sp={searchParams} />
      <h1 className="h1">Registrations ({rows.length})</h1>
      <p className="mt-2 text-lg">People who filled the form on the website. Check that the registration fee{s.reg_fee_kobo ? ` of ${naira(s.reg_fee_kobo)}` : ''} is in the account (narration: their REG reference), then confirm. Their account goes live at once.</p>
      {rows.length === 0 && <p className="mt-5 card">No registrations waiting.</p>}
      <ul className="mt-5 space-y-5">
        {rows.map((r) => {
          const custom = !r.plan_id && r.requested_kobo;
          return (
            <li key={r.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-2xl font-bold">{r.full_name}</p>
                  <p className="text-lg muted">{regRef(r.id)} · {displayPhone(r.phone)} · registered {new Date(Number(r.created_at)).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' })}</p>
                </div>
                <a className="btn-secondary btn-sm" href={whatsappLink(r.phone, `Hello ${r.full_name.split(' ')[0]}, this is She2Stardom Cooperative about your registration ${regRef(r.id)}.`)} target="_blank" rel="noopener noreferrer">WhatsApp her</a>
              </div>
              <div className="mt-4 grid gap-5 md:grid-cols-[1fr_240px]">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-lg">
                  <dt className="muted">Date of birth</dt><dd>{r.dob}</dd>
                  <dt className="muted">Email</dt><dd className="break-all">{r.email || '—'}</dd>
                  <dt className="muted">Address</dt><dd>{r.street_address}, {r.city}, {r.country}</dd>
                  <dt className="muted">Next of kin</dt><dd>{r.nok_name} ({r.nok_relationship})</dd>
                  <dt className="muted">ID</dt><dd>{r.id_type}: {r.id_number}</dd>
                  <dt className="muted">Business</dt><dd>{r.business_type || '—'}</dd>
                  <dt className="muted">Plan</dt><dd>{r.plan_name ? `${r.plan_name} · ${naira(r.plan_kobo!)}` : <span className="pill-unpaid">Asks for {naira(r.requested_kobo!)} a month</span>}</dd>
                  <dt className="muted">Shares</dt><dd>{r.share_units} {r.share_units === 1 ? 'unit' : 'units'} · {naira(r.share_units * s.share_unit_kobo)}</dd>
                  <dt className="muted">Constitution</dt><dd>Agreed</dd>
                </dl>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
                  <div><p className="label">Passport photo</p><FileView id={r.photo_file_id} alt={`Photo of ${r.full_name}`} /></div>
                  <div><p className="label">ID</p><FileView id={r.id_file_id} alt={`ID of ${r.full_name}`} mime={r.id_mime} /></div>
                </div>
              </div>
              <form action={approveRegistration} className="mt-5 space-y-3 rounded-2xl bg-ok-soft p-4">
                <input type="hidden" name="id" value={r.id} />
                <label className="label" htmlFor={`plan-${r.id}`}>Monthly plan to give her</label>
                {custom && <p className="alert-warn">She asked for {naira(r.requested_kobo!)} a month. If no plan matches, create it in Plans first, then choose it here (or assign it later on her member page).</p>}
                <select id={`plan-${r.id}`} name="plan_id" className="input" defaultValue={r.plan_id ?? ''}>
                  <option value="">No plan yet</option>
                  {plans.map((p) => <option key={p.id} value={p.id}>{p.name} · {naira(p.amount_kobo)}</option>)}
                </select>
                <button className="btn-ok w-full">Confirm: registration fee is paid</button>
              </form>
              <form action={declineRegistration} className="mt-3 space-y-2">
                <input type="hidden" name="id" value={r.id} />
                <label className="label" htmlFor={`reason-${r.id}`}>Reason, if declining</label>
                <input id={`reason-${r.id}`} name="reason" className="input" required minLength={3} placeholder="For example: payment not found" />
                <button className="btn-danger w-full">Decline</button>
              </form>
            </li>);
        })}
      </ul>
      {recent.length > 0 && (
        <section className="mt-10" aria-labelledby="recent">
          <h2 id="recent" className="h2">Recently decided</h2>
          <table className="table mt-3"><thead><tr><th scope="col">Name</th><th scope="col">Decision</th><th scope="col">WhatsApp</th></tr></thead>
            <tbody>{recent.map((r) => {
              const text = r.status === 'approved'
                ? `Hello ${r.full_name.split(' ')[0]}, welcome to She2Stardom Cooperative! Your registration is confirmed and your Member ID is ${r.member_no}. Sign in at ${SITE_URL} with your phone number and date of birth, then create your PIN. You can add the app to your phone from there.`
                : `Hello ${r.full_name.split(' ')[0]}, we could not confirm your She2Stardom registration: ${r.decline_reason}`;
              return <tr key={r.id}><td data-label="Name">{r.full_name}</td><td data-label="Decision">{r.status === 'approved' ? `Member ${r.member_no}` : `Declined: ${r.decline_reason}`}</td>
                <td data-label="Tell her"><a className="btn-secondary btn-sm" href={whatsappLink(r.phone, text)} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a></td></tr>;
            })}</tbody></table>
        </section>)}
    </>
  );
}
