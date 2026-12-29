import Link from 'next/link';
import { Shell } from '@/components/Brand';
import { MemberNav } from '@/components/MemberNav';
import { requireMember } from '@/lib/auth';
import { memberDashboard } from '@/lib/data';
import { naira, monthLabel, whatsappLink } from '@/lib/core';
import { q } from '@/lib/db';

export const dynamic = 'force-dynamic';

const STATUS = { paid: ['Paid', 'pill-paid'], pending: ['Pending Confirmation', 'pill-pending'], unpaid: ['Not Yet Paid', 'pill-unpaid'] } as const;
const fmtDate = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const fmtMs = (ms: string) => new Date(Number(ms)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card bg-plum-tint" aria-label={title}>
      <h2 className="text-lg font-semibold text-plum-dark">{title}</h2>
      <div className="mt-1 text-2xl font-extrabold">{children}</div>
    </section>
  );
}

export default async function Dashboard() {
  const me = await requireMember();
  const d = await memberDashboard(me.id);
  const unread = d.messages.filter((x) => !x.read_at);
  if (unread.length) await q('UPDATE notifications SET read_at = $1 WHERE member_id = $2 AND read_at IS NULL', [Date.now(), me.id]);
  const [label, pill] = STATUS[d.status];
  const help = d.s.help_whatsapp ? whatsappLink(d.s.help_whatsapp, `Hello, I am ${d.m.full_name} (${d.m.member_no}). I need help with:`) : null;
  const progress = Math.min(100, Math.round((d.streak / d.s.loan_min_months) * 100));

  return (
    <Shell right={<MemberNav isAdmin={me.role === 'admin'} />}>
      <h1 className="h1">Welcome, {d.m.full_name}</h1>
      <p className="mt-1 text-xl">Member ID: <strong>{d.m.member_no}</strong></p>

      {unread.length > 0 && (
        <section aria-label="New messages" className="mt-5 space-y-3">
          {unread.map((n) => (
            <div key={n.id} role="status" className={n.kind === 'rejected' ? 'alert-bad' : n.kind === 'approved' ? 'alert-ok' : 'alert-warn'}>
              <p className="font-bold">{n.title}</p><p>{n.body}</p>
            </div>
          ))}
        </section>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Box title="My Total Contributions">{naira(d.total)}</Box>
        <Box title="Shares">{d.m.shares_bought ? 'Bought' : 'Not Bought'}</Box>
        <Box title={`This Month (${monthLabel(d.month)})`}><span className={pill}>{label}</span></Box>
        <Box title="My Monthly Plan">{d.m.plan_kobo ? <>{naira(d.m.plan_kobo)}<span className="block text-lg font-semibold">{d.m.plan_name}</span></> : <span className="text-xl">Not assigned yet</span>}</Box>
        <div className="sm:col-span-2"><Box title="Next Due Date">{fmtDate(d.next)}{d.overdue && <span className="ml-3 pill-unpaid align-middle">Overdue</span>}</Box></div>
      </div>

      {d.lastRejected && (
        <p role="alert" className="alert-bad mt-5">Your receipt for {monthLabel(d.month)} was not accepted: {d.lastRejected.reject_reason}. Please upload it again.</p>
      )}

      <div className="mt-6">
        {d.status === 'paid'
          ? <p className="alert-ok text-center text-xl font-bold">You have paid for {monthLabel(d.month)}. Thank you!</p>
          : d.status === 'pending'
            ? <p className="alert-warn text-center text-xl font-bold">Your receipt is waiting for confirmation by the admin.</p>
            : <Link href="/pay" className="btn-primary btn-big text-2xl">PAY THIS MONTH</Link>}
      </div>

      {/* Loans are phase 2 (ROADMAP.md): shown now so members know it is coming; nothing happens on tap. */}
      <div className="mt-4">
        <button type="button" disabled aria-disabled="true" aria-describedby="loan-soon" className="btn btn-big cursor-not-allowed border-2 border-dashed border-plum/50 bg-plum-tint text-plum-dark disabled:opacity-100">
          GET A LOAN <span className="pill bg-gold text-ink">Coming soon</span>
        </button>
        <p id="loan-soon" className="mt-2 text-center muted">Loans will open here soon. Keep paying every month to become eligible.</p>
      </div>

      <section className="mt-8" aria-labelledby="hist">
        <h2 id="hist" className="h2">My Payment History</h2>
        {d.payments.length === 0 ? <p className="mt-2 muted">No payments yet.</p> : (
          <ul className="mt-3 space-y-3">
            {d.payments.map((p) => (
              <li key={p.id} className="card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xl font-bold">{naira(p.amount_kobo)} <span className="text-lg font-semibold">· {monthLabel(p.month)}</span></p>
                  <span className={p.status === 'approved' ? 'pill-paid' : p.status === 'pending' ? 'pill-pending' : 'pill-unpaid'}>{p.status === 'approved' ? 'Paid' : p.status === 'pending' ? 'Pending' : 'Rejected'}</span>
                </div>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 text-lg">
                  <dt className="muted">Date paid</dt><dd>{fmtDate(p.paid_on)}</dd>
                  <dt className="muted">Receipt No.</dt><dd>{p.receipt_no || '—'}</dd>
                  {p.method === 'cash' && <><dt className="muted">Method</dt><dd>Cash</dd></>}
                  {p.status === 'rejected' && p.reject_reason && <><dt className="muted">Reason</dt><dd>{p.reject_reason}</dd></>}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8" aria-labelledby="prog">
        <h2 id="prog" className="h2">My Progress</h2>
        <p className="mt-2 text-xl"><strong>{d.streak}</strong> {d.streak === 1 ? 'month' : 'months'} in a row</p>
        <div className="mt-3 h-6 w-full overflow-hidden rounded-full bg-plum-tint" role="progressbar" aria-valuemin={0} aria-valuemax={d.s.loan_min_months} aria-valuenow={Math.min(d.streak, d.s.loan_min_months)} aria-label="Progress to loan eligibility">
          <div className="h-full bg-plum" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-lg">{d.eligible ? 'You have reached loan eligibility.' : `${d.s.loan_min_months - d.streak} more ${d.s.loan_min_months - d.streak === 1 ? 'month' : 'months'} of consistent contributions to reach loan eligibility (${d.s.loan_min_months} months needed).`}</p>
      </section>

      <section className="mt-8" aria-labelledby="ben">
        <h2 id="ben" className="h2">My Benefits</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="card"><dt className="font-semibold">Health insurance</dt><dd className="text-xl font-bold">{d.m.insurance_status}</dd></div>
          <div className="card"><dt className="font-semibold">Loan eligibility</dt><dd className="text-xl font-bold">{d.eligible ? 'Eligible' : 'Not yet eligible'}</dd></div>
        </dl>
      </section>

      <section className="mt-8" aria-labelledby="ann">
        <h2 id="ann" className="h2">Announcements</h2>
        {d.announcements.length === 0 ? <p className="mt-2 muted">No announcements right now.</p> : (
          <ul className="mt-3 space-y-3">
            {d.announcements.map((a) => (
              <li key={a.id} className="card"><p className="text-xl font-bold">{a.title}</p><p className="mt-1 whitespace-pre-line">{a.body}</p><p className="mt-2 text-base muted">{fmtMs(a.created_at)}</p></li>
            ))}
          </ul>
        )}
      </section>

      {d.messages.length > 0 && (
        <section className="mt-8" aria-labelledby="msg">
          <h2 id="msg" className="h2">My Messages</h2>
          <ul className="mt-3 space-y-2">
            {d.messages.map((n) => <li key={n.id} className="card"><p className="font-bold">{n.title}</p><p>{n.body}</p><p className="mt-1 text-base muted">{fmtMs(n.created_at)}</p></li>)}
          </ul>
        </section>
      )}

      {help && <a href={help} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-big mt-8">Help: message the admin on WhatsApp</a>}
    </Shell>
  );
}
