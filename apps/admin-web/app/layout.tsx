import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'TherapiStrain — Dynamic Vision Training & Eye Comfort',
  description:
    'Daily 3-minute dynamic vision training, visual comfort drills, healthy blink habits, and Super-Admin CMS portal.',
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
