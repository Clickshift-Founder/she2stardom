import { monthBoard, totals } from '@/lib/data';
import { lagosMonth, addMonths, monthLabel, naira } from '@/lib/core';

export default async function AdminHome({ searchParams }: { searchParams: { m?: string } }) {
  const cur = lagosMonth();
  const month = /^\d{4}-\d{2}$/.test(searchParams.m || '') ? searchParams.m! : cur;
  const [board, t] = await Promise.all([monthBoard(month), totals(month)]);
  const groups = { paid: board.filter((b) => b.status === 'paid'), pending: board.filter((b) => b.status === 'pending'), unpaid: board.filter((b) => b.status === 'unpaid') };
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <a className="btn-secondary min-h-[44px] px-4 py-2 text-base" href={`/admin?m=${addMonths(month, -1)}`}>← Previous month</a>
        <h1 className="h1">{monthLabel(month)}</h1>
        {month < cur && <a className="btn-secondary min-h-[44px] px-4 py-2 text-base" href={`/admin?m=${addMonths(month, 1)}`}>Next month →</a>}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-4">
        <div className="card bg-plum-tint"><p className="font-semibold">Collected this month</p><p className="text-2xl font-extrabold">{naira(t.month)}</p></div>
        <div className="card bg-plum-tint"><p className="font-semibold">Collected overall</p><p className="text-2xl font-extrabold">{naira(t.all)}</p></div>
        <div className="card bg-plum-tint"><p className="font-semibold">Paid / members</p><p className="text-2xl font-extrabold">{groups.paid.length} / {board.length}</p></div>
        <div className="card bg-plum-tint"><p className="font-semibold">Receipts to check</p><p className="text-2xl font-extrabold">{t.pending}</p></div>
      </div>
      {(['paid', 'pending', 'unpaid'] as const).map((k) => (
        <section key={k} className="mt-8" aria-labelledby={`g-${k}`}>
          <h2 id={`g-${k}`} className="h2">{k === 'paid' ? 'Paid' : k === 'pending' ? 'Pending confirmation' : 'Not paid'} ({groups[k].length})</h2>
          {groups[k].length === 0 ? <p className="mt-2 muted">None.</p> : (
            <table className="table mt-2"><thead><tr><th scope="col">Member ID</th><th scope="col">Name</th><th scope="col">Plan</th></tr></thead>
              <tbody>{groups[k].map((b) => <tr key={b.id}><td>{b.member_no}</td><td><a href={`/admin/members/${b.id}`}>{b.full_name}</a></td><td>{b.plan_kobo ? naira(b.plan_kobo) : 'No plan'}</td></tr>)}</tbody></table>
          )}
        </section>
      ))}
    </>
  );
}
