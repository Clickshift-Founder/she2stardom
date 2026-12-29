import type { Config } from 'tailwindcss';
// Brand from the She2Stardom flyer: deep purple + gold. Gold is decoration only (never text on white: too little contrast).
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        plum: { DEFAULT: '#4A1268', dark: '#2E0A42', light: '#6B2A8C', tint: '#F4ECF8' },
        gold: { DEFAULT: '#C8962E', light: '#F2D58A' },
        ink: '#1A1320',
        ok: '#1E6B34', warn: '#8A5A00', bad: '#A1262B',
      },
      fontSize: { base: ['1.1875rem', '1.6'] },
    },
  },
  plugins: [],
} satisfies Config;
