import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PublicShell } from '@/components/PublicShell';
import { currentMember } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { q } from '@/lib/db';
import { naira } from '@/lib/core';
import { JoinForm } from './JoinForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Join She2Stardom Cooperative' };

export default async function JoinPage() {
  if (await currentMember()) redirect('/dashboard');
  const [s, plans] = await Promise.all([getSettings(), q<{ id: number; name: string; amount_kobo: string }>('SELECT id, name, amount_kobo FROM plans WHERE active ORDER BY amount_kobo')]);
  return (
    <PublicShell title="Join the cooperative" intro={<>It takes about 5 minutes. Have a photo of your face and of your ID ready. Already a member? <Link href="/login">Sign in</Link>.</>}>
      <JoinForm plans={plans.map((p) => ({ id: p.id, name: p.name, amount: naira(p.amount_kobo) }))} unitKobo={s.share_unit_kobo} months={s.share_months} constitutionUrl={s.constitution_url} />
    </PublicShell>
  );
}
