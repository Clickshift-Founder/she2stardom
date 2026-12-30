'use client';
import { useFormState } from 'react-dom';
import { Phone, KeyRound, CalendarHeart, AlertCircle } from 'lucide-react';
import { loginStep, type LoginState } from './actions';
import { Submit } from '@/components/Submit';
import { DobFields } from '@/components/DobFields';

export function LoginForm() {
  const [s, action] = useFormState<LoginState, FormData>(loginStep, { step: 'phone' });
  return (
    <form action={action} className="space-y-5" noValidate>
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
