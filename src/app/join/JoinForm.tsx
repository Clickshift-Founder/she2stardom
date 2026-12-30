'use client';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { AlertCircle, Camera, IdCard, ExternalLink } from 'lucide-react';
import { submitRegistration, type JoinState } from './actions';
import { Submit } from '@/components/Submit';
import { DobFields } from '@/components/DobFields';
import { compressForUpload } from '@/components/compress';

type Plan = { id: number; name: string; amount: string };
const RELATIONSHIPS = ['Mother', 'Daughter', 'Sister'];
const ID_TYPES = ['National ID (NIN)', 'International passport', "Driver's licence", "Voter's card"];
const fmt = (kobo: number) => '₦' + (kobo / 100).toLocaleString('en-NG');

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4 border-t border-plum/10 pt-6 first:border-0 first:pt-0">
      <legend className="flex items-center gap-3 pb-1 text-xl font-bold text-plum">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-plum text-base text-white" aria-hidden="true">{n}</span>{title}
      </legend>
      {children}
    </fieldset>
  );
}

function FilePick({ id, name, label, accept, help, icon, required, onPick }: { id: string; name: string; label: string; accept: string; help: string; icon: React.ReactNode; required?: boolean; onPick?: (f: File | null) => void }) {
  const [picked, setPicked] = useState('');
  return (
    <div>
      <p className="label">{label}</p>
      <label htmlFor={id} className="flex min-h-[96px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-berry/40 bg-blush p-4 text-center text-lg font-semibold text-berry transition hover:bg-lilac">
        {icon}<span>{picked || 'Tap to choose a photo'}</span>
      </label>
      <input id={id} name={name} type="file" accept={accept} className="sr-only" required={required} aria-describedby={`${id}-help`}
        onChange={(e) => { const f = e.target.files?.[0] || null; setPicked(f?.name || ''); onPick?.(f); }} />
      <p id={`${id}-help`} className="mt-1 muted">{help}</p>
    </div>
  );
}

