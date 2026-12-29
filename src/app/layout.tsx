import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'She2Stardom Cooperative',
  description: 'By Women, For Women. Savings. Business Trainings. Loans. Health Insurance. Sisterhood.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#4A1268' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-3">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
