import { AdminChrome } from '@/components/AdminNav';
import { requireAdmin } from '@/lib/auth';
import { totals } from '@/lib/data';
import { lagosMonth } from '@/lib/core';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  const t = await totals(lagosMonth());
  return <AdminChrome pending={t.pending} name={me.full_name}>{children}</AdminChrome>;
}
