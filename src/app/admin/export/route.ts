import ExcelJS from 'exceljs';
import { NextResponse } from 'next/server';
import { currentMember } from '@/lib/auth';
import { q } from '@/lib/db';
import { lagosDate, displayPhone, monthLabel } from '@/lib/core';
import { logAdmin } from '@/lib/data';

export const dynamic = 'force-dynamic';

export async function GET() {
  const me = await currentMember();
  if (!me || me.role !== 'admin' || !me.pin_hash) return new NextResponse('Not allowed', { status: 403 });
  const members = await q<Record<string, string | boolean | null>>(
    `SELECT m.member_no, m.full_name, m.phone, m.email, m.business_type, p.name AS plan, p.amount_kobo, m.shares_bought, m.insurance_status, m.active, m.role, m.joined_month,
            COALESCE((SELECT SUM(amount_kobo) FROM payments x WHERE x.member_id = m.id AND x.status = 'approved'), 0) AS total_kobo
       FROM members m LEFT JOIN plans p ON p.id = m.plan_id ORDER BY m.member_no`);
  const pays = await q<Record<string, string | null>>(
    `SELECT m.member_no, m.full_name, x.month, x.amount_kobo, to_char(x.paid_on,'YYYY-MM-DD') AS paid_on, x.method, x.status, x.receipt_no, x.reject_reason, x.created_at, x.decided_at
       FROM payments x JOIN members m ON m.id = x.member_id ORDER BY x.month DESC, m.member_no`);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'She2Stardom Cooperative';
  const head = (ws: ExcelJS.Worksheet) => { ws.getRow(1).font = { bold: true }; ws.views = [{ state: 'frozen', ySplit: 1 }]; };
  const ms = wb.addWorksheet('Members');
  ms.columns = [{ header: 'Member ID', key: 'id', width: 11 }, { header: 'Full name', key: 'name', width: 28 }, { header: 'Phone', key: 'phone', width: 16 }, { header: 'Email', key: 'email', width: 26 },
    { header: 'Business', key: 'biz', width: 20 }, { header: 'Plan', key: 'plan', width: 14 }, { header: 'Monthly (₦)', key: 'monthly', width: 13 },
    { header: 'Total contributed (₦)', key: 'total', width: 20 }, { header: 'Shares', key: 'shares', width: 11 }, { header: 'Health insurance', key: 'ins', width: 16 },
    { header: 'Status', key: 'status', width: 12 }, { header: 'Role', key: 'role', width: 9 }, { header: 'Joined', key: 'joined', width: 14 }];
  for (const m of members) ms.addRow({ id: m.member_no, name: m.full_name, phone: displayPhone(String(m.phone)), email: m.email || '', biz: m.business_type || '', plan: m.plan || '',
    monthly: m.amount_kobo ? Number(m.amount_kobo) / 100 : null, total: Number(m.total_kobo) / 100, shares: m.shares_bought ? 'Bought' : 'Not bought',
    ins: m.insurance_status, status: m.active ? 'Active' : 'Deactivated', role: m.role, joined: monthLabel(String(m.joined_month)) });
  head(ms);
  const ps = wb.addWorksheet('Payments');
  ps.columns = [{ header: 'Member ID', key: 'id', width: 11 }, { header: 'Full name', key: 'name', width: 28 }, { header: 'Month', key: 'month', width: 15 },
    { header: 'Amount (₦)', key: 'amount', width: 12 }, { header: 'Date paid', key: 'paid', width: 12 }, { header: 'Method', key: 'method', width: 10 },
    { header: 'Status', key: 'status', width: 11 }, { header: 'Receipt No.', key: 'rn', width: 18 }, { header: 'Reject reason', key: 'why', width: 30 }];
  for (const p of pays) ps.addRow({ id: p.member_no, name: p.full_name, month: monthLabel(String(p.month)), amount: Number(p.amount_kobo) / 100, paid: p.paid_on,
    method: p.method, status: p.status, rn: p.receipt_no || '', why: p.reject_reason || '' });
  head(ps);
  const buf = await wb.xlsx.writeBuffer();
  await logAdmin(me.id, 'export.xlsx', null);
  return new NextResponse(new Uint8Array(buf as ArrayBuffer), { headers: {
    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': `attachment; filename="she2stardom-${lagosDate()}.xlsx"`, 'Cache-Control': 'no-store' } });
}
