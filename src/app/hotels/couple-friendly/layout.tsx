import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Couple Friendly Hotels in Boisar from ₹349 — Local ID Accepted',
  description: 'Book 100% safe & verified couple-friendly hotels in Boisar with local Aadhaar ID accepted. 3h/6h hourly & night stays near Boisar Station and Tarapur MIDC with Pay at Hotel Desk.',
  keywords: [
    'couple friendly hotels in boisar',
    'unmarried couple hotels in boisar',
    'rooms in boisar for couples',
    'local id accepted hotels boisar',
    'couple stay boisar',
    'hourly couple hotels boisar',
  ],
  alternates: {
    canonical: 'https://www.majhboisar.in/hotels/couple-friendly',
  },
  openGraph: {
    title: 'Couple Friendly Hotels in Boisar from ₹349 | Majh Boisar',
    description: 'Book verified couple-friendly hotels in Boisar with local ID accepted & Pay at Hotel Desk.',
    url: 'https://www.majhboisar.in/hotels/couple-friendly',
    siteName: 'Majh Boisar Hotels',
    locale: 'en_IN',
    type: 'website',
  },
};

export default function CoupleFriendlyHotelsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
