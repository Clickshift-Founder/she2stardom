import { Brand } from '@/components/Brand';
import { requireAdmin } from '@/lib/auth';
import { totals } from '@/lib/data';
import { lagosMonth } from '@/lib/core';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  const t = await totals(lagosMonth());
  const links: [string, string][] = [['/admin', 'Overview'], ['/admin/receipts', `Pending receipts${t.pending ? ` (${t.pending})` : ''}`], ['/admin/members', 'Members'],
    ['/admin/cash', 'Record cash'], ['/admin/reminders', 'Reminders'], ['/admin/announcements', 'Announcements'], ['/admin/plans', 'Plans'], ['/admin/settings', 'Settings']];
  return (
    <>
      <Brand compact right={<nav aria-label="Account" className="flex flex-col items-end gap-2"><a href="/dashboard" className="rounded-lg bg-white/15 px-3 py-2 text-base font-bold text-white no-underline">My dashboard</a>
        <form action="/logout" method="post"><button className="rounded-lg bg-white/15 px-3 py-2 text-base font-bold text-white">Sign out</button></form></nav>} />
      <div className="mx-auto max-w-5xl px-5 py-5">
        <p className="text-lg"><strong>Admin</strong> · signed in as {me.full_name}</p>
        <nav aria-label="Admin" className="mt-3 flex flex-wrap gap-2">
          {links.map(([href, label]) => <a key={href} href={href} className="btn-secondary min-h-[44px] px-4 py-2 text-base">{label}</a>)}
          <a href="/admin/export" className="btn-primary min-h-[44px] px-4 py-2 text-base">Export to Excel</a>
        </nav>
        <main id="main" className="mt-6">{children}</main>
      </div>
    </>
  );
}
