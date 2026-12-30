import { Phone, IdCard, Briefcase, LogOut, CheckCircle2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { InstallApp } from '@/components/InstallApp';
import { requireMember } from '@/lib/auth';
import { memberDashboard } from '@/lib/data';
import { displayPhone } from '@/lib/core';
import { ProfileForm } from './ProfileForm';

export const dynamic = 'force-dynamic';

export default async function ProfilePage({ searchParams }: { searchParams: { saved?: string } }) {
  const me = await requireMember();
  const { m } = await memberDashboard(me.id);
  return (
    <AppShell me={me}>
      <section className="hero-bg rise relative overflow-hidden rounded-4xl p-6 text-center text-white shadow-lift">
        {m.photo_file_id
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={`/api/files/${m.photo_file_id}`} alt="Your photo" className="mx-auto h-28 w-28 rounded-full object-cover ring-4 ring-white/70" />
          : <div aria-hidden="true" className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-white/20 font-display text-5xl ring-4 ring-white/40">{m.full_name.charAt(0)}</div>}
        <h1 className="mt-4 font-display text-3xl">{m.full_name}</h1>
        <p className="mt-1 text-white/85">{m.business_type || 'Member'}</p>
      </section>
      {searchParams.saved && <p role="status" className="alert-ok mt-4"><CheckCircle2 className="mt-0.5 shrink-0 text-ok" /> Your profile is saved.</p>}
      <dl className="card mt-5 divide-y divide-plum/10 p-0">
        <div className="flex items-center gap-4 p-4"><IdCard className="text-berry" /><div><dt className="text-base muted">Member ID</dt><dd className="text-lg font-bold">{m.member_no}</dd></div></div>
        <div className="flex items-center gap-4 p-4"><Phone className="text-berry" /><div><dt className="text-base muted">Phone</dt><dd className="text-lg font-bold">{displayPhone(m.phone)}</dd></div></div>
        <div className="flex items-center gap-4 p-4"><Briefcase className="text-berry" /><div><dt className="text-base muted">Business</dt><dd className="text-lg font-bold">{m.business_type || 'Not added yet'}</dd></div></div>
      </dl>
      <p className="mt-3 px-1 text-base muted">To change your name or phone number, please ask the admin.</p>
      <div className="card mt-5"><h2 className="h2 mb-4">Update my profile</h2><ProfileForm business={m.business_type || ''} /></div>
      <div className="mt-5"><InstallApp /></div>
      <form action="/logout" method="post" className="mt-6"><button className="btn-secondary btn-big text-bad"><LogOut size={22} /> Sign out</button></form>
    </AppShell>
  );
}
