'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, ReceiptText, Users, Banknote, BellRing, Megaphone, Layers, Settings, FileSpreadsheet, Menu, X, Home, LogOut, UserPlus } from 'lucide-react';

const GROUPS = [
  { title: 'Money', links: [
    { href: '/admin', label: 'Overview', Icon: LayoutDashboard },
    { href: '/admin/receipts', label: 'Receipts', Icon: ReceiptText, badge: 'receipts' as const },
    { href: '/admin/cash', label: 'Record cash', Icon: Banknote },
  ] },
  { title: 'People', links: [
    { href: '/admin/registrations', label: 'Registrations', Icon: UserPlus, badge: 'regs' as const },
    { href: '/admin/members', label: 'Members', Icon: Users },
    { href: '/admin/reminders', label: 'Reminders', Icon: BellRing },
    { href: '/admin/announcements', label: 'Announcements', Icon: Megaphone },
  ] },
  { title: 'Setup', links: [
    { href: '/admin/plans', label: 'Plans', Icon: Layers },
    { href: '/admin/settings', label: 'Settings', Icon: Settings },
  ] },
];

type Counts = { receipts: number; regs: number };
function Links({ counts, onGo }: { counts: Counts; onGo?: () => void }) {
  const path = usePathname();
  return (
    <div className="space-y-6">
      {GROUPS.map((g) => (
        <div key={g.title}>
          <p className="px-3 text-xs font-bold uppercase tracking-[0.2em] text-white/50">{g.title}</p>
          <ul className="mt-2 space-y-1">
            {g.links.map(({ href, label, Icon, badge }) => {
              const on = href === '/admin' ? path === '/admin' : path.startsWith(href);
              return (
                <li key={href}>
                  <Link href={href} onClick={onGo} aria-current={on ? 'page' : undefined}
                    className={`flex min-h-[48px] items-center gap-3 rounded-2xl px-3 text-base font-semibold no-underline transition ${on ? 'bg-white text-plum-dark shadow-soft' : 'text-white/85 hover:bg-white/10'}`}>
                    <Icon size={20} className={on ? 'text-berry' : ''} /> <span className="flex-1">{label}</span>
                    {badge && counts[badge] > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-rose px-1.5 text-sm font-bold text-white">{counts[badge]}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <a href="/admin/export" className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-gold/90 px-3 text-base font-bold text-plum-dark no-underline hover:bg-gold-light">
        <FileSpreadsheet size={20} /> Export to Excel
      </a>
    </div>
  );
}

function Footer({ name }: { name: string }) {
  return (
    <div className="space-y-2 border-t border-white/10 pt-4">
      <div className="flex items-center gap-3 px-1">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-gold-light to-rose-soft font-bold text-plum-dark">{name.charAt(0)}</span>
        <span className="min-w-0"><span className="block truncate font-semibold text-white">{name}</span><span className="block text-sm text-white/60">Admin</span></span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Link href="/dashboard" className="btn btn-sm btn-ghost whitespace-nowrap px-2 text-sm"><Home size={16} /> My page</Link>
        <form action="/logout" method="post"><button className="btn btn-sm btn-ghost w-full whitespace-nowrap px-2 text-sm"><LogOut size={16} /> Sign out</button></form>
      </div>
    </div>
  );
}

/** Kobocent-/ops-style admin chrome: fixed sidebar on wide screens; top bar + slide-out drawer on phones. */
export function AdminChrome({ counts, name, children }: { counts: Counts; name: string; children: React.ReactNode }) {
  const pending = counts.receipts + counts.regs;
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [open]);
  const brand = (
    <Link href="/admin" className="flex items-center gap-2.5 text-white no-underline">
      <span className="leading-tight"><span className="block font-display text-xl">She2Stardom</span><span className="block text-xs font-bold uppercase tracking-[0.2em] text-gold-light">Admin console</span></span>
    </Link>
  );
  return (
    <div className="min-h-screen bg-[#F7F2F8]">
      {/* desktop sidebar */}
      <aside className="hero-bg fixed inset-y-0 left-0 z-30 hidden w-72 flex-col gap-8 overflow-y-auto p-5 lg:flex">
        {brand}
        <nav aria-label="Admin" className="flex-1"><Links counts={counts} /></nav>
        <Footer name={name} />
      </aside>

      {/* phone top bar */}
      <header className="hero-bg sticky top-0 z-30 pt-safe shadow-lift lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          {brand}
          <button type="button" onClick={() => setOpen(true)} aria-label="Open the admin menu" aria-expanded={open}
            className="relative grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25">
            <Menu />{pending > 0 && <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-rose px-1 text-sm font-bold">{pending}</span>}
          </button>
        </div>
      </header>

      {/* phone drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-plum-dark/50 backdrop-blur-sm transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} />
        <aside role="dialog" aria-modal="true" aria-label="Admin menu"
          className={`hero-bg absolute inset-y-0 left-0 flex w-[86%] max-w-xs flex-col gap-6 overflow-y-auto p-5 pt-safe shadow-2xl transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between pt-3">{brand}
            <button type="button" onClick={() => setOpen(false)} aria-label="Close the menu" className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white"><X /></button>
          </div>
          <nav aria-label="Admin" className="flex-1"><Links counts={counts} onGo={() => setOpen(false)} /></nav>
          <Footer name={name} />
        </aside>
      </div>

      <div className="lg:pl-72">
        <main id="main" className="mx-auto max-w-6xl px-4 pb-16 pt-5 lg:px-8 lg:pt-8">{children}</main>
      </div>
    </div>
  );
}
