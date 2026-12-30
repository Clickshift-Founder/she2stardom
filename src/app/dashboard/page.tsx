import Link from 'next/link';
import { Wallet, Gem, CalendarClock, Flame, HeartPulse, HandCoins, Megaphone, Bell, CheckCircle2, Clock3, XCircle, Receipt, ArrowRight, Lock } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { InstallApp } from '@/components/InstallApp';
import { ProgressRing } from '@/components/ProgressRing';
import { requireMember } from '@/lib/auth';
import { memberDashboard } from '@/lib/data';
import { naira, monthLabel } from '@/lib/core';
import { q } from '@/lib/db';

export const dynamic = 'force-dynamic';

const fmtDate = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const fmtShort = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const fmtMs = (ms: string) => new Date(Number(ms)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });
function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Africa/Lagos' }).format(new Date()));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function Tile({ icon, title, children, tone }: { icon: React.ReactNode; title: string; children: React.ReactNode; tone: string }) {
  return (
    <section aria-label={title} className={`rise rounded-3xl p-4 ${tone}`}>
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/80 shadow-sm">{icon}</span>
      <h2 className="mt-3 text-base font-semibold text-ink/75">{title}</h2>
      <div className="mt-0.5 text-xl font-extrabold leading-tight text-ink">{children}</div>
    </section>
  );
}

