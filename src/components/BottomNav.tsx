'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Wallet, UserRound, MessageCircleHeart } from 'lucide-react';

/** Thumb-reach navigation for phones (hidden on wide screens, where the top bar has the same links). */
export function BottomNav({ help }: { help: string | null }) {
  const path = usePathname();
  const items = [
    { href: '/dashboard', label: 'Home', Icon: Home },
    { href: '/pay', label: 'Pay', Icon: Wallet },
    { href: '/profile', label: 'Profile', Icon: UserRound },
  ];
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-plum/10 bg-white/95 shadow-bar backdrop-blur pb-safe md:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {items.map(({ href, label, Icon }) => {
          const on = path === href;
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? 'page' : undefined} className={`flex min-h-[64px] flex-col items-center justify-center gap-1 text-sm font-bold no-underline ${on ? 'text-berry' : 'text-ink/60'}`}>
                <span className={`grid h-9 w-12 place-items-center rounded-full transition ${on ? 'bg-blush' : ''}`}><Icon size={24} strokeWidth={on ? 2.5 : 2} /></span>
                {label}
              </Link>
            </li>
          );
        })}
        <li>
          {help ? (
            <a href={help} target="_blank" rel="noopener noreferrer" className="flex min-h-[64px] flex-col items-center justify-center gap-1 text-sm font-bold text-ink/60 no-underline">
              <span className="grid h-9 w-12 place-items-center"><MessageCircleHeart size={24} /></span>Help
            </a>
          ) : <span />}
        </li>
      </ul>
    </nav>
  );
}
