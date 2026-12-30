'use client';
import { useFormState } from 'react-dom';
import { Phone, KeyRound, CalendarHeart, AlertCircle, UserPlus, MessageCircleHeart, Clock3 } from 'lucide-react';
import { loginStep, type LoginState } from './actions';
import { Submit } from '@/components/Submit';
import { DobFields } from '@/components/DobFields';

function waLink(phone: string, text: string) { return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`; }

export function LoginForm({ help }: { help: string }) {
  const [s, action] = useFormState<LoginState, FormData>(loginStep, { step: 'phone' });
  return (
    <form action={action} className="space-y-5" noValidate>
      {s.notFound && (
        <div role="alert" className="rise space-y-4 rounded-3xl bg-blush p-5 ring-1 ring-berry/20">
          {s.notFound === 'waiting' ? <>
            <p className="flex gap-3 text-lg"><Clock3 className="mt-1 shrink-0 text-warn" size={22} /><span><strong>Your registration is waiting for confirmation.</strong> Once the admin confirms your registration fee, you can sign in with this number.</span></p>
          </> : s.notFound === 'inactive' ? <>
            <p className="flex gap-3 text-lg"><AlertCircle className="mt-1 shrink-0 text-bad" size={22} /><span><strong>This account is not active.</strong> Please speak to the admin.</span></p>
          </> : <>
            <p className="flex gap-3 text-lg"><AlertCircle className="mt-1 shrink-0 text-berry" size={22} /><span><strong>We could not find this number.</strong> New here? Register to join the cooperative.</span></p>
            <a href="/join" className="btn-primary btn-big"><UserPlus size={22} /> Register to join</a>
            <p className="pt-1 text-lg">Already a member, or coming back? Your number may be different in our records. Speak to the admin.</p>
          </>}
          {help && <a className="btn-secondary btn-big" target="_blank" rel="noopener noreferrer"
            href={waLink(help, `Hello, I tried to sign in to the She2Stardom app with ${s.phone ? '0' + s.phone.slice(3) : 'my number'}, but it was not found. I am ${s.notFound === 'waiting' ? 'waiting for my registration to be confirmed' : 'an existing or returning member'}. My name is: `)}>
            <MessageCircleHeart size={22} className="shrink-0" /> Speak to the admin on WhatsApp</a>}
        </div>
      )}
      {s.error && <p role="alert" className="alert-bad"><AlertCircle className="mt-0.5 shrink-0 text-bad" size={22} /> {s.error}</p>}
      <div>
        <label htmlFor="phone" className="label">Phone number</label>
        <div className="relative">
          <Phone className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-berry" size={22} aria-hidden="true" />
          <input id="phone" name="phone" className="input pl-12 read-only:bg-lilac/60" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567"
            defaultValue={s.phone ? '0' + s.phone.slice(3) : ''} readOnly={s.step !== 'phone'} required />
        </div>
      </div>
      <input type="hidden" name="step" value={s.step} />
      {s.step === 'pin' && (
        <div className="rise">
          <label htmlFor="pin" className="label">Your 4-digit PIN</label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-berry" size={22} aria-hidden="true" />
            <input id="pin" name="pin" className="input pl-12 text-2xl tracking-[0.6em]" inputMode="numeric" pattern="\d{4}" maxLength={4} autoComplete="current-password" type="password" required autoFocus />
          </div>
        </div>
      )}
      {s.step === 'dob' && (
        <div className="rise space-y-4">
          <p className="alert-warn"><CalendarHeart className="mt-0.5 shrink-0 text-berry" size={22} /> <span>First time here? Confirm your date of birth. Next, you will create your own PIN.</span></p>
          <DobFields />
        </div>
      )}
      <Submit>{s.step === 'phone' ? 'Continue' : 'Sign in'}</Submit>
      {s.step !== 'phone' && <a href="/login" className="block text-center text-lg">Use a different number</a>}
    </form>
  );
}
