import { useId } from 'react';

// The She2Stardom mark: a gold four-point star (stardom) with a small companion star (sisterhood) on plum → berry.
export function LogoMark({ size = 44, className = '' }: { size?: number; className?: string }) {
  // unique gradient ids: two marks on one page (sidebar + phone bar) must not share them, or a hidden one breaks the other
  const u = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`bg${u}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4A1268" /><stop offset="1" stopColor="#C0287F" /></linearGradient>
        <linearGradient id={`st${u}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FBE3A0" /><stop offset="1" stopColor="#D9A441" /></linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#bg${u})`} />
      <path d="M30 12 C31.5 24 34 26.5 46 28 C34 29.5 31.5 32 30 44 C28.5 32 26 29.5 14 28 C26 26.5 28.5 24 30 12 Z" fill={`url(#st${u})`} />
      <path d="M46 38 C46.7 43 47.8 44.2 52.5 45 C47.8 45.8 46.7 47 46 52 C45.3 47 44.2 45.8 39.5 45 C44.2 44.2 45.3 43 46 38 Z" fill="#F7B5CC" />
    </svg>
  );
}

/** Decorative sparkles for hero areas. */
export function Sparkles({ className = '' }: { className?: string }) {
  const star = 'M10 0 C10.8 6 12 7.2 18 8 C12 8.8 10.8 10 10 16 C9.2 10 8 8.8 2 8 C8 7.2 9.2 6 10 0 Z';
  return (
    <svg className={className} viewBox="0 0 200 120" aria-hidden="true">
      <path d={star} transform="translate(20 18) scale(1.1)" fill="#F2D58A" className="animate-twinkle" />
      <path d={star} transform="translate(150 8) scale(.8)" fill="#F7B5CC" className="animate-twinkle [animation-delay:.8s]" />
      <path d={star} transform="translate(170 70) scale(1.3)" fill="#F2D58A" className="animate-twinkle [animation-delay:1.4s]" />
      <path d={star} transform="translate(80 88) scale(.6)" fill="#FFFFFF" className="animate-twinkle [animation-delay:2s]" />
    </svg>
  );
}
