import { NextResponse } from 'next/server';
import { currentMember } from '@/lib/auth';
import { one } from '@/lib/db';

// A file is shown only to the member who uploaded it, or to an admin.
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const me = await currentMember();
  if (!me) return new NextResponse('Not signed in', { status: 401 });
  const f = await one<{ owner_id: number | null; mime: string; data: Buffer }>('SELECT owner_id, mime, data FROM files WHERE id = $1', [Number(params.id) || 0]);
  if (!f || (me.role !== 'admin' && f.owner_id !== me.id)) return new NextResponse('Not found', { status: 404 });
  return new NextResponse(new Uint8Array(f.data), { headers: { 'Content-Type': f.mime, 'Cache-Control': 'private, max-age=3600', 'Content-Disposition': f.mime === 'application/pdf' ? 'inline; filename="receipt.pdf"' : 'inline' } });
}
