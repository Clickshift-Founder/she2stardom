import { q } from '@/lib/db';
import { naira, START_MONTH, trackingMonth, lagosDate, addMonths, monthLabel } from '@/lib/core';
import { recordCash } from '../actions';
import { Flash } from '@/components/Flash';

export default async function Cash({ searchParams }: { searchParams: { msg?: string; err?: string } }) {
  const members = await q<{ id: number; member_no: string; full_name: string; plan_kobo: string | null }>(
    'SELECT m.id, m.member_no, m.full_name, p.amount_kobo AS plan_kobo FROM members m LEFT JOIN plans p ON p.id = m.plan_id WHERE m.active ORDER BY m.member_no');
  const cur = trackingMonth();
  const months = Array.from({ length: 12 }, (_, i) => addMonths(cur, -i)).filter((m) => m >= START_MONTH);
  return (
    <>
      <Flash sp={searchParams} />
      <h1 className="h1">Record a cash payment</h1>
      <p className="mt-2 text-lg">For a member who paid in cash. It is approved straight away and she is notified in the app.</p>
      <form action={recordCash} className="card mt-5 max-w-xl space-y-4">
        <div><label className="label" htmlFor="member_id">Member</label>
          <select id="member_id" name="member_id" className="input" required defaultValue="">
            <option value="" disabled>Choose a member</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.member_no} · {m.full_name}{m.plan_kobo ? ` · plan ${naira(m.plan_kobo)}` : ''}</option>)}
          </select></div>
        <div><label className="label" htmlFor="month">For month</label>
          <select id="month" name="month" className="input" defaultValue={cur}>{months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}</select></div>
        <div><label className="label" htmlFor="amount">Amount (₦)</label><input id="amount" name="amount" className="input" inputMode="decimal" required /></div>
        <div><label className="label" htmlFor="paid_on">Date received</label><input id="paid_on" name="paid_on" type="date" className="input" defaultValue={lagosDate()} max={lagosDate()} required /></div>
        <button className="btn-primary btn-big">Record cash payment</button>
      </form>
    </>
  );
}
