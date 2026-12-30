import { AdminChrome } from '@/components/AdminNav';
import { requireAdmin } from '@/lib/auth';
import { totals } from '@/lib/data';
import { trackingMonth } from '@/lib/core';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  const t = await totals(trackingMonth());
  return <AdminChrome counts={{ receipts: t.pending, regs: t.registrations }} name={me.full_name}>{children}</AdminChrome>;
}
