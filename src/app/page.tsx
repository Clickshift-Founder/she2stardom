import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PiggyBank, HandCoins, TrendingUp, HeartPulse, HeartHandshake, Gem, ClipboardList, Landmark, BadgeCheck, LogIn, ArrowRight, MessageCircleHeart } from 'lucide-react';
import { currentMember } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { q } from '@/lib/db';
import { naira, whatsappLink } from '@/lib/core';
import { InstallApp } from '@/components/InstallApp';

export const dynamic = 'force-dynamic';

const GAINS = [
  { Icon: PiggyBank, title: 'Structured savings', body: 'Save a fixed amount every month and watch your total grow, with a receipt for every payment.' },
  { Icon: HandCoins, title: 'Low-interest loans', body: 'Members who save consistently can borrow at a low rate when they need it.' },
  { Icon: TrendingUp, title: 'Grow your business', body: 'Business classes for small-scale women entrepreneurs.' },
  { Icon: HeartPulse, title: 'Health insurance', body: 'Access to a health insurance (HMO) scheme for members.' },
  { Icon: HeartHandshake, title: 'Sisterhood', body: 'Mental and emotional support from women who walk with you.' },
];

export default async function Home() {
  if (await currentMember()) redirect('/dashboard');
  const [s, plans] = await Promise.all([getSettings(), q<{ id: number; name: string; amount_kobo: string }>('SELECT id, name, amount_kobo FROM plans WHERE active ORDER BY amount_kobo')]);
  const join = <Link href="/join" className="btn-primary btn-big">Join the cooperative <ArrowRight size={22} /></Link>;
  return (
    <div className="min-h-screen soft-bg">
      <header className="hero-bg relative overflow-hidden pb-16 pt-safe text-white">
        <div className="pointer-events-none absolute -left-16 bottom-0 h-48 w-48 rounded-full bg-rose/30 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-3xl px-5 pt-6">
          <div className="flex items-center justify-between gap-3">
            <div><p className="font-display text-2xl leading-none">She2Stardom</p><p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-light">Cooperative</p></div>
            <Link href="/login" className="btn btn-sm whitespace-nowrap bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25"><LogIn size={18} /> Sign in</Link>
          </div>
          <h1 className="mt-10 font-display text-[2.6rem] leading-[1.05] sm:text-6xl">By Women,<br /><span className="italic text-gold-light">For Women.</span></h1>
          <p className="mt-5 max-w-xl text-xl text-white/90">She2Stardom is a savings and loans cooperative of the Strong Women Network. Women save together, own the cooperative together, and lift each other up. Creating a world where every woman thrives.</p>
          <div className="mt-7 max-w-sm">{join}</div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-3xl space-y-12 px-4 pb-16 pt-10">
        <section aria-labelledby="gain">
          <p className="eyebrow">What you gain</p>
          <h2 id="gain" className="h1 mt-1">Save. Borrow. Grow. Belong.</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {GAINS.map(({ Icon, title, body }) => (
              <li key={title} className="card flex gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-lilac to-blush text-berry" aria-hidden="true"><Icon size={24} /></span>
                <div><h3 className="text-xl font-bold text-plum">{title}</h3><p className="mt-1 text-lg">{body}</p></div>
              </li>))}
          </ul>
        </section>

        {plans.length > 0 && (
          <section aria-labelledby="plans">
            <p className="eyebrow">Monthly plans</p>
            <h2 id="plans" className="h1 mt-1">Save what fits your pocket</h2>
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {plans.map((p) => <li key={p.id} className="card text-center"><p className="text-lg font-semibold muted">{p.name}</p><p className="mt-1 font-display text-3xl text-plum">{naira(p.amount_kobo)}</p><p className="muted">a month</p></li>)}
            </ul>
            <p className="mt-3 text-lg muted">None of these fits? Tell us what you can afford when you register.</p>
          </section>)}

        <section aria-labelledby="shares" className="card overflow-hidden p-0">
          <div className="bg-gradient-to-br from-gold-soft to-blush p-6">
            <p className="flex items-center gap-2 eyebrow"><Gem size={18} /> Shares</p>
            <h2 id="shares" className="h1 mt-1">Every member is an owner</h2>
            <p className="mt-3 text-lg">Every member must buy shares in the cooperative. <strong>One unit is {naira(s.share_unit_kobo)}</strong>, and you choose how many units you want.</p>
          </div>
          <ul className="space-y-3 p-6 text-lg">
            <li className="flex gap-3"><BadgeCheck className="mt-1 shrink-0 text-ok" size={22} /><span>Buy <strong>at least one unit within {s.share_months} months</strong> of joining, and you share in the bonus from the share capital.</span></li>
            <li className="flex gap-3"><BadgeCheck className="mt-1 shrink-0 text-warn" size={22} /><span>After {s.share_months} months there is no bonus, and if you still have no shares, one unit is taken from your savings.</span></li>
          </ul>
        </section>

        <section aria-labelledby="how">
          <p className="eyebrow">How to join</p>
          <h2 id="how" className="h1 mt-1">Three simple steps</h2>
          <ol className="mt-5 space-y-3">
            {[
              { Icon: ClipboardList, t: 'Fill the registration form', b: 'Your details, next of kin, a means of identification, your plan and your shares.' },
              { Icon: Landmark, t: `Pay the registration fee${s.reg_fee_kobo ? ` of ${naira(s.reg_fee_kobo)}` : ''}`, b: 'Transfer it, then send your receipt to the admin on WhatsApp.' },
              { Icon: BadgeCheck, t: 'Get confirmed and sign in', b: 'Once the admin confirms your payment, sign in with your phone number and date of birth.' },
            ].map(({ Icon, t, b }, i) => (
              <li key={t} className="card flex gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-plum text-white" aria-hidden="true"><Icon size={22} /></span>
                <div><h3 className="text-xl font-bold text-plum"><span className="sr-only">Step {i + 1}: </span>{t}</h3><p className="mt-1 text-lg">{b}</p></div>
              </li>))}
          </ol>
          <div className="mt-6 space-y-3">
            {join}
            <a href={s.constitution_url} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-big">Read the constitution</a>
            {s.help_whatsapp && <a className="btn-secondary btn-big" href={whatsappLink(s.help_whatsapp, 'Hello, I would like to know more about the She2Stardom Cooperative.')} target="_blank" rel="noopener noreferrer"><MessageCircleHeart size={22} /> Questions? Talk to a person</a>}
          </div>
        </section>

        <InstallApp />
        <p className="text-center text-base muted">A Strong Women Network initiative · Built by women, for women.</p>
      </main>
    </div>
  );
}
