import { q } from '@/lib/db';
import { naira, displayPhone, isPlaceholderPhone } from '@/lib/core';
import { addMember } from '../actions';
import { Flash } from '@/components/Flash';
import { DobFields } from '@/components/DobFields';

export default async function Members({ searchParams }: { searchParams: { msg?: string; err?: string; all?: string } }) {
  const showAll = searchParams.all === '1';
  const [rows, plans] = await Promise.all([
    q<{ id: number; member_no: string; full_name: string; phone: string; active: boolean; role: string; pin_hash: string | null; plan_kobo: string | null }>(
      `SELECT m.id, m.member_no, m.full_name, m.phone, m.active, m.role, m.pin_hash, p.amount_kobo AS plan_kobo FROM members m LEFT JOIN plans p ON p.id = m.plan_id
        ${showAll ? '' : 'WHERE m.active'} ORDER BY m.member_no`),
    q<{ id: number; name: string; amount_kobo: string }>('SELECT id, name, amount_kobo FROM plans WHERE active ORDER BY amount_kobo'),
  ]);
  return (
    <>
      <Flash sp={searchParams} />
      <h1 className="h1">Members ({rows.length})</h1>
      <p className="mt-2"><a href={showAll ? '/admin/members' : '/admin/members?all=1'}>{showAll ? 'Show active members only' : 'Show deactivated members too'}</a></p>
      <div className="mt-4 overflow-x-auto">
        <table className="table">
          <thead><tr><th scope="col">ID</th><th scope="col">Name</th><th scope="col">Phone</th><th scope="col">Plan</th><th scope="col">Signed in?</th><th scope="col"><span className="sr-only">Edit</span></th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className={r.active ? '' : 'opacity-60'}>
              <td>{r.member_no}</td>
              <td>{r.full_name}{r.role === 'admin' && <span className="ml-2 pill bg-gold text-ink">Admin</span>}{!r.active && <span className="ml-2 pill bg-ink/20">Deactivated</span>}</td>
              <td>{isPlaceholderPhone(r.phone) ? <span className="font-semibold text-bad">Real number needed</span> : displayPhone(r.phone)}</td><td>{r.plan_kobo ? naira(r.plan_kobo) : <span className="text-bad font-semibold">None</span>}</td>
              <td>{r.pin_hash ? 'Yes (PIN set)' : 'Not yet'}</td>
              <td><a href={`/admin/members/${r.id}`} className="btn-secondary min-h-[44px] px-3 py-2 text-base">Edit</a></td>
            </tr>))}</tbody>
        </table>
      </div>

      <section className="card mt-8 max-w-xl" aria-labelledby="add">
        <h2 id="add" className="h2">Add a member</h2>
        <p className="mt-1 muted">She signs in with this phone number and her date of birth, then creates her own PIN.</p>
        <form action={addMember} className="mt-4 space-y-4">
          <div><label className="label" htmlFor="full_name">Full name</label><input id="full_name" name="full_name" className="input" required /></div>
          <div><label className="label" htmlFor="phone">Phone number</label><input id="phone" name="phone" className="input" inputMode="tel" placeholder="0803 123 4567" required /></div>
          <div><label className="label" htmlFor="email">Email (optional)</label><input id="email" name="email" type="email" className="input" /></div>
          <DobFields />
          <div><label className="label" htmlFor="plan_id">Monthly plan</label>
            <select id="plan_id" name="plan_id" className="input" defaultValue="">
              <option value="">No plan yet</option>
              {plans.map((p) => <option key={p.id} value={p.id}>{p.name} · {naira(p.amount_kobo)}</option>)}
            </select></div>
          <button className="btn-primary btn-big">Add member</button>
        </form>
      </section>
    </>
  );
}
