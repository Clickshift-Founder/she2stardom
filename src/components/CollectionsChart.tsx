'use client';
import { useState } from 'react';

type Row = { month: string; kobo: number; payers: number };
const label = (m: string) => new Date(m + '-15T12:00:00Z').toLocaleDateString('en-GB', { month: 'short' });
const naira = (k: number) => '₦' + Math.round(k / 100).toLocaleString('en-NG');

/** Six-month bar chart of approved collections. One series (plum), the current month in berry, hover/tap shows the figure. */
export function CollectionsChart({ rows, current }: { rows: Row[]; current: string }) {
  const [hot, setHot] = useState<number | null>(null);
  const max = Math.max(1, ...rows.map((r) => r.kobo));
  const H = 160;
  return (
    <figure>
      <div className="relative flex h-[200px] items-end gap-2 sm:gap-4" role="img" aria-label="Collections over the last six months">
        {[0.5, 1].map((g) => <div key={g} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-plum/10" style={{ bottom: 24 + H * g }} />)}
        {rows.map((r, i) => {
          const h = r.kobo ? Math.max(6, (r.kobo / max) * H) : 2;
          const cur = r.month === current;
          return (
            <button key={r.month} type="button" onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(i)} onBlur={() => setHot(null)} onClick={() => setHot(i)}
              className="group relative flex h-full flex-1 flex-col items-center justify-end gap-2 outline-none" aria-label={`${label(r.month)}: ${naira(r.kobo)} from ${r.payers} members`}>
              {hot === i && (
                <span className="absolute z-10 whitespace-nowrap rounded-xl bg-ink px-3 py-1.5 text-sm font-semibold text-white shadow-lg" style={{ bottom: h + 34 }}>
                  {naira(r.kobo)} · {r.payers} paid
                </span>
              )}
              <span className={`w-full max-w-[52px] rounded-t-xl transition-all ${cur ? 'bg-gradient-to-t from-berry to-rose' : 'bg-gradient-to-t from-plum to-plum-light'} ${hot === i ? 'brightness-110' : ''}`} style={{ height: h }} />
              <span className={`h-5 text-sm ${cur ? 'font-bold text-berry' : 'text-ink/60'}`}>{label(r.month)}</span>
            </button>
          );
        })}
      </div>
      <figcaption className="sr-only">
        <table><thead><tr><th>Month</th><th>Collected</th><th>Members paid</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.month}><td>{r.month}</td><td>{naira(r.kobo)}</td><td>{r.payers}</td></tr>)}</tbody></table>
      </figcaption>
    </figure>
  );
}
