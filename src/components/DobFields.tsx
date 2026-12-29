// Day / month / year as three plain selects: easier than a date picker for a birth date, and clear to a screen reader.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function DobFields({ value }: { value?: string }) {
  const [y, m, d] = (value || '').split('-');
  const now = new Date().getFullYear();
  return (
    <fieldset>
      <legend className="label">Date of birth</legend>
      <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
        <label><span className="sr-only">Day</span>
          <select name="dob_d" className="input" defaultValue={d ? String(Number(d)) : ''} required>
            <option value="">Day</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        <label><span className="sr-only">Month</span>
          <select name="dob_m" className="input" defaultValue={m ? String(Number(m)) : ''} required>
            <option value="">Month</option>
            {MONTHS.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
          </select>
        </label>
        <label><span className="sr-only">Year</span>
          <select name="dob_y" className="input" defaultValue={y || ''} required>
            <option value="">Year</option>
            {Array.from({ length: 90 }, (_, i) => now - 16 - i).map((yr) => <option key={yr} value={yr}>{yr}</option>)}
          </select>
        </label>
      </div>
    </fieldset>
  );
}

export function readDob(f: FormData): string | null {
  const d = Number(f.get('dob_d')), m = Number(f.get('dob_m')), y = Number(f.get('dob_y'));
  if (!d || !m || !y) return null;
  const s = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const t = new Date(s + 'T00:00:00Z');
  return !isNaN(t.getTime()) && t.toISOString().slice(0, 10) === s ? s : null;
}
