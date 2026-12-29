'use client';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { submitReceipt, type PayState } from './actions';
import { Submit } from '@/components/Submit';
import { compressForUpload } from '@/components/compress';

export function PayForm({ amount, today }: { amount: string; today: string }) {
  const [s, action] = useFormState<PayState, FormData>(submitReceipt, {});
  const [note, setNote] = useState('');
  return (
    <form
      action={async (f: FormData) => {
        const file = f.get('receipt');
        if (file instanceof File && file.size) {
          setNote('Making your file smaller for upload…');
          const small = await compressForUpload(file);
          f.set('receipt', small, small.name);
          setNote(`Ready: ${Math.max(1, Math.round(small.size / 1024))} KB`);
        }
        return action(f);
      }}
      className="space-y-5">
      {s.error && <p role="alert" className="alert-bad">{s.error}</p>}
      <div>
        <label htmlFor="amount" className="label">Amount paid (₦)</label>
        <input id="amount" name="amount" className="input" inputMode="decimal" defaultValue={amount} required />
      </div>
      <div>
        <label htmlFor="paid_on" className="label">Date paid</label>
        <input id="paid_on" name="paid_on" type="date" className="input" defaultValue={today} max={today} required />
      </div>
      <div>
        <label htmlFor="receipt" className="label">Receipt photo, screenshot or PDF</label>
        <input id="receipt" name="receipt" type="file" accept="image/*,application/pdf" className="input py-3" required aria-describedby="receipt-help" />
        <p id="receipt-help" className="mt-1 muted" aria-live="polite">{note || 'Photos are made smaller automatically to save data.'}</p>
      </div>
      <Submit pendingText="Uploading…">Submit receipt</Submit>
    </form>
  );
}
