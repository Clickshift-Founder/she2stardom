import { q } from '@/lib/db';
import { naira, displayPhone, isPlaceholderPhone } from '@/lib/core';
import { addMember } from '../actions';
import { Flash } from '@/components/Flash';
import { DobFields } from '@/components/DobFields';
import { MemberDetailsFields } from '@/components/MemberDetailsFields';
import { getSettings } from '@/lib/settings';

export default async function Members({ searchParams }: { searchParams: { msg?: string; err?: string; all?: string; q?: string; f?: string } }) {
  const showAll = searchParams.all === '1';
  const term = (searchParams.q || '').trim().slice(0, 60);
  const filter = ['phone', 'plan', 'signin', 'shares'].includes(searchParams.f || '') ? searchParams.f! : '';
  const where: string[] = [], args: unknown[] = [];
  if (!showAll) where.push('m.active');
  if (term) { args.push('%' + term.replace(/[%_]/g, '') + '%'); where.push(`(m.full_name ILIKE $${args.length} OR m.member_no ILIKE $${args.length} OR m.phone LIKE $${args.length})`); }
  if (filter === 'phone') where.push("m.phone LIKE '2347000000%'");
  if (filter === 'plan') where.push('m.plan_id IS NULL');
  if (filter === 'signin') where.push('m.pin_hash IS NULL');
  if (filter === 'shares') where.push(`NOT m.shares_bought AND NOT EXISTS (SELECT 1 FROM share_payments x WHERE x.member_id = m.id AND x.status = 'approved')`);
  const chip = (f: string, label: string) => {
    const p = new URLSearchParams(); if (term) p.set('q', term); if (showAll) p.set('all', '1'); if (f && f !== filter) p.set('f', f);
    const on = f === filter;
    return <a key={f || 'all'} href={`/admin/members?${p}`} aria-current={on ? 'true' : undefined} className={`inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-4 text-base font-bold no-underline ${on ? 'bg-plum text-white' : 'bg-white text-plum ring-1 ring-plum/15'}`}>{label}</a>;
  };
  const s = await getSettings();
  const [rows, plans] = await Promise.all([
    q<{ id: number; member_no: string; full_name: string; phone: string; active: boolean; role: string; pin_hash: string | null; plan_kobo: string | null }>(
      `SELECT m.id, m.member_no, m.full_name, m.phone, m.active, m.role, m.pin_hash, p.amount_kobo AS plan_kobo FROM members m LEFT JOIN plans p ON p.id = m.plan_id
        ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY m.member_no`, args),
    q<{ id: number; name: string; amount_kobo: string }>('SELECT id, name, amount_kobo FROM plans WHERE active ORDER BY amount_kobo'),
  ]);
  return (
    <>
      <Flash sp={searchParams} />
      <div className="flex flex-wrap items-end justify-between gap-3"><h1 className="h1">Members <span className="muted">({rows.length})</span></h1><a href="#add" className="btn-primary btn-sm">+ Add a member</a></div>
      <form className="relative mt-4" role="search" action="/admin/members">
        <label htmlFor="q" className="sr-only">Search members</label>
        <input id="q" name="q" defaultValue={term} className="input pl-5 pr-28" placeholder="Search name, ID or phone" />
        {showAll && <input type="hidden" name="all" value="1" />}{filter && <input type="hidden" name="f" value={filter} />}
        <button className="btn-primary btn-sm absolute right-1.5 top-1/2 -translate-y-1/2">Search</button>
      </form>
      <div className="-mx-4 mt-3 overflow-x-auto px-4 [scrollbar-width:none]"><div className="flex w-max gap-2 pb-1">
        {chip('', 'Everyone')}{chip('phone', 'Real number needed')}{chip('plan', 'No plan')}{chip('signin', 'Not signed in')}{chip('shares', 'No shares')}
      </div></div>
      <p className="mt-3 text-base"><a href={showAll ? '/admin/members' : '/admin/members?all=1'}>{showAll ? 'Show active members only' : 'Show deactivated members too'}</a></p>
      {rows.length === 0 && <p className="card-flat mt-4 muted">No members match.</p>}
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {rows.map((r) => (
          <li key={r.id} className={`card-flat shadow-soft ring-1 ring-plum/10 ${r.active ? '' : 'opacity-60'}`}>
            <div className="flex items-start gap-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-plum to-berry text-lg font-bold text-white">{r.full_name.charAt(0)}</span>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold leading-snug">{r.full_name}</p>
                <p className="text-base muted">{r.member_no}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {r.role === 'admin' && <span className="pill bg-gold-soft text-plum-dark text-sm">Admin</span>}
                  {!r.active && <span className="pill bg-ink/10 text-sm">Deactivated</span>}
                  <span className={`pill text-sm ${r.pin_hash ? 'bg-ok-soft text-ok' : 'bg-lilac text-plum'}`}>{r.pin_hash ? 'Signed in' : 'Not signed in yet'}</span>
                </div>
              </div>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-cream p-3 text-base">
              <div><dt className="muted">Phone</dt><dd className="font-semibold">{isPlaceholderPhone(r.phone) ? <span className="text-bad">Real number needed</span> : displayPhone(r.phone)}</dd></div>
              <div><dt className="muted">Plan</dt><dd className="font-semibold">{r.plan_kobo ? naira(r.plan_kobo) : <span className="text-bad">None</span>}</dd></div>
            </dl>
            <a href={`/admin/members/${r.id}`} className="btn-secondary btn-sm mt-3 w-full">Edit {r.full_name.split(' ')[0]}</a>
          </li>))}
      </ul>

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
          <details className="rounded-2xl bg-lilac/60 p-4"><summary className="cursor-pointer text-lg font-bold text-plum">More details: address, next of kin, ID, shares</summary>
            <div className="mt-4 space-y-4"><MemberDetailsFields unitNaira={naira(s.share_unit_kobo)} /></div></details>
          <button className="btn-primary btn-big">Add member</button>
        </form>
      </section>
    </>
  );
}
