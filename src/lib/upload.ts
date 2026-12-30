import 'server-only';
import type { PoolClient } from 'pg';
import { sniffMime } from './core';

export const MAX_UPLOAD = 3 * 1024 * 1024;

/** Checks the real file type from its bytes (not the name the phone gave it) and stores it. Returns the file id. */
export async function storeFile(c: PoolClient, file: File | null, ownerId: number | null, opts: { imagesOnly?: boolean; what?: string } = {}): Promise<{ id?: number; error?: string }> {
  if (!file || file.size === 0) return { error: opts.imagesOnly ? `Please choose a photo for ${opts.what || 'your receipt'}.` : `Please choose a photo or PDF of ${opts.what || 'your receipt'}.` };
  if (file.size > MAX_UPLOAD) return { error: 'This file is too large (over 3 MB). Please take a screenshot instead.' };
  const buf = new Uint8Array(await file.arrayBuffer());
  const mime = sniffMime(buf);
  if (!mime || (opts.imagesOnly && mime === 'application/pdf')) return { error: opts.imagesOnly ? 'Please choose a photo (JPG or PNG).' : 'Please upload a photo (JPG or PNG) or a PDF.' };
  const r = await c.query('INSERT INTO files (owner_id, mime, size, data, created_at) VALUES ($1,$2,$3,$4,$5) RETURNING id', [ownerId, mime, buf.length, Buffer.from(buf), Date.now()]);
  return { id: Number(r.rows[0].id) };
}
