'use client';
import { useFormState } from 'react-dom';
import { finishWelcome, type WelcomeState } from './actions';
import { Submit } from '@/components/Submit';

export function WelcomeForm({ name, needsPin }: { name: string; needsPin: boolean }) {
  const [s, action] = useFormState<WelcomeState, FormData>(finishWelcome, {});
  return (
    <form action={action} className="space-y-5">
      {s.error && <p role="alert" className="alert-bad">{s.error}</p>}
      <p className="eyebrow">Step 1 of {needsPin ? 2 : 1}</p>
      <div>
        <label htmlFor="full_name" className="label">Your full name</label>
        <p id="name-help" className="mb-2 muted">Check the spelling. Correct it if anything is wrong.</p>
        <input id="full_name" name="full_name" className="input" defaultValue={name} aria-describedby="name-help" autoComplete="name" required />
      </div>
      {needsPin && (
        <>
          <p className="eyebrow pt-2">Step 2 of 2</p>
          <div>
            <label htmlFor="pin" className="label">Create a 4-digit PIN</label>
            <p id="pin-help" className="mb-2 muted">You will use this PIN with your phone number every time you sign in. Do not share it.</p>
            <input id="pin" name="pin" type="password" className="input text-2xl tracking-[0.6em]" inputMode="numeric" pattern="\d{4}" maxLength={4} autoComplete="new-password" aria-describedby="pin-help" required />
          </div>
          <div>
            <label htmlFor="pin2" className="label">Type the same PIN again</label>
            <input id="pin2" name="pin2" type="password" className="input text-2xl tracking-[0.6em]" inputMode="numeric" pattern="\d{4}" maxLength={4} autoComplete="new-password" required />
          </div>
        </>
      )}
      <Submit>Save and continue</Submit>
    </form>
  );
}
