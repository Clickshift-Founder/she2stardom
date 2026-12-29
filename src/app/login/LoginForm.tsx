'use client';
import { useFormState } from 'react-dom';
import { loginStep, type LoginState } from './actions';
import { Submit } from '@/components/Submit';
import { DobFields } from '@/components/DobFields';

export function LoginForm() {
  const [s, action] = useFormState<LoginState, FormData>(loginStep, { step: 'phone' });
  return (
    <form action={action} className="space-y-5" noValidate>
      {s.error && <p role="alert" className="alert-bad">{s.error}</p>}
      <div>
        <label htmlFor="phone" className="label">Phone number</label>
        <input id="phone" name="phone" className="input" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567"
          defaultValue={s.phone ? '0' + s.phone.slice(3) : ''} readOnly={s.step !== 'phone'} required />
      </div>
      <input type="hidden" name="step" value={s.step} />
      {s.step === 'pin' && (
        <div>
          <label htmlFor="pin" className="label">Your 4-digit PIN</label>
          <input id="pin" name="pin" className="input tracking-[0.5em]" inputMode="numeric" pattern="\d{4}" maxLength={4} autoComplete="current-password" type="password" required autoFocus />
        </div>
      )}
      {s.step === 'dob' && (
        <>
          <p className="alert-warn">First time here? Confirm your date of birth. Next, you will create your own PIN.</p>
          <DobFields />
        </>
      )}
      <Submit>{s.step === 'phone' ? 'Continue' : 'Sign in'}</Submit>
      {s.step !== 'phone' && <a href="/login" className="block text-center text-lg">Use a different number</a>}
    </form>
  );
}
