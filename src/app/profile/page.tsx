import Link from 'next/link';
import { Shell } from '@/components/Brand';
import { MemberNav } from '@/components/MemberNav';
import { requireMember } from '@/lib/auth';
import { memberDashboard } from '@/lib/data';
import { displayPhone } from '@/lib/core';
import { ProfileForm } from './ProfileForm';

export const dynamic = 'force-dynamic';

export default async function ProfilePage({ searchParams }: { searchParams: { saved?: string } }) {
  const me = await requireMember();
  const { m } = await memberDashboard(me.id);
  return (
    <Shell compact right={<MemberNav isAdmin={me.role === 'admin'} />}>
      <h1 className="h1">My profile</h1>
      {searchParams.saved && <p role="status" className="alert-ok mt-4">Your profile is saved.</p>}
      <div className="card mt-5 flex items-center gap-5">
        {m.photo_file_id
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={`/api/files/${m.photo_file_id}`} alt="Your photo" className="h-24 w-24 rounded-full object-cover" />
          : <div aria-hidden="true" className="flex h-24 w-24 items-center justify-center rounded-full bg-plum text-3xl font-bold text-white">{m.full_name.charAt(0)}</div>}
        <dl className="space-y-1 text-lg">
          <div><dt className="sr-only">Name</dt><dd className="text-2xl font-bold">{m.full_name}</dd></div>
          <div><dt className="inline font-semibold">Member ID: </dt><dd className="inline">{m.member_no}</dd></div>
          <div><dt className="inline font-semibold">Phone: </dt><dd className="inline">{displayPhone(m.phone)}</dd></div>
        </dl>
      </div>
      <p className="mt-3 muted">To change your name or phone number, please ask the admin.</p>
      <div className="card mt-5"><ProfileForm business={m.business_type || ''} /></div>
      <Link href="/dashboard" className="btn-secondary btn-big mt-6">Back to my dashboard</Link>
    </Shell>
  );
}
