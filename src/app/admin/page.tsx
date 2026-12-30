import Link from 'next/link';
import { ChevronLeft, ChevronRight, Coins, PiggyBank, Users, ReceiptText, CheckCircle2, Clock3, XCircle, AlertTriangle, PhoneOff, Layers, KeyRound, Activity, TrendingUp, UserPlus, Gem } from 'lucide-react';
import { monthBoard, totals, collectionsByMonth, recentActivity, attention } from '@/lib/data';
import { START_MONTH, trackingMonth, addMonths, monthLabel, naira } from '@/lib/core';
import { CollectionsChart } from '@/components/CollectionsChart';

const ago = (ms: string) => {
  const s = (Date.now() - Number(ms)) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(Number(ms)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' });
};
const words = (a: string) => a.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export default async function AdminHome({ searchParams }: { searchParams: { m?: string } }) {
  const cur = trackingMonth();
  const month = /^\d{4}-\d{2}$/.test(searchParams.m || '') && searchParams.m! >= START_MONTH ? searchParams.m! : cur;
  const [board, t, chart, log, att] = await Promise.all([monthBoard(month), totals(month), collectionsByMonth(month), recentActivity(), attention()]);
  const groups = { paid: board.filter((b) => b.status === 'paid'), pending: board.filter((b) => b.status === 'pending'), unpaid: board.filter((b) => b.status === 'unpaid') };
  const pct = board.length ? Math.round((groups.paid.length / board.length) * 100) : 0;
  const prev = chart[chart.length - 2]?.kobo || 0;
  const change = prev ? Math.round(((t.month - prev) / prev) * 100) : null;
  const meta = {
    pending: { title: 'Pending confirmation', Icon: Clock3, tone: 'text-warn bg-warn-soft' },
    unpaid: { title: 'Not paid', Icon: XCircle, tone: 'text-bad bg-bad-soft' },
    paid: { title: 'Paid', Icon: CheckCircle2, tone: 'text-ok bg-ok-soft' },
  } as const;
  const todo = [
    att.registrations > 0 && { href: '/admin/registrations', Icon: UserPlus, text: `${att.registrations} new registration${att.registrations === 1 ? '' : 's'} to confirm`, tone: 'bg-ok-soft text-ok' },
    t.pending > 0 && { href: '/admin/receipts', Icon: ReceiptText, text: `${t.pending} receipt${t.pending === 1 ? '' : 's'} waiting for you`, tone: 'bg-rose/10 text-berry' },
    att.pastDeadline > 0 && { href: '/admin/members?f=shares', Icon: Gem, text: `${att.pastDeadline} member${att.pastDeadline === 1 ? ' is' : 's are'} past the shares window with no shares`, tone: 'bg-gold-soft text-warn' },
    att.placeholders > 0 && { href: '/admin/members', Icon: PhoneOff, text: `${att.placeholders} member${att.placeholders === 1 ? ' needs' : 's need'} a real phone number`, tone: 'bg-bad-soft text-bad' },
    att.noPlan > 0 && { href: '/admin/members', Icon: Layers, text: `${att.noPlan} member${att.noPlan === 1 ? ' has' : 's have'} no plan, so cannot pay`, tone: 'bg-warn-soft text-warn' },
    att.neverSigned > 0 && { href: '/admin/reminders', Icon: KeyRound, text: `${att.neverSigned} member${att.neverSigned === 1 ? ' has' : 's have'} not signed in yet`, tone: 'bg-lilac text-plum' },
  ].filter(Boolean) as { href: string; Icon: typeof ReceiptText; text: string; tone: string }[];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="h1">{monthLabel(month)}</h1>
        </div>
        <div className="flex items-center gap-2">
          {month > START_MONTH ? <Link aria-label="Previous month" className="grid h-12 w-12 place-items-center rounded-full bg-white text-plum shadow-soft no-underline" href={`/admin?m=${addMonths(month, -1)}`}><ChevronLeft /></Link> : <span className="h-12 w-12" aria-hidden="true" />}
          {month < cur
            ? <Link aria-label="Next month" className="grid h-12 w-12 place-items-center rounded-full bg-white text-plum shadow-soft no-underline" href={`/admin?m=${addMonths(month, 1)}`}><ChevronRight /></Link>
            : <span className="grid h-12 place-items-center rounded-full bg-white px-4 text-sm font-bold text-berry shadow-soft">This month</span>}
        </div>
      </div>

      {/* KPI row */}
      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <div className="hero-bg rise col-span-2 rounded-3xl p-5 text-white shadow-lift xl:col-span-1">
          <p className="flex items-center gap-2 text-base text-white/80"><Coins size={18} /> Collected this month</p>
          <p className="mt-1 font-display text-4xl leading-none">{naira(t.month)}</p>
          {change !== null && <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-sm font-semibold"><TrendingUp size={14} /> {change >= 0 ? '+' : ''}{change}% on last month</p>}
        </div>
        {[
          { label: 'Collected overall', value: naira(t.all), Icon: PiggyBank, tone: 'bg-lilac text-plum' },
          { label: 'Members paid', value: `${groups.paid.length} / ${board.length}`, Icon: Users, tone: 'bg-ok-soft text-ok', bar: pct },
          { label: 'Receipts to check', value: String(t.pending), Icon: ReceiptText, tone: 'bg-blush text-berry' },
        ].map(({ label, value, Icon, tone, bar }) => (
          <div key={label} className="card rise p-4">
            <span className={`grid h-10 w-10 place-items-center rounded-2xl ${tone}`}><Icon size={22} /></span>
            <p className="mt-2 text-base font-semibold muted">{label}</p>
            <p className="text-2xl font-extrabold">{value}</p>
            {bar !== undefined && <div className="mt-2 h-2 overflow-hidden rounded-full bg-ok-soft"><div className="h-full rounded-full bg-ok" style={{ width: `${bar}%` }} /></div>}
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <section className="card rise lg:col-span-2" aria-labelledby="chart">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="chart" className="h2">Collections</h2><span className="text-base muted">last 6 months</span>
          </div>
          <div className="mt-4"><CollectionsChart rows={chart} current={month} /></div>
        </section>

        <section className="card rise" aria-labelledby="todo">
          <h2 id="todo" className="h2 flex items-center gap-2"><AlertTriangle className="text-gold" size={22} /> Needs your attention</h2>
          {todo.length === 0 ? <p className="mt-3 flex items-center gap-2 text-lg text-ok"><CheckCircle2 /> All clear. Nothing waiting.</p> : (
            <ul className="mt-3 space-y-2">
              {todo.map(({ href, Icon, text, tone }) => (
                <li key={text}><Link href={href} className="flex min-h-[52px] items-center gap-3 rounded-2xl p-2 text-base font-semibold text-ink no-underline hover:bg-cream">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={20} /></span><span className="flex-1">{text}</span><ChevronRight size={18} className="text-ink/40" />
                </Link></li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {(['pending', 'unpaid', 'paid'] as const).map((k) => {
            const { title, Icon, tone } = meta[k];
            return (
              <section key={k} className="card rise" aria-labelledby={`g-${k}`}>
                <h2 id={`g-${k}`} className="flex items-center gap-2 text-xl font-bold"><span className={`grid h-9 w-9 place-items-center rounded-full ${tone}`}><Icon size={20} /></span>{title} <span className="muted font-semibold">({groups[k].length})</span></h2>
                {groups[k].length === 0 ? <p className="mt-2 muted">None.</p> : (
                  <ul className="mt-3 divide-y divide-plum/10">
                    {groups[k].map((b) => (
                      <li key={b.id}>
                        <Link href={`/admin/members/${b.id}`} className="flex min-h-[56px] items-center gap-3 py-2 no-underline">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-plum to-berry font-bold text-white">{b.full_name.charAt(0)}</span>
                          <span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold text-ink">{b.full_name}</span><span className="block text-sm muted">{b.member_no}</span></span>
                          <span className="text-base font-bold text-ink">{b.plan_kobo ? naira(b.plan_kobo) : <span className="text-bad">No plan</span>}</span>
                          <ChevronRight size={18} className="text-ink/40" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
        <section className="card rise self-start" aria-labelledby="log">
          <h2 id="log" className="h2 flex items-center gap-2"><Activity className="text-berry" size={22} /> Recent activity</h2>
          {log.length === 0 ? <p className="mt-2 muted">No admin activity yet.</p> : (
            <ol className="relative mt-4 space-y-4 border-l-2 border-lilac pl-5">
              {log.map((a) => (
                <li key={a.id} className="relative">
                  <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-berry ring-4 ring-white" />
                  <p className="text-base font-semibold">{words(a.action)}{a.target ? <span className="font-normal muted"> · {a.target}</span> : null}</p>
                  <p className="text-sm muted">{a.admin || 'Admin'} · {ago(a.at)}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
