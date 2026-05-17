import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { Toaster } from 'sonner';
import { Providers } from './providers';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default:  'ShipRapid — Logistics OS',
    template: '%s | ShipRapid',
  },
  description:
    'ShipRapid is a multi-carrier shipping platform that helps businesses route, track, and manage shipments across Delhivery, Ekart, Bluedart, and more — all from one dashboard.',
  keywords: [
    'shipping platform', 'logistics management', 'multi-carrier shipping',
    'order tracking', 'courier integration', 'COD management',
    'Delhivery', 'Ekart', 'Bluedart', 'bulk shipping', 'e-commerce logistics',
  ],
  authors: [{ name: 'ShipRapid' }],
  creator: 'ShipRapid',

  icons: {
    icon:             '/logo.png',
    shortcut:         '/logo.png',
    apple:            '/logo.png',
  },

  openGraph: {
    type:        'website',
    title:       'ShipRapid — Logistics OS',
    description: 'Multi-carrier shipping platform for businesses. Route, track, and manage all your shipments in one place.',
    siteName:    'ShipRapid',
    images:      [{ url: '/logo.png', width: 600, height: 600, alt: 'ShipRapid' }],
  },

  twitter: {
    card:        'summary',
    title:       'ShipRapid — Logistics OS',
    description: 'Multi-carrier shipping platform for businesses.',
    images:      ['/logo.png'],
  },

  robots: {
    index:  false,   // private B2B platform — keep out of search engines
    follow: false,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full`}>
      <body className="h-full antialiased">
        <Providers>
          {children}
          <Toaster position="top-right" richColors closeButton />
        </Providers>
      </body>
    </html>
  );
}