export default async function Dashboard() {
  const me = await requireMember();
  const d = await memberDashboard(me.id);
  const unread = d.messages.filter((x) => !x.read_at);
  if (unread.length) await q('UPDATE notifications SET read_at = $1 WHERE member_id = $2 AND read_at IS NULL', [Date.now(), me.id]);
  const first = d.m.full_name.split(' ')[0];
  const left = Math.max(0, d.s.loan_min_months - d.streak);

  return (
    <AppShell me={me}>
      {/* Hero: who she is, what she has saved, this month */}
      <section className="hero-bg rise relative overflow-hidden rounded-4xl p-6 text-white shadow-lift" aria-label="My savings">
        <p className="text-lg text-white/85">{greeting()},</p>
        <h1 className="font-display text-[2.1rem] leading-tight">{first}</h1>
        <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-base font-semibold ring-1 ring-white/25">Member ID <strong className="tracking-wide">{d.m.member_no}</strong></p>
        <div className="mt-6">
          <p className="text-base font-semibold text-white/80">My Total Contributions</p>
          <p className="font-display text-5xl leading-none">{naira(d.total)}</p>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-base text-white/85">{monthLabel(d.month)}:</span>
          {d.status === 'paid' && <span className="pill bg-white text-ok"><CheckCircle2 size={18} /> Paid</span>}
          {d.status === 'pending' && <span className="pill bg-gold-light text-plum-dark"><Clock3 size={18} /> Pending Confirmation</span>}
          {d.status === 'unpaid' && <span className="pill bg-white text-bad"><XCircle size={18} /> Not Yet Paid</span>}
        </div>
        <div className="mt-6">
          {d.status === 'unpaid'
            ? <Link href="/pay" className="btn btn-big bg-white text-plum shadow-lg hover:bg-blush"><Wallet size={24} /> PAY THIS MONTH</Link>
            : <p className="rounded-2xl bg-white/12 p-4 text-lg ring-1 ring-white/20">{d.status === 'paid' ? `You have paid for ${monthLabel(d.month)}. Thank you!` : 'Your receipt is with the admin for confirmation.'}</p>}
        </div>
      </section>

      {unread.length > 0 && (
        <section aria-label="New messages" className="mt-5 space-y-3">
          {unread.map((n) => (
            <div key={n.id} role="status" className={`rise ${n.kind === 'rejected' ? 'alert-bad' : n.kind === 'approved' ? 'alert-ok' : 'alert-warn'}`}>
              {n.kind === 'approved' ? <CheckCircle2 className="mt-0.5 shrink-0 text-ok" /> : n.kind === 'rejected' ? <XCircle className="mt-0.5 shrink-0 text-bad" /> : <Bell className="mt-0.5 shrink-0 text-warn" />}
              <div><p className="font-bold">{n.title}</p><p>{n.body}</p></div>
            </div>
          ))}
        </section>
      )}
      {d.lastRejected && (
        <p role="alert" className="alert-bad mt-5"><XCircle className="mt-0.5 shrink-0 text-bad" /> <span>Your receipt for {monthLabel(d.month)} was not accepted: {d.lastRejected.reject_reason}. Please upload it again.</span></p>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Tile title="Shares" tone="bg-lilac" icon={<Gem size={22} className="text-plum" />}>{d.shares.paidUnits} of {d.shares.units}<span className="block text-base font-semibold text-ink/70">{d.shares.units === 1 ? 'unit' : 'units'} paid</span></Tile>
        <Tile title="My Monthly Plan" tone="bg-blush" icon={<Wallet size={22} className="text-berry" />}>
          {d.m.plan_kobo ? <>{naira(d.m.plan_kobo)}<span className="block text-base font-semibold text-ink/70">{d.m.plan_name}</span></> : <span className="text-lg">Not assigned yet</span>}
        </Tile>
        <Tile title="Next Due Date" tone="bg-gold-soft" icon={<CalendarClock size={22} className="text-warn" />}>
          {fmtShort(d.next)}{d.overdue && <span className="mt-1 block"><span className="pill-unpaid text-sm">Overdue</span></span>}
        </Tile>
        <Tile title="Months in a row" tone="bg-ok-soft" icon={<Flame size={22} className="text-ok" />}>{d.streak} {d.streak === 1 ? 'month' : 'months'}</Tile>
      </div>

      {/* Shares: every member must buy at least one unit; the bonus needs one within the first months */}
      <section className="card rise mt-5 overflow-hidden p-0" aria-labelledby="shares">
        <div className="bg-gradient-to-br from-gold-soft to-blush p-5">
          <p className="eyebrow flex items-center gap-2"><Gem size={16} /> My shares</p>
          <h2 id="shares" className="h2 mt-1">{d.shares.units} {d.shares.units === 1 ? 'unit' : 'units'} · {naira(d.shares.totalKobo)}</h2>
          <p className="mt-1 text-base muted">One unit is {naira(d.shares.unitKobo)}. Paid: {naira(d.shares.paidKobo)}{d.shares.remainingKobo > 0 && <> · Left to pay: <strong className="text-plum">{naira(d.shares.remainingKobo)}</strong></>}</p>
        </div>
        <div className="space-y-3 p-5 text-lg">
          {d.shares.bonus === 'not yet' && <p className="alert-warn"><CalendarClock className="mt-0.5 shrink-0 text-warn" /> <span>Buy at least one unit by <strong>{fmtShort(d.shares.deadline)}</strong> to get the bonus from the share capital. After that date there is no bonus, and one unit will be taken from your savings.</span></p>}
          {d.shares.bonus === 'on track' && <p className="alert-ok"><CheckCircle2 className="mt-0.5 shrink-0 text-ok" /> <span>You will share in the share-capital bonus.{d.shares.remainingUnits > 0 && <> Pay for the rest of your units by {fmtShort(d.shares.deadline)}.</>}</span></p>}
          {d.shares.bonus === 'missed' && <p className="alert-bad"><XCircle className="mt-0.5 shrink-0 text-bad" /> <span>Your first {d.s.share_months} months have passed without shares, so there is no bonus, and one unit will be taken from your savings.</span></p>}
          {d.shares.pending
            ? <p className="alert-warn"><Clock3 className="mt-0.5 shrink-0 text-warn" /> <span>Your share receipt ({naira(d.shares.pending.amount_kobo)}) is waiting for confirmation.</span></p>
            : d.shares.remainingUnits > 0 && <Link href="/shares" className="btn-primary btn-big"><Gem size={22} /> PAY FOR SHARES</Link>}
          {d.shares.remainingUnits === 0 && !d.shares.pending && <Link href="/shares" className="btn-secondary w-full">Buy more units</Link>}
        </div>
      </section>

      {/* Loans: progress now, the feature later */}
      <section className="card rise mt-5" aria-labelledby="loan">
        <div className="flex items-center gap-4">
          <ProgressRing value={d.streak} max={d.s.loan_min_months} />
          <div>
            <p className="eyebrow">Loan eligibility</p>
            <h2 id="loan" className="h2 mt-1">{d.eligible ? 'You are eligible!' : `${left} more ${left === 1 ? 'month' : 'months'} to go`}</h2>
            <p className="mt-1 text-base muted">{d.eligible ? 'Well done for paying every month.' : `Pay every month for ${d.s.loan_min_months} months in a row to qualify.`}</p>
          </div>
        </div>
        <button type="button" disabled aria-disabled="true" aria-describedby="loan-soon" className="btn btn-big mt-5 cursor-not-allowed border-2 border-dashed border-berry/40 bg-blush text-berry disabled:opacity-100">
          <HandCoins size={22} className="shrink-0" /> <span className="whitespace-nowrap">GET A LOAN</span> <span className="pill whitespace-nowrap bg-gold px-2.5 text-sm text-white"><Lock size={14} /> Coming soon</span>
        </button>
        <p id="loan-soon" className="mt-2 text-center text-base muted">Loans will open here soon.</p>
      </section>

      <section className="mt-5 grid grid-cols-2 gap-3" aria-label="My Benefits">
        <div className="card-flat rise flex flex-col gap-2 shadow-soft">
          <HeartPulse className="text-rose" size={28} />
          <p className="text-base font-semibold muted">Health insurance</p>
          <p className="text-lg font-extrabold">{d.m.insurance_status}</p>
        </div>
        <div className="card-flat rise flex flex-col gap-2 shadow-soft">
          <HandCoins className="text-plum" size={28} />
          <p className="text-base font-semibold muted">Loan status</p>
          <p className="text-lg font-extrabold">{d.eligible ? 'Eligible' : 'Not yet eligible'}</p>
        </div>
      </section>

      <div className="mt-5"><InstallApp /></div>

      <section className="mt-8" aria-labelledby="ann">
        <h2 id="ann" className="h2 flex items-center gap-2"><Megaphone className="text-berry" size={24} /> Announcements</h2>
        {d.announcements.length === 0 ? <p className="card-flat mt-3 muted">No announcements right now.</p> : (
          <ul className="mt-3 space-y-3">
            {d.announcements.map((a) => (
              <li key={a.id} className="card rise border-l-4 border-l-rose">
                <p className="text-xl font-bold">{a.title}</p><p className="mt-1 whitespace-pre-line">{a.body}</p><p className="mt-2 text-base muted">{fmtMs(a.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8" aria-labelledby="hist">
        <h2 id="hist" className="h2 flex items-center gap-2"><Receipt className="text-berry" size={24} /> My Payment History</h2>
        {d.payments.length === 0 ? (
          <div className="card-flat mt-3 flex items-center gap-3"><p className="muted">No payments yet. Your first one will appear here.</p></div>
        ) : (
          <ul className="mt-3 space-y-3">
            {d.payments.map((p) => (
              <li key={p.id} className="card-flat flex items-center gap-4 shadow-soft">
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${p.status === 'approved' ? 'bg-ok-soft text-ok' : p.status === 'pending' ? 'bg-warn-soft text-warn' : 'bg-bad-soft text-bad'}`}>
                  {p.status === 'approved' ? <CheckCircle2 /> : p.status === 'pending' ? <Clock3 /> : <XCircle />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-2"><span className="text-lg font-bold">{monthLabel(p.month)}</span><span className="text-lg font-extrabold">{naira(p.amount_kobo)}</span></p>
                  <p className="text-base muted">{p.status === 'approved' ? 'Paid' : p.status === 'pending' ? 'Pending' : 'Rejected'} · {fmtDate(p.paid_on)}{p.method === 'cash' ? ' · Cash' : ''}</p>
                  {p.receipt_no && <p className="text-base">Receipt <strong>{p.receipt_no}</strong></p>}
                  {p.status === 'rejected' && p.reject_reason && <p className="text-base text-bad">{p.reject_reason}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {d.messages.length > 0 && (
        <section className="mt-8" aria-labelledby="msg">
          <h2 id="msg" className="h2 flex items-center gap-2"><Bell className="text-berry" size={24} /> My Messages</h2>
          <ul className="mt-3 space-y-2">
            {d.messages.map((n) => <li key={n.id} className="card-flat shadow-soft"><p className="font-bold">{n.title}</p><p>{n.body}</p><p className="mt-1 text-base muted">{fmtMs(n.created_at)}</p></li>)}
          </ul>
        </section>
      )}

      <Link href="/profile" className="btn-secondary btn-big mt-8">My profile <ArrowRight size={20} /></Link>
    </AppShell>
  );
}
