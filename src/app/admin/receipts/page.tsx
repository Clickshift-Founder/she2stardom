import { SITE_URL } from '@/lib/site';
import { q } from '@/lib/db';
import { naira, monthLabel, whatsappLink } from '@/lib/core';
import { approveReceipt, rejectReceipt, approveShare, rejectShare } from '../actions';
import { Flash } from '@/components/Flash';

type Row = { id: number; month: string; amount_kobo: string; paid_on: string; receipt_file_id: string | null; mime: string | null; member_no: string; full_name: string; phone: string; plan_kobo: string | null };

export default async function Receipts({ searchParams }: { searchParams: { msg?: string; err?: string } }) {
  const rows = await q<Row>(`SELECT p.id, p.month, p.amount_kobo, to_char(p.paid_on,'YYYY-MM-DD') AS paid_on, p.receipt_file_id, f.mime, m.member_no, m.full_name, m.phone, pl.amount_kobo AS plan_kobo
      FROM payments p JOIN members m ON m.id = p.member_id LEFT JOIN files f ON f.id = p.receipt_file_id LEFT JOIN plans pl ON pl.id = m.plan_id
     WHERE p.status = 'pending' ORDER BY p.created_at`);
  const shares = await q<{ id: number; units: number; amount_kobo: string; paid_on: string; receipt_file_id: string | null; mime: string | null; member_no: string; full_name: string }>(
    `SELECT sp.id, sp.units, sp.amount_kobo, to_char(sp.paid_on,'YYYY-MM-DD') AS paid_on, sp.receipt_file_id, f.mime, m.member_no, m.full_name
       FROM share_payments sp JOIN members m ON m.id = sp.member_id LEFT JOIN files f ON f.id = sp.receipt_file_id WHERE sp.status = 'pending' ORDER BY sp.created_at`);
  const recent = await q<{ id: number; status: string; month: string; amount_kobo: string; receipt_no: string | null; reject_reason: string | null; full_name: string; phone: string }>(
    `SELECT p.id, p.status, p.month, p.amount_kobo, p.receipt_no, p.reject_reason, m.full_name, m.phone FROM payments p JOIN members m ON m.id = p.member_id
      WHERE p.decided_at IS NOT NULL ORDER BY p.decided_at DESC LIMIT 8`);
  return (
    <>
      <Flash sp={searchParams} />
      <h1 className="h1">Pending receipts ({rows.length})</h1>
      <p className="mt-2 text-lg">Check each amount in the bank account first. Only <strong>Approve</strong> adds it to her total.</p>
      {rows.length === 0 && <p className="mt-5 card">No monthly receipts waiting.</p>}
      <ul className="mt-5 space-y-5">
        {rows.map((r) => (
          <li key={r.id} className="card">
            <div className="grid gap-5 md:grid-cols-[1fr_280px]">
              <div>
                <p className="text-2xl font-bold">{r.full_name} <span className="text-lg font-semibold muted">({r.member_no})</span></p>
                <dl className="mt-2 grid grid-cols-2 gap-2 text-lg">
                  <dt className="muted">Amount</dt><dd className="font-bold">{naira(r.amount_kobo)}{r.plan_kobo && r.plan_kobo !== r.amount_kobo && <span className="ml-2 pill-unpaid">Plan is {naira(r.plan_kobo)}</span>}</dd>
                  <dt className="muted">For month</dt><dd>{monthLabel(r.month)}</dd>
                  <dt className="muted">Date paid</dt><dd>{r.paid_on}</dd>
                </dl>
                <form action={approveReceipt} className="mt-4"><input type="hidden" name="id" value={r.id} /><button className="btn-primary w-full bg-ok">Approve: money is in the account</button></form>
                <form action={rejectReceipt} className="mt-3 space-y-2">
                  <input type="hidden" name="id" value={r.id} />
                  <label className="label" htmlFor={`reason-${r.id}`}>Reason, if rejecting</label>
                  <input id={`reason-${r.id}`} name="reason" className="input" placeholder="For example: amount not found in the account" required minLength={3} />
                  <button className="btn-danger w-full">Reject</button>
                </form>
              </div>
              <div>
                {r.receipt_file_id ? (r.mime === 'application/pdf'
                  ? <a className="btn-secondary w-full" href={`/api/files/${r.receipt_file_id}`} target="_blank" rel="noopener">Open PDF receipt</a>
                  // eslint-disable-next-line @next/next/no-img-element
                  : <a href={`/api/files/${r.receipt_file_id}`} target="_blank" rel="noopener"><img src={`/api/files/${r.receipt_file_id}`} alt={`Receipt from ${r.full_name}`} className="max-h-96 w-full rounded-lg border object-contain" /></a>)
                  : <p className="muted">No file</p>}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {shares.length > 0 && (
        <section className="mt-10" aria-labelledby="sharerc">
          <h2 id="sharerc" className="h2">Share payments ({shares.length})</h2>
          <p className="mt-1 text-lg">Narration should read her Member ID and SHARES. These do not count as monthly contributions.</p>
          <ul className="mt-4 space-y-5">
            {shares.map((r) => (
              <li key={r.id} className="card">
                <div className="grid gap-5 md:grid-cols-[1fr_280px]">
                  <div>
                    <p className="text-2xl font-bold">{r.full_name} <span className="text-lg font-semibold muted">({r.member_no})</span></p>
                    <dl className="mt-2 grid grid-cols-2 gap-2 text-lg">
                      <dt className="muted">Shares</dt><dd className="font-bold">{r.units} {r.units === 1 ? 'unit' : 'units'} · {naira(r.amount_kobo)}</dd>
                      <dt className="muted">Date paid</dt><dd>{r.paid_on}</dd>
                    </dl>
                    <form action={approveShare} className="mt-4"><input type="hidden" name="id" value={r.id} /><button className="btn-ok w-full">Approve: money is in the account</button></form>
                    <form action={rejectShare} className="mt-3 space-y-2"><input type="hidden" name="id" value={r.id} />
                      <label className="label" htmlFor={`sreason-${r.id}`}>Reason, if rejecting</label>
                      <input id={`sreason-${r.id}`} name="reason" className="input" required minLength={3} placeholder="For example: amount not found in the account" />
                      <button className="btn-danger w-full">Reject</button></form>
                  </div>
                  <div>{r.receipt_file_id ? (r.mime === 'application/pdf'
                    ? <a className="btn-secondary w-full" href={`/api/files/${r.receipt_file_id}`} target="_blank" rel="noopener">Open PDF receipt</a>
                    // eslint-disable-next-line @next/next/no-img-element
                    : <a href={`/api/files/${r.receipt_file_id}`} target="_blank" rel="noopener"><img src={`/api/files/${r.receipt_file_id}`} alt={`Share receipt from ${r.full_name}`} className="max-h-96 w-full rounded-lg border object-contain" /></a>)
                    : <p className="muted">No file</p>}</div>
                </div>
              </li>))}
          </ul>
        </section>)}
      {recent.length > 0 && (
        <section className="mt-10" aria-labelledby="recent">
          <h2 id="recent" className="h2">Recently decided</h2>
          <p className="mt-1 muted">She sees the message in the app. To tell her on WhatsApp too, tap the button.</p>
          <table className="table mt-3"><thead><tr><th scope="col">Member</th><th scope="col">Decision</th><th scope="col">WhatsApp</th></tr></thead>
            <tbody>{recent.map((p) => {
              const text = p.status === 'approved'
                ? `Hello ${p.full_name.split(' ')[0]}, your She2Stardom contribution of ${naira(p.amount_kobo)} for ${monthLabel(p.month)} is confirmed (receipt ${p.receipt_no}). Thank you!`
                : `Hello ${p.full_name.split(' ')[0]}, your She2Stardom receipt for ${monthLabel(p.month)} was not accepted: ${p.reject_reason}. Please upload it again at ${SITE_URL}.`;
              return <tr key={p.id}><td data-label="Member">{p.full_name}</td><td data-label="Decision">{p.status === 'approved' ? `Approved ${naira(p.amount_kobo)}` : `Rejected: ${p.reject_reason}`}</td>
                <td data-label="Tell her"><a className="btn-secondary btn-sm" href={whatsappLink(p.phone, text)} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a></td></tr>;
            })}</tbody></table>
        </section>
      )}
    </>
  );
}
