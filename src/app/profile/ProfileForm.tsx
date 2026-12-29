'use client';
import { useFormState } from 'react-dom';
import { saveProfile, type ProfileState } from './actions';
import { Submit } from '@/components/Submit';
import { compressForUpload } from '@/components/compress';

export function ProfileForm({ business }: { business: string }) {
  const [s, action] = useFormState<ProfileState, FormData>(saveProfile, {});
  return (
    <form action={async (f: FormData) => {
      const p = f.get('photo');
      if (p instanceof File && p.size) { const small = await compressForUpload(p, 600); f.set('photo', small, small.name); }
      return action(f);
    }} className="space-y-5">
      {s.error && <p role="alert" className="alert-bad">{s.error}</p>}
      <div>
        <label htmlFor="business_type" className="label">Business type</label>
        <input id="business_type" name="business_type" className="input" defaultValue={business} placeholder="For example: tailoring, catering, retail" />
      </div>
      <div>
        <label htmlFor="photo" className="label">Photo (optional)</label>
        <input id="photo" name="photo" type="file" accept="image/*" className="input py-3" />
      </div>
      <Submit>Save my profile</Submit>
    </form>
  );
}
