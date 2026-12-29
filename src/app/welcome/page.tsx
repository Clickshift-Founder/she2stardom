import { redirect } from 'next/navigation';
import { Shell } from '@/components/Brand';
import { currentMember } from '@/lib/auth';
import { WelcomeForm } from './WelcomeForm';

export const dynamic = 'force-dynamic';

export default async function WelcomePage() {
  const m = await currentMember();
  if (!m) redirect('/login');
  if (m.pin_hash && m.name_confirmed) redirect('/dashboard');
  return (
    <Shell>
      <h1 className="h1">Welcome, {m.full_name.split(' ')[0]}</h1>
      <p className="mt-2 text-lg">Your Member ID is <strong>{m.member_no}</strong>. Two quick steps and you are in.</p>
      <div className="card mt-6"><WelcomeForm name={m.full_name} needsPin={!m.pin_hash} /></div>
    </Shell>
  );
}
