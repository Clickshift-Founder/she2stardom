import Link from 'next/link';
import { Gem, Upload, PartyPopper, ArrowLeft, Info, Clock3 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CopyButton } from '@/components/CopyButton';
import { requireMember } from '@/lib/auth';
import { memberDashboard } from '@/lib/data';
import { naira, lagosDate } from '@/lib/core';
import { SharesForm } from './SharesForm';

export const dynamic = 'force-dynamic';

export default async function SharesPage({ searchParams }: { searchParams: { sent?: string } }) {
  const me = await requireMember();
  const d = await memberDashboard(me.id);
  const sh = d.shares;
  const back = <Link href="/dashboard" className="btn-primary btn-big mt-6"><ArrowLeft size={20} /> Back to my dashboard</Link>;
  if (searchParams.sent || sh.pending) return (
    <AppShell me={me}><div className="card rise p-7 text-center">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-lilac to-blush">{searchParams.sent ? <PartyPopper size={40} className="text-berry" /> : <Clock3 size={40} className="text-warn" />}</div>
      <h1 className="h1 mt-4">{searchParams.sent ? 'Share receipt sent!' : 'Waiting for confirmation'}</h1>
      <p className="mt-3 text-lg">The admin will check the account and confirm your shares. You will see a message on your dashboard.</p>{back}
    </div></AppShell>);
  const bank = d.s.account_number && d.s.bank_name;
  return (
    <AppShell me={me}>
      <p className="eyebrow">Shares</p>
      <h1 className="h1 mt-1">Pay for my shares</h1>
      <p className="mt-2 text-lg">You chose {sh.units} {sh.units === 1 ? 'unit' : 'units'} ({naira(sh.totalKobo)}). {sh.remainingKobo > 0 ? <>Left to pay: <strong>{naira(sh.remainingKobo)}</strong>. You can pay part now and the rest later.</> : 'All paid. You can buy more units.'}</p>
      {sh.bonus === 'not yet' && <p className="alert-warn mt-4"><Info className="mt-0.5 shrink-0 text-warn" /> Buy at least one unit by {sh.deadline} to get the share-capital bonus.</p>}
      <ol className="mt-5 space-y-5">
        <li className="card rise">
          <p className="flex items-center gap-2 text-base font-bold uppercase tracking-widest text-berry"><Gem size={18} /> Step 1</p>
          <h2 className="h2 mt-1">Transfer to the cooperative</h2>
          {bank ? (
            <dl className="mt-4 space-y-3">
              <div><dt className="text-base muted">Bank</dt><dd className="text-xl font-bold">{d.s.bank_name}</dd></div>
              <div><dt className="text-base muted">Account name</dt><dd className="text-xl font-bold">{d.s.account_name}</dd></div>
              <div className="rounded-2xl bg-lilac p-4"><dt className="text-base muted">Account number</dt>
                <dd className="mt-1 flex flex-wrap items-center justify-between gap-3"><span className="text-3xl font-extrabold tracking-[0.12em] text-plum-dark">{d.s.account_number}</span><CopyButton text={d.s.account_number} label="Copy" /></dd></div>
            </dl>) : <p className="alert-warn mt-4"><Info className="mt-0.5 shrink-0 text-warn" /> Bank details are not set yet. Please contact the admin.</p>}
          <p className="mt-4 rounded-2xl border-2 border-dashed border-gold bg-gold-soft p-4 text-lg">In the narration, write <strong>{d.m.member_no} SHARES</strong>.</p>
        </li>
        <li className="card rise">
          <p className="flex items-center gap-2 text-base font-bold uppercase tracking-widest text-berry"><Upload size={18} /> Step 2</p>
          <h2 className="h2 mt-1">Upload my receipt</h2>
          <div className="mt-4"><SharesForm unitKobo={sh.unitKobo} suggested={Math.max(1, sh.remainingUnits)} today={lagosDate()} /></div>
        </li>
      </ol>
    </AppShell>
  );
}
