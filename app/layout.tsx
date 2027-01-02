import type { Metadata, Viewport } from 'next';
import { Host_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import { address, name } from '@/lib/content';
import { SmoothScroll } from '@/components/smooth-scroll';
import { SoundSwitch } from '@/components/sound-switch';
import './globals.css';

const hostGrotesk = Host_Grotesk({ subsets: ['latin'], weight: '400', variable: '--font-host-grotesk' });

const description = `The portfolio of ${name}, who is looking for a first software engineering role.`;

export const metadata: Metadata = {
  metadataBase: new URL(address),
  title: name,
  description,
  openGraph: { title: name, description, type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={hostGrotesk.variable}>
      <body>
        {children}
        <SmoothScroll />
        <SoundSwitch />
      </body>
    </html>
  );
}
