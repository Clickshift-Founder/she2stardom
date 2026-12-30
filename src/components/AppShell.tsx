import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { LogoMark } from './Logo';
import { BottomNav } from './BottomNav';
import { getSettings } from '@/lib/settings';
import { whatsappLink } from '@/lib/core';
import type { Member } from '@/lib/auth';

/** Signed-in member pages: slim sticky top bar, content, bottom tab bar on phones. */
export async function AppShell({ me, children, wide = false }: { me: Member; children: React.ReactNode; wide?: boolean }) {
  const s = await getSettings();
  const help = s.help_whatsapp ? whatsappLink(s.help_whatsapp, `Hello, I am ${me.full_name} (${me.member_no}). I need help with:`) : null;
  return (
    <div className="min-h-screen soft-bg">
      <header className="sticky top-0 z-30 border-b border-plum/10 bg-white/85 pt-safe backdrop-blur">
        <div className={`mx-auto flex items-center justify-between gap-3 px-4 py-2.5 ${wide ? 'max-w-5xl' : 'max-w-lg md:max-w-3xl'}`}>
          <Link href="/dashboard" className="flex items-center gap-2.5 no-underline">
            <LogoMark size={38} />
            <span className="font-display text-xl text-plum-dark">She2Stardom</span>
          </Link>
          <nav aria-label="Account" className="flex items-center gap-2">
            {me.role === 'admin' && (
              <Link href="/admin" className="btn btn-sm bg-gold-soft text-plum-dark ring-1 ring-gold/40"><ShieldCheck size={18} /> Admin</Link>
            )}
            <span className="hidden items-center gap-2 md:flex">
              <Link href="/dashboard" className="btn btn-sm text-plum">Home</Link>
              <Link href="/pay" className="btn btn-sm text-plum">Pay</Link>
              <Link href="/profile" className="btn btn-sm text-plum">Profile</Link>
            </span>
            <Link href="/profile" aria-label="My profile" className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-plum to-berry text-lg font-bold text-white no-underline shadow-soft">
              {me.full_name.charAt(0).toUpperCase()}
            </Link>
          </nav>
        </div>
      </header>
      <main id="main" className={`mx-auto px-4 pb-32 pt-5 md:pb-12 ${wide ? 'max-w-5xl' : 'max-w-lg md:max-w-3xl'}`}>{children}</main>
      <BottomNav help={help} />
    </div>
  );
}
