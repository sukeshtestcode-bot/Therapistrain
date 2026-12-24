import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'TherapiStrain — Improve Vision with Eye Yoga',
  description:
    'Daily 3-minute eye yoga, dynamic vision training, visual comfort drills, healthy blink habits, and Super-Admin CMS portal.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-950 text-slate-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
