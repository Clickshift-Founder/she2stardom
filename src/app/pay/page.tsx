import Link from 'next/link';
import { Shell } from '@/components/Brand';
import { MemberNav } from '@/components/MemberNav';
import { CopyButton } from '@/components/CopyButton';
import { requireMember } from '@/lib/auth';
import { memberDashboard } from '@/lib/data';
import { naira, monthLabel, lagosDate } from '@/lib/core';
import { PayForm } from './PayForm';

export const dynamic = 'force-dynamic';

export default async function PayPage({ searchParams }: { searchParams: { sent?: string } }) {
  const me = await requireMember();
  const d = await memberDashboard(me.id);
  const back = <Link href="/dashboard" className="btn-secondary btn-big mt-6">Back to my dashboard</Link>;
  const nav = <MemberNav isAdmin={me.role === 'admin'} />;

  if (searchParams.sent) return (
    <Shell compact right={nav}><h1 className="h1">Receipt sent</h1>
      <p className="alert-ok mt-4 text-xl">Thank you. Your status is now <strong>Pending Confirmation</strong>. The admin will check the bank account and confirm your payment.</p>{back}</Shell>);
  if (d.status !== 'unpaid') return (
    <Shell compact right={nav}><h1 className="h1">Pay this month</h1>
      <p className={`${d.status === 'paid' ? 'alert-ok' : 'alert-warn'} mt-4 text-xl`}>{d.status === 'paid' ? `You have already paid for ${monthLabel(d.month)}.` : 'Your receipt for this month is waiting for confirmation. You can upload again only if the admin rejects it.'}</p>{back}</Shell>);
  if (!d.m.plan_kobo) return (
    <Shell compact right={nav}><h1 className="h1">Pay this month</h1><p className="alert-warn mt-4 text-xl">You have not been given a monthly plan yet. Please contact the admin.</p>{back}</Shell>);

  const bank = d.s.account_number && d.s.bank_name;
  return (
    <Shell compact right={nav}>
      <h1 className="h1">Pay for {monthLabel(d.month)}</h1>
      <section className="card mt-5 border-plum" aria-labelledby="howto">
        <h2 id="howto" className="h2">1. Transfer to the cooperative</h2>
        <p className="mt-3 text-lg">Your monthly plan</p>
        <p className="text-4xl font-extrabold text-plum-dark">{naira(d.m.plan_kobo)}</p>
        {bank ? (
          <dl className="mt-4 space-y-3 text-xl">
            <div><dt className="text-lg muted">Bank</dt><dd className="font-bold">{d.s.bank_name}</dd></div>
            <div><dt className="text-lg muted">Account name</dt><dd className="font-bold">{d.s.account_name}</dd></div>
            <div><dt className="text-lg muted">Account number</dt>
              <dd className="flex flex-wrap items-center gap-3"><span className="text-3xl font-extrabold tracking-wider">{d.s.account_number}</span><CopyButton text={d.s.account_number} label="Copy account number" /></dd></div>
          </dl>
        ) : <p className="alert-warn mt-4">Bank details are not set yet. Please contact the admin.</p>}
        <p className="alert-warn mt-4 text-lg">In the transfer narration (description), write your Member ID: <strong className="text-2xl">{d.m.member_no}</strong></p>
      </section>
      <section className="card mt-6" aria-labelledby="paid">
        <h2 id="paid" className="h2">2. I HAVE PAID: upload receipt</h2>
        <div className="mt-4"><PayForm amount={String(Number(d.m.plan_kobo) / 100)} today={lagosDate()} /></div>
      </section>
      {back}
    </Shell>
  );
}