export function JoinForm({ plans, unitKobo, months, constitutionUrl }: { plans: Plan[]; unitKobo: number; months: number; constitutionUrl: string }) {
  const [s, action] = useFormState<JoinState, FormData>(submitRegistration, {});
  const [plan, setPlan] = useState('');
  const [units, setUnits] = useState(1);
  const [preview, setPreview] = useState('');
  return (
    <form
      action={async (f: FormData) => {
        const p = f.get('photo'); if (p instanceof File && p.size) { const small = await compressForUpload(p, 600); f.set('photo', small, 'photo.jpg'); }
        const i = f.get('id_file'); if (i instanceof File && i.size) { const small = await compressForUpload(i); f.set('id_file', small, small.name); }
        return action(f);
      }}
      className="space-y-8">
      {s.error && <p role="alert" className="alert-bad"><AlertCircle className="mt-0.5 shrink-0 text-bad" size={22} /> {s.error}</p>}
      <div className="hidden" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

      <Section n={1} title="About you">
        <div><label className="label" htmlFor="full_name">Full name</label><input id="full_name" name="full_name" className="input" autoComplete="name" required placeholder="First name and surname" /></div>
        <div><label className="label" htmlFor="phone">Phone number</label><input id="phone" name="phone" className="input" inputMode="tel" autoComplete="tel" required placeholder="0803 123 4567" />
          <p className="mt-1 muted">You will sign in with this number.</p></div>
        <div><label className="label" htmlFor="email">Email <span className="font-normal muted">(optional)</span></label><input id="email" name="email" type="email" className="input" autoComplete="email" /></div>
        <DobFields />
        <div><label className="label" htmlFor="business_type">Business or work <span className="font-normal muted">(optional)</span></label><input id="business_type" name="business_type" className="input" placeholder="For example: tailoring, catering, retail" /></div>
        <div className="flex items-start gap-4">
          {preview
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={preview} alt="Your passport photograph" className="h-24 w-24 shrink-0 rounded-2xl object-cover ring-2 ring-gold" />
            : <div className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-lilac text-plum" aria-hidden="true"><Camera size={30} /></div>}
          <div className="flex-1">
            <FilePick id="photo" name="photo" label="Passport photograph" accept="image/*" required icon={<Camera size={26} aria-hidden="true" />}
              help="A clear photo of your face. It becomes your profile photo." onPick={(f) => setPreview(f ? URL.createObjectURL(f) : '')} />
          </div>
        </div>
      </Section>

      <Section n={2} title="Where you live">
        <div><label className="label" htmlFor="street_address">Street address</label><input id="street_address" name="street_address" className="input" autoComplete="street-address" required /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="city">City of residence</label><input id="city" name="city" className="input" autoComplete="address-level2" required /></div>
          <div><label className="label" htmlFor="country">Country of residence</label><input id="country" name="country" className="input" autoComplete="country-name" defaultValue="Nigeria" required /></div>
        </div>
      </Section>

      <Section n={3} title="Next of kin">
        <div><label className="label" htmlFor="nok_name">Next of kin's full name</label><input id="nok_name" name="nok_name" className="input" required /></div>
        <fieldset><legend className="label">Relationship with your next of kin</legend>
          <div className="grid grid-cols-3 gap-2">
            {RELATIONSHIPS.map((r) => (
              <label key={r} className="flex min-h-[48px] cursor-pointer items-center justify-center rounded-2xl border-2 border-plum/15 bg-white px-2 text-lg font-semibold has-[:checked]:border-berry has-[:checked]:bg-blush has-[:checked]:text-berry">
                <input type="radio" name="nok_relationship" value={r} className="sr-only" required />{r}
              </label>))}
          </div></fieldset>
      </Section>

      <Section n={4} title="Identification">
        <div><label className="label" htmlFor="id_type">Valid means of identification</label>
          <select id="id_type" name="id_type" className="input" required defaultValue=""><option value="" disabled>Choose one</option>{ID_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label className="label" htmlFor="id_number">ID number</label><input id="id_number" name="id_number" className="input" required autoComplete="off" /></div>
        <FilePick id="id_file" name="id_file" label="Photo of the ID" accept="image/*,application/pdf" required icon={<IdCard size={26} aria-hidden="true" />}
          help="Only the cooperative's admins can see it." />
      </Section>

      <Section n={5} title="Your monthly plan">
        <div className="space-y-2" role="radiogroup" aria-label="Monthly plan">
          {plans.map((p) => (
            <label key={p.id} className="flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 border-plum/15 bg-white px-4 text-lg has-[:checked]:border-berry has-[:checked]:bg-blush">
              <span className="flex items-center gap-3"><input type="radio" name="plan" value={p.id} className="h-5 w-5 accent-berry" required onChange={() => setPlan(String(p.id))} /><span className="font-semibold">{p.name}</span></span>
              <span className="font-bold text-plum">{p.amount}<span className="text-base font-normal muted"> /month</span></span>
            </label>))}
          <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border-2 border-plum/15 bg-white px-4 text-lg has-[:checked]:border-berry has-[:checked]:bg-blush">
            <input type="radio" name="plan" value="other" className="h-5 w-5 accent-berry" required onChange={() => setPlan('other')} /><span className="font-semibold">Another amount I can afford</span>
          </label>
          {plan === 'other' && (
            <div className="rise"><label className="label" htmlFor="requested">What you can afford each month (₦)</label>
              <input id="requested" name="requested" className="input" inputMode="decimal" required placeholder="For example 7,500" />
              <p className="mt-1 muted">The admin will set up a plan for this amount.</p></div>)}
        </div>
      </Section>

      <Section n={6} title="Your shares">
        <p className="text-lg">Every member owns shares in the cooperative. <strong>One unit is {fmt(unitKobo)}.</strong> Buy at least one unit within {months} months of joining to share in the bonus from the share capital.</p>
        <div className="flex items-center gap-3">
          <button type="button" className="btn-secondary h-12 w-12 shrink-0 p-0 text-2xl" onClick={() => setUnits((u) => Math.max(1, u - 1))} aria-label="One unit less">−</button>
          <label className="flex-1"><span className="sr-only">Share units</span>
            <input name="share_units" type="number" min={1} max={1000} value={units} onChange={(e) => setUnits(Math.max(1, Math.floor(Number(e.target.value) || 1)))} className="input text-center text-2xl font-bold" /></label>
          <button type="button" className="btn-secondary h-12 w-12 shrink-0 p-0 text-2xl" onClick={() => setUnits((u) => Math.min(1000, u + 1))} aria-label="One unit more">+</button>
        </div>
        <p className="rounded-2xl bg-gold-soft p-4 text-lg" aria-live="polite">{units} {units === 1 ? 'unit' : 'units'} × {fmt(unitKobo)} = <strong className="text-plum">{fmt(units * unitKobo)}</strong>. You pay for them from your dashboard, any time in your first {months} months.</p>
      </Section>

      <Section n={7} title="The constitution">
        <a href={constitutionUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full"><ExternalLink size={20} /> Read the cooperative's constitution</a>
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-lilac p-4 text-lg">
          <input type="checkbox" name="constitution" className="mt-1 h-6 w-6 shrink-0 accent-berry" required />
          <span>I have fully read, understood and agree with the terms and conditions governing the cooperative, set out in its constitution.</span>
        </label>
      </Section>

      <Submit pendingText="Sending your registration…">Submit registration</Submit>
      <p className="text-center muted">Next, you will see the account to pay your registration fee into.</p>
    </form>
  );
}
