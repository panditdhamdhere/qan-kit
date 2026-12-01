import type { Metadata } from 'next';
import { JetBrains_Mono, Outfit } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import { kitVersion } from '../lib/release';
import { SiteFooter, SiteHeader } from './site-chrome';

const sans = Outfit({
  subsets: ['latin'],
  variable: '--font-sans',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

const description =
  'Deploy to QAN testnet (chain id 1121) without writing the Docker command. qan wraps qvmctl.';

export const metadata: Metadata = {
  metadataBase: new URL('https://qan-kit.vercel.app'),
  title: {
    default: 'qan-kit',
    template: '%s · qan-kit',
  },
  description,
  openGraph: {
    title: 'qan-kit',
    description,
    url: 'https://qan-kit.vercel.app',
    siteName: 'qan-kit',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${mono.variable}`}>
        <SiteHeader version={kitVersion()} />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
