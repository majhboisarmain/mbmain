import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Hotels Near Tarapur MIDC Boisar — Business & Executive Stay',
  description: 'Book verified executive & business hotels near Tarapur MIDC, Boisar. Ideal for industrial visits, corporate stays & hourly transit rooms.',
  keywords: [
    'hotels near tarapur midc',
    'hotels in tarapur midc boisar',
    'business hotels boisar midc',
    'corporate stay tarapur boisar',
  ],
  alternates: {
    canonical: 'https://www.majhboisar.in/hotels/near-tarapur-midc',
  },
  openGraph: {
    title: 'Hotels Near Tarapur MIDC Boisar | Majh Boisar',
    description: 'Verified executive & corporate hotels near Tarapur MIDC Industrial Area, Boisar.',
    url: 'https://www.majhboisar.in/hotels/near-tarapur-midc',
    siteName: 'Majh Boisar Hotels',
    locale: 'en_IN',
    type: 'website',
  },
};

export default function NearTarapurMidcHotelsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
