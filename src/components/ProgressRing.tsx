export function ProgressRing({ value, max, size = 112 }: { value: number; max: number; size?: number }) {
  const r = 44, c = 2 * Math.PI * r, pct = Math.max(0, Math.min(1, value / max));
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${Math.min(value, max)} of ${max} months`}>
      <defs><linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4A1268" /><stop offset="1" stopColor="#E0568C" /></linearGradient></defs>
      <circle cx="50" cy="50" r={r} fill="none" stroke="#F1E9FB" strokeWidth="10" />
      <circle cx="50" cy="50" r={r} fill="none" stroke="url(#ring)" strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 50 50)" />
      <text x="50" y="48" textAnchor="middle" fontSize="24" fontWeight="800" fill="#2B0A3D">{Math.min(value, max)}</text>
      <text x="50" y="66" textAnchor="middle" fontSize="11" fontWeight="600" fill="#6B5A75">of {max} months</text>
    </svg>
  );
}
