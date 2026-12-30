import { redirect } from 'next/navigation';
import { PublicShell } from '@/components/PublicShell';
import { currentMember } from '@/lib/auth';
import { WelcomeForm } from './WelcomeForm';

export const dynamic = 'force-dynamic';

export default async function WelcomePage() {
  const m = await currentMember();
  if (!m) redirect('/login');
  if (m.pin_hash && m.name_confirmed) redirect('/dashboard');
  return (
    <PublicShell
      title={`Welcome, ${m.full_name.split(' ')[0]}!`}
      intro={<>Your Member ID is <strong className="text-plum">{m.member_no}</strong>. Two quick steps and you are in.</>}>
      <WelcomeForm name={m.full_name} needsPin={!m.pin_hash} />
    </PublicShell>
  );
}
