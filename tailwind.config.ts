import type { Config } from 'tailwindcss';
// She2Stardom palette: royal plum (from the flyer) warmed with berry and rose, soft blush and lilac surfaces, gold sparkle.
// Text is always plum-ink or white on plum/berry; gold and rose are accents, never small text on white.
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        plum: { DEFAULT: '#4A1268', dark: '#2B0A3D', light: '#6B2A8C', tint: '#F4ECF8' },
        berry: { DEFAULT: '#9C1F6E', dark: '#7A1656' },
        rose: { DEFAULT: '#E0568C', soft: '#F7B5CC' },
        blush: '#FDF0F5',
        lilac: '#F1E9FB',
        cream: '#FFF9F4',
        gold: { DEFAULT: '#C8962E', light: '#F2D58A', soft: '#FBF1D9' },
        ink: '#24122F',
        ok: { DEFAULT: '#1E6B44', soft: '#E3F3EA' },
        warn: { DEFAULT: '#8A5300', soft: '#FFF1DB' },
        bad: { DEFAULT: '#A1262B', soft: '#FBE6E7' },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
      },
      fontSize: { base: ['1.125rem', '1.6'] },
      borderRadius: { '4xl': '2rem' },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(74, 18, 104, 0.25)',
        lift: '0 18px 40px -14px rgba(156, 31, 110, 0.35)',
        bar: '0 -8px 30px -10px rgba(43, 10, 61, 0.18)',
      },
      keyframes: {
        rise: { '0%': { opacity: '0', transform: 'translateY(14px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        twinkle: { '0%,100%': { opacity: '0.35', transform: 'scale(0.9)' }, '50%': { opacity: '1', transform: 'scale(1.1)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
      },
      animation: { rise: 'rise .55s cubic-bezier(.2,.7,.2,1) both', twinkle: 'twinkle 2.6s ease-in-out infinite', float: 'float 6s ease-in-out infinite' },
    },
  },
  plugins: [],
} satisfies Config;
