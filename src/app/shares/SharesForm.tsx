'use client';
import { useState } from 'react';
import { ImagePlus, AlertCircle } from 'lucide-react';
import { useFormState } from 'react-dom';
import { submitShareReceipt, type ShareState } from '../pay/shares-actions';
import { Submit } from '@/components/Submit';
import { compressForUpload } from '@/components/compress';

const fmt = (kobo: number) => '₦' + (kobo / 100).toLocaleString('en-NG');

export function SharesForm({ unitKobo, suggested, today }: { unitKobo: number; suggested: number; today: string }) {
  const [s, action] = useFormState<ShareState, FormData>(submitShareReceipt, {});
  const [units, setUnits] = useState(suggested);
  const [fileName, setFileName] = useState('');
  return (
    <form action={async (f: FormData) => {
      const file = f.get('receipt');
      if (file instanceof File && file.size) { const small = await compressForUpload(file); f.set('receipt', small, small.name); }
      return action(f);
    }} className="space-y-5">
      {s.error && <p role="alert" className="alert-bad"><AlertCircle className="mt-0.5 shrink-0 text-bad" size={22} /> {s.error}</p>}
      <div>
        <p className="label" id="units-label">Units you paid for</p>
        <div className="flex items-center gap-3">
          <button type="button" className="btn-secondary h-12 w-12 shrink-0 p-0 text-2xl" onClick={() => setUnits((u) => Math.max(1, u - 1))} aria-label="One unit less">−</button>
          <input name="units" type="number" min={1} max={1000} value={units} aria-labelledby="units-label" onChange={(e) => setUnits(Math.max(1, Math.floor(Number(e.target.value) || 1)))} className="input text-center text-2xl font-bold" />
          <button type="button" className="btn-secondary h-12 w-12 shrink-0 p-0 text-2xl" onClick={() => setUnits((u) => Math.min(1000, u + 1))} aria-label="One unit more">+</button>
        </div>
        <p className="mt-2 rounded-2xl bg-gold-soft p-3 text-lg" aria-live="polite">Amount: <strong className="text-plum">{fmt(units * unitKobo)}</strong></p>
      </div>
      <div><label htmlFor="paid_on" className="label">Date paid</label><input id="paid_on" name="paid_on" type="date" className="input" defaultValue={today} max={today} required /></div>
      <div>
        <p className="label">Receipt photo, screenshot or PDF</p>
        <label htmlFor="receipt" className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-berry/40 bg-blush p-4 text-center text-lg font-semibold text-berry transition hover:bg-lilac">
          <ImagePlus size={32} aria-hidden="true" /><span>{fileName || 'Tap to choose a photo, screenshot or PDF'}</span>
        </label>
        <input id="receipt" name="receipt" type="file" accept="image/*,application/pdf" className="sr-only" required onChange={(e) => setFileName(e.target.files?.[0]?.name || '')} />
      </div>
      <Submit pendingText="Uploading…">Submit share receipt</Submit>
    </form>
  );
}
