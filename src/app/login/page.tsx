import { redirect } from 'next/navigation';
import { MessageCircleHeart } from 'lucide-react';
import { PublicShell } from '@/components/PublicShell';
import { InstallApp } from '@/components/InstallApp';
import { currentMember } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { whatsappLink } from '@/lib/core';
import { LoginForm } from './LoginForm';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (await currentMember()) redirect('/dashboard');
  const s = await getSettings();
  return (
    <PublicShell
      title="Welcome back, sister"
      intro="Sign in with the phone number the cooperative has for you."
      after={<>
        <InstallApp />
        {s.help_whatsapp && (
          <a className="btn-secondary btn-big" href={whatsappLink(s.help_whatsapp, 'Hello, I need help signing in to the She2Stardom app.')} target="_blank" rel="noopener noreferrer">
            <MessageCircleHeart size={22} /> Need help? WhatsApp the admin
          </a>
        )}
      </>}>
      <LoginForm help={s.help_whatsapp} />
    </PublicShell>
  );
}
