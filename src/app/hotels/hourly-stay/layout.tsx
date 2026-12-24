import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Hourly Hotels in Boisar from ₹349 — 3h / 6h / 12h Day Use Rooms',
  description: 'Book hourly hotels in Boisar for 3 hours, 6 hours, or 12 hours starting at ₹349. Clean AC rooms near Boisar Railway Station & Tarapur MIDC with Pay at Hotel Desk.',
  keywords: [
    'hourly hotels in boisar',
    '3 hours hotel room boisar',
    '6 hours hotel room boisar',
    'day use rooms boisar',
    'short stay hotel boisar',
    'cheap hourly rooms boisar',
  ],
  alternates: {
    canonical: 'https://www.majhboisar.in/hotels/hourly-stay',
  },
  openGraph: {
    title: 'Hourly Hotels in Boisar from ₹349 | Majh Boisar',
    description: 'Book 3h, 6h & 12h hourly hotel rooms in Boisar starting at ₹349 with Pay at Hotel Desk.',
    url: 'https://www.majhboisar.in/hotels/hourly-stay',
    siteName: 'Majh Boisar Hotels',
    locale: 'en_IN',
    type: 'website',
  },
};

export default function HourlyStayHotelsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
