import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Hotels Near Boisar Railway Station from ₹349 — Walkable Stay',
  description: 'Find verified budget, executive & hourly hotels near Boisar Railway Station (West & East). Instant booking with Pay at Hotel Desk.',
  keywords: [
    'hotels near boisar railway station',
    'hotel near boisar station',
    'lodge near boisar railway station',
    'budget rooms near boisar station',
  ],
  alternates: {
    canonical: 'https://www.majhboisar.in/hotels/near-railway-station',
  },
  openGraph: {
    title: 'Hotels Near Boisar Railway Station | Majh Boisar',
    description: 'Verified budget & executive hotels walkable from Boisar Railway Station.',
    url: 'https://www.majhboisar.in/hotels/near-railway-station',
    siteName: 'Majh Boisar Hotels',
    locale: 'en_IN',
    type: 'website',
  },
};

export default function NearRailwayStationHotelsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
