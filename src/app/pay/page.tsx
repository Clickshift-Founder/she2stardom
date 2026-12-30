import Link from 'next/link';
import { Landmark, Upload, CheckCircle2, Clock3, Info, PartyPopper, ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CopyButton } from '@/components/CopyButton';
import { requireMember } from '@/lib/auth';
import { memberDashboard } from '@/lib/data';
import { naira, monthLabel, lagosDate } from '@/lib/core';
import { PayForm } from './PayForm';

export const dynamic = 'force-dynamic';

function State({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="card rise p-7 text-center">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-lilac to-blush">{icon}</div>
      <h1 className="h1 mt-4">{title}</h1>
      <div className="mt-3 text-lg">{children}</div>
      <Link href="/dashboard" className="btn-primary btn-big mt-6"><ArrowLeft size={20} /> Back to my dashboard</Link>
    </div>
  );
}

export default async function PayPage({ searchParams }: { searchParams: { sent?: string } }) {
  const me = await requireMember();
  const d = await memberDashboard(me.id);

  if (searchParams.sent) return <AppShell me={me}><State icon={<PartyPopper size={40} className="text-berry" />} title="Receipt sent!">Thank you. Your status is now <strong>Pending Confirmation</strong>. The admin will check the bank account and confirm your payment. You will see a message here.</State></AppShell>;
  if (d.status === 'paid') return <AppShell me={me}><State icon={<CheckCircle2 size={40} className="text-ok" />} title="All paid">You have already paid for {monthLabel(d.month)}. Thank you!</State></AppShell>;
  if (d.status === 'pending') return <AppShell me={me}><State icon={<Clock3 size={40} className="text-warn" />} title="Waiting for confirmation">Your receipt for this month is with the admin. You can upload again only if it is rejected.</State></AppShell>;
  if (!d.m.plan_kobo) return <AppShell me={me}><State icon={<Info size={40} className="text-plum" />} title="No plan yet">You have not been given a monthly plan yet. Please contact the admin.</State></AppShell>;

  const bank = d.s.account_number && d.s.bank_name;
  return (
    <AppShell me={me}>
      <p className="eyebrow">Monthly contribution</p>
      <h1 className="h1 mt-1">Pay for {monthLabel(d.month)}</h1>

      <ol className="mt-5 space-y-5">
        <li className="card rise overflow-hidden p-0" aria-labelledby="s1">
          <div className="hero-bg p-5 text-white">
            <p className="flex items-center gap-2 text-base font-bold uppercase tracking-widest text-gold-light"><Landmark size={18} /> Step 1</p>
            <h2 id="s1" className="mt-1 font-display text-2xl">Transfer to the cooperative</h2>
            <p className="mt-4 text-base text-white/80">Your monthly plan</p>
            <p className="font-display text-5xl leading-none">{naira(d.m.plan_kobo)}</p>
          </div>
          <div className="p-5">
            {bank ? (
              <dl className="space-y-4">
                <div><dt className="text-base muted">Bank</dt><dd className="text-xl font-bold">{d.s.bank_name}</dd></div>
                <div><dt className="text-base muted">Account name</dt><dd className="text-xl font-bold">{d.s.account_name}</dd></div>
                <div className="rounded-2xl bg-lilac p-4">
                  <dt className="text-base muted">Account number</dt>
                  <dd className="mt-1 flex flex-wrap items-center justify-between gap-3"><span className="text-3xl font-extrabold tracking-[0.12em] text-plum-dark">{d.s.account_number}</span><CopyButton text={d.s.account_number} label="Copy" /></dd>
                </div>
              </dl>
            ) : <p className="alert-warn"><Info className="mt-0.5 shrink-0 text-warn" /> Bank details are not set yet. Please contact the admin.</p>}
            <div className="mt-4 rounded-2xl border-2 border-dashed border-gold bg-gold-soft p-4">
              <p className="text-lg">In the transfer <strong>narration</strong> (description), write your Member ID:</p>
              <p className="mt-1 flex flex-wrap items-center justify-between gap-3"><span className="text-3xl font-extrabold tracking-wide text-plum-dark">{d.m.member_no}</span><CopyButton text={d.m.member_no} label="Copy ID" /></p>
            </div>
          </div>
        </li>

        <li className="card rise" aria-labelledby="s2">
          <p className="flex items-center gap-2 text-base font-bold uppercase tracking-widest text-berry"><Upload size={18} /> Step 2</p>
          <h2 id="s2" className="h2 mt-1">I HAVE PAID: upload my receipt</h2>
          <div className="mt-4"><PayForm amount={String(Number(d.m.plan_kobo) / 100)} today={lagosDate()} /></div>
        </li>
      </ol>
    </AppShell>
  );
}
