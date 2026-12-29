import { redirect } from 'next/navigation';
import { Shell } from '@/components/Brand';
import { currentMember } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { whatsappLink } from '@/lib/core';
import { LoginForm } from './LoginForm';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (await currentMember()) redirect('/dashboard');
  const s = await getSettings();
  return (
    <Shell>
      <h1 className="h1">Sign in</h1>
      <p className="mt-2 text-lg muted">Members only. Use the phone number the cooperative has for you.</p>
      <div className="card mt-6"><LoginForm /></div>
      {s.help_whatsapp && (
        <a className="btn-secondary btn-big mt-6" href={whatsappLink(s.help_whatsapp, 'Hello, I need help signing in to the She2Stardom app.')} target="_blank" rel="noopener noreferrer">
          Help: message the admin on WhatsApp
        </a>
      )}
    </Shell>
  );
}
