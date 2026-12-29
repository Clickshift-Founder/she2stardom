import { q } from '@/lib/db';
import { savePlan } from '../actions';
import { Flash } from '@/components/Flash';

export default async function Plans({ searchParams }: { searchParams: { msg?: string; err?: string } }) {
  const plans = await q<{ id: number; name: string; amount_kobo: string; active: boolean; members: string }>(
    'SELECT p.id, p.name, p.amount_kobo, p.active, (SELECT COUNT(*) FROM members m WHERE m.plan_id = p.id AND m.active) AS members FROM plans p ORDER BY p.amount_kobo');
  return (
    <>
      <Flash sp={searchParams} />
      <h1 className="h1">Monthly plans</h1>
      <p className="mt-2 text-lg">Each member is assigned one plan and pays exactly that amount every month.</p>
      <ul className="mt-5 space-y-4">
        {plans.map((p) => (
          <li key={p.id}>
            <form action={savePlan} className="card grid items-end gap-3 sm:grid-cols-[1fr_180px_auto_auto]">
              <input type="hidden" name="id" value={p.id} />
              <div><label className="label" htmlFor={`n${p.id}`}>Plan name</label><input id={`n${p.id}`} name="name" className="input" defaultValue={p.name} required /></div>
              <div><label className="label" htmlFor={`a${p.id}`}>Monthly (₦)</label><input id={`a${p.id}`} name="amount" className="input" defaultValue={String(Number(p.amount_kobo) / 100)} required /></div>
              <label className="flex min-h-[52px] items-center gap-2 text-lg"><input type="checkbox" name="active" defaultChecked={p.active} className="h-6 w-6" /> In use</label>
              <button className="btn-primary">Save</button>
              <p className="sm:col-span-4 muted">{p.members} active {p.members === '1' ? 'member' : 'members'} on this plan</p>
            </form>
          </li>
        ))}
      </ul>
      <form action={savePlan} className="card mt-8 grid max-w-2xl items-end gap-3 sm:grid-cols-[1fr_180px_auto]">
        <div><label className="label" htmlFor="new-name">New plan name</label><input id="new-name" name="name" className="input" placeholder="For example: Silver" required /></div>
        <div><label className="label" htmlFor="new-amount">Monthly (₦)</label><input id="new-amount" name="amount" className="input" inputMode="decimal" required /></div>
        <button className="btn-primary">Add plan</button>
      </form>
    </>
  );
}
