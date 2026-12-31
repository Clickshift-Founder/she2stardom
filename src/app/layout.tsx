import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, DM_Serif_Display } from 'next/font/google';
import './globals.css';
import { ServiceWorker } from '@/components/ServiceWorker';
import { SITE_URL } from '@/lib/site';

const sans = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const display = DM_Serif_Display({ subsets: ['latin'], weight: '400', variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: '/' },
  openGraph: { type: 'website', url: SITE_URL, siteName: 'She2Stardom Cooperative', title: 'She2Stardom Cooperative', description: 'By Women, For Women. Savings. Business Trainings. Loans. Health Insurance. Sisterhood. Join at she2stardom.org.' },
  title: 'She2Stardom Cooperative',
  description: 'By Women, For Women. Savings. Business Trainings. Loans. Health Insurance. Sisterhood.',
  applicationName: 'She2Stardom',
  appleWebApp: { capable: true, title: 'She2Stardom', statusBarStyle: 'black-translucent' },
  icons: { icon: [{ url: '/icons/favicon-48.png', sizes: '48x48' }], apple: '/icons/apple-touch-icon.png' },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#4A1268' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-white focus:p-3">Skip to content</a>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
