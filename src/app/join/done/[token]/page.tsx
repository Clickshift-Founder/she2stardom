import { notFound } from 'next/navigation';
import Link from 'next/link';
import { PartyPopper, Landmark, MessageCircleHeart, Clock3, CheckCircle2, XCircle, Info } from 'lucide-react';
import { PublicShell } from '@/components/PublicShell';
import { CopyButton } from '@/components/CopyButton';
import { getSettings, regAccount } from '@/lib/settings';
import { registrationByToken } from '@/lib/registration';
import { naira, regRef, whatsappLink } from '@/lib/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pay your registration fee · She2Stardom', robots: { index: false } };

export default async function JoinDone({ params }: { params: { token: string } }) {
  const r = await registrationByToken(params.token);
  if (!r) notFound();
  const s = await getSettings();
  const acct = regAccount(s);
  const ref = regRef(r.id);
  const first = r.full_name.split(' ')[0];
  const help = s.help_whatsapp;
  const msg = `Hello, I am ${r.full_name} and I have registered for She2Stardom Cooperative (${ref}). Here is my registration fee receipt:`;

  if (r.status === 'approved') return (
    <PublicShell title={`Welcome, ${first}!`} intro="Your registration is confirmed.">
      <p className="alert-ok"><CheckCircle2 className="mt-0.5 shrink-0 text-ok" /> You are now a member. Sign in with your phone number and date of birth, then create your PIN.</p>
      <Link href="/login" className="btn-primary btn-big mt-5">Sign in</Link>
    </PublicShell>);
  if (r.status === 'declined') return (
    <PublicShell title="Registration not confirmed" intro={ref}>
      <p className="alert-bad"><XCircle className="mt-0.5 shrink-0 text-bad" /> {r.decline_reason || 'The admin could not confirm your registration.'}</p>
      {help && <a className="btn-primary btn-big mt-5" href={whatsappLink(help, `Hello, about my She2Stardom registration ${ref}:`)} target="_blank" rel="noopener noreferrer"><MessageCircleHeart size={22} /> Talk to a person</a>}
    </PublicShell>);

  return (
    <PublicShell title={`Thank you, ${first}!`} intro={<>We have your registration. Your reference is <strong className="text-plum">{ref}</strong>. One last step: pay the registration fee.</>}>
      <div className="overflow-hidden rounded-3xl ring-1 ring-plum/10">
        <div className="hero-bg p-5 text-white">
          <p className="flex items-center gap-2 text-base font-bold uppercase tracking-widest text-gold-light"><Landmark size={18} /> Registration fee</p>
          <p className="mt-2 font-display text-5xl leading-none">{s.reg_fee_kobo ? naira(s.reg_fee_kobo) : '—'}</p>
          {!s.reg_fee_kobo && <p className="mt-2 text-white/80">Ask the admin for the amount.</p>}
        </div>
        <div className="bg-white p-5">
          {acct.number ? (
            <dl className="space-y-4">
              <div><dt className="text-base muted">Bank</dt><dd className="text-xl font-bold">{acct.bank}</dd></div>
              <div><dt className="text-base muted">Account name</dt><dd className="text-xl font-bold">{acct.name}</dd></div>
              <div className="rounded-2xl bg-lilac p-4"><dt className="text-base muted">Account number</dt>
                <dd className="mt-1 flex flex-wrap items-center justify-between gap-3"><span className="text-3xl font-extrabold tracking-[0.12em] text-plum-dark">{acct.number}</span><CopyButton text={acct.number} label="Copy" /></dd></div>
            </dl>
          ) : <p className="alert-warn"><Info className="mt-0.5 shrink-0 text-warn" /> The account details are not set yet. Please talk to the admin.</p>}
          <div className="mt-4 rounded-2xl border-2 border-dashed border-gold bg-gold-soft p-4">
            <p className="text-lg">In the transfer <strong>narration</strong>, write your reference:</p>
            <p className="mt-1 flex flex-wrap items-center justify-between gap-3"><span className="text-3xl font-extrabold tracking-wide text-plum-dark">{ref}</span><CopyButton text={ref} label="Copy" /></p>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <h2 className="h2">After you pay</h2>
        <p className="text-lg">Send your receipt to the admin on WhatsApp. When the admin confirms it, your account goes live and you can sign in.</p>
        {help ? <>
          <a className="btn-primary btn-big" href={whatsappLink(help, msg)} target="_blank" rel="noopener noreferrer"><PartyPopper size={22} /> Send my receipt on WhatsApp</a>
          <a className="btn-secondary btn-big" href={whatsappLink(help, `Hello, I need help with my She2Stardom registration (${ref}).`)} target="_blank" rel="noopener noreferrer"><MessageCircleHeart size={22} /> Talk to a person</a>
        </> : <p className="alert-warn"><Info className="mt-0.5 shrink-0 text-warn" /> The admin's WhatsApp number is not set yet.</p>}
      </div>

      <div className="mt-6 rounded-2xl bg-lilac p-4 text-lg">
        <p className="flex items-center gap-2 font-bold text-plum"><Clock3 size={20} /> Your shares</p>
        <p className="mt-1">You chose {r.share_units} {r.share_units === 1 ? 'unit' : 'units'}: <strong>{naira(r.share_units * s.share_unit_kobo)}</strong>. Pay for them from your dashboard after you sign in, within {s.share_months} months, to get the share-capital bonus.</p>
      </div>
      <p className="mt-6 text-base muted">Keep this page: bookmark it, or come back to it from the same link to see when you are confirmed.</p>
    </PublicShell>
  );
}
