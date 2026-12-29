'use server';
import { redirect } from 'next/navigation';
import { tx } from '@/lib/db';
import { requireMember } from '@/lib/auth';
import { storeFile } from '@/lib/upload';

export type ProfileState = { error?: string };

export async function saveProfile(_: ProfileState, f: FormData): Promise<ProfileState> {
  const me = await requireMember();
  const business = String(f.get('business_type') || '').trim().slice(0, 80) || null;
  const photo = f.get('photo') as File | null;
  const out = await tx(async (c) => {
    let photoId: number | undefined;
    if (photo && photo.size) {
      const r = await storeFile(c, photo, me.id, { imagesOnly: true });
      if (r.error) return { error: r.error };
      photoId = r.id;
    }
    await c.query('UPDATE members SET business_type = $1, photo_file_id = COALESCE($2, photo_file_id), updated_at = $3 WHERE id = $4', [business, photoId ?? null, Date.now(), me.id]);
    return {};
  });
  if (out.error) return out;
  redirect('/profile?saved=1');
}
