import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { LanguageProvider } from "@/context/LanguageContext";
import Navbar from "@/components/Navbar";

import NetworkStatusListener from "@/components/NetworkStatusListener";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import ScrollToTopOnNav from "@/components/ScrollToTopOnNav";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import VisitorTracker from "@/components/VisitorTracker";
import WhatsAppHelpFloating from "@/components/WhatsAppHelpFloating";
import SiteFooter from "@/components/SiteFooter";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0f766e",
};

export const metadata: Metadata = {
  title: {
    default: "Majh Boisar — Boisar & Palghar #1 City Website, Directory & Local Search",
    template: "%s | Majh Boisar",
  },
  description: "Boisar and Palghar district's #1 local city website and directory — Yahan sab milega! 1000+ verified shops, hotels, flats on rent/sale, home services, doctors, Tarapur MIDC jobs & cabs.",
  keywords: [
    "boisar website", "palghar website", "boisar city website", "palghar portal", "palghar district website", "boisar online portal", "boisar official website",
    "majh boisar", "majha boisar", "maza boisar", "majhe boisar", "maze boisar", "majhboisar", "majhaboisar", "mazaboisar", "boisar majh", "boisar maza", "boisar majha", "boisar city",
    "माझं बोईसर", "माझा बोईसर", "माझे बोईसर", "बोईसर माझं", "बोईसर", "boisar portal", "boisar city directory", "boisar info", "boisar local search",
    "palghar directory", "palghar local search", "palghar business directory", "palghar city guide",
    "gym near me", "gym in boisar", "best gym in boisar", "fitness center boisar", "protein shop in boisar", "protein and supplements boisar",
    "resorts in boisar", "resorts near boisar", "kelwa beach resort", "kelve beach resort", "dahanu resort", "private pool villa boisar", "palghar resorts", "day picnic resorts near boisar", "weekend resorts near mumbai", "farmhouse on rent in boisar", "waterpark resort near boisar",
    "boisar hotel", "hotels in boisar", "best hotel in boisar", "couple friendly hotel in boisar", "hourly hotels in boisar", "rooms in boisar", "hotel near boisar railway station", "hotel in tarapur midc", "budget hotel boisar", "lodge in boisar",
    "properties in boisar", "flats in boisar", "1 bhk in boisar", "1 bhk flat in boisar", "2 bhk in boisar", "2 bhk flat in boisar", "flats for sale in boisar", "flat for rent in boisar", "plots in boisar", "real estate agent in boisar", "boisar real estate", "ostwal empire flats",
    "boisar local directory", "shops in boisar", "doctors in boisar", "hospitals in boisar", "clinics in boisar", "pathology lab boisar", "medical store boisar",
    "tarapur midc jobs", "boisar midc job fair", "jobs in boisar", "urgent vacancy in tarapur", "chemical company jobs in tarapur", "tempo service near me", "tempo services in boisar",
    "chota hathi tempo boisar", "tempo helpline boisar", "car rental in boisar", "travels near me in boisar", "cab booking boisar", "auto rickshaw boisar",
    "restaurants in boisar", "food delivery boisar", "best cafe in boisar", "pure veg food boisar", "dhaba in boisar",
    "blood donation in boisar", "boisar blood donors", "emergency blood boisar", "blood bank in boisar", "boisar helpline", "tarapur midc directory",
    "ro repair boisar", "ro repair in boisar", "water purifier repair boisar", "home services boisar", "ac repair in boisar", "electrician in boisar", "plumber in boisar", "house maid in boisar",
    "justdial boisar", "justdial alternative boisar", "housing boisar", "agoda boisar", "oyo hotels in boisar"
  ],
  authors: [
    { name: "Ganesh Bhadane", url: "https://www.majhboisar.in" },
    { name: "Majh Boisar" }
  ],
  creator: "Ganesh Bhadane (B.Tech Computer Engineer)",
  publisher: "Ganesh Bhadane — Founder & Lead Engineer, Majh Boisar",
  metadataBase: new URL("https://www.majhboisar.in"),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  alternates: {
    canonical: "/",
  },
  manifest: "/manifest.json",
  openGraph: {
    title: "Majh Boisar (माझं बोईसर / Majha Boisar) — #1 City Directory & Search Engine",
    description: "Boisar's #1 All-in-One City Portal (माझं बोईसर) — Yahan sab milega! 1000+ verified local shops, budget & hourly hotels, flats on rent/sale, home services, doctors, Tarapur MIDC jobs, resorts & transport in Boisar.",
    url: "https://www.majhboisar.in",
    siteName: "Majh Boisar (माझं बोईसर / Majha Boisar)",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/imagess/MajhBoisar%20Local%20Directory%20Banner.webp",
        width: 1200,
        height: 630,
        alt: "Majh Boisar — Boisar ka Local Business Directory",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Majh Boisar (माझं बोईसर / Majha Boisar) — Boisar's #1 City Portal",
    description: "Boisar me sab kuch milega — 1000+ verified shops, hotels, flats, doctors, MIDC jobs & home services on Majh Boisar.",
    images: ["/imagess/MajhBoisar%20Local%20Directory%20Banner.webp"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  other: {
    "geo.region": "IN-MH",
    "geo.placename": "Boisar, Palghar, Maharashtra",
    "geo.position": "19.8000;72.7500",
    "ICBM": "19.8000, 72.7500"
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Majh Boisar",
  "alternateName": [
    "Majh Boisar", 
    "Majha Boisar", 
    "Maza Boisar", 
    "Majhe Boisar",
    "Maze Boisar",
    "MajhBoisar", 
    "MajhaBoisar",
    "MazaBoisar",
    "माझं बोईसर", 
    "माझा बोईसर", 
    "माझे बोईसर",
    "बोईसर माझं",
    "बोईसर", 
    "Boisar Majh",
    "Boisar Maza",
    "Boisar Majha",
    "Boisar City Directory", 
    "Boisar Local Search",
    "Boisar Portal",
    "Boisar Website",
    "Palghar Website",
    "Boisar City Website",
    "Palghar Directory",
    "Palghar Portal"
  ],
  "url": "https://www.majhboisar.in",
  "potentialAction": {
    "@type": "SearchAction",
    "target": "https://www.majhboisar.in/search?query={search_term_string}",
    "query-input": "required name=search_term_string"
  },
  "description": "Boisar's #1 All-in-One City Portal & Local Search Engine (माझं बोईसर). Boisar me sab kuch milega — 1000+ verified shops, hotels, flats on rent/sale, home services, doctors, Tarapur MIDC jobs, cabs & blood donors in Boisar, Palghar."
};

const ganeshBhadanePersonJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Ganesh Bhadane",
  "jobTitle": "Founder & Lead Software Engineer",
  "description": "Ganesh Bhadane is a B.Tech Computer Engineer and the Founder of Majh Boisar (माझं बोईसर) — Boisar's #1 verified hyperlocal digital search engine and city ecosystem.",
  "alumniOf": {
    "@type": "EducationalOrganization",
    "name": "Bachelor of Technology in Computer Engineering (B.Tech Computer Science)"
  },
  "knowsAbout": [
    "Computer Engineering",
    "Software Development",
    "Hyperlocal Search Engines",
    "Digital Ecosystems",
    "Next.js & Web Development",
    "Local Commerce & City Tech"
  ],
  "url": "https://www.majhboisar.in",
  "sameAs": [
    "https://instagram.com/majhboisar"
  ]
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Majh Boisar",
  "alternateName": ["Majha Boisar", "Maza Boisar", "माझं बोईसर"],
  "url": "https://www.majhboisar.in",
  "logo": "https://www.majhboisar.in/majh-boisar-mb-logo.png",
  "founder": {
    "@type": "Person",
    "name": "Ganesh Bhadane",
    "jobTitle": "Founder & Lead Software Engineer",
    "description": "B.Tech Computer Engineer and creator of Majh Boisar hyperlocal super-app."
  },
  "sameAs": [
    "https://instagram.com/majhboisar",
    "https://facebook.com/majhboisar"
  ],
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Boisar",
    "addressRegion": "Maharashtra",
    "postalCode": "401501",
    "addressCountry": "IN"
  }
};

const siteNavigationJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  "itemListElement": [
    {
      "@type": "SiteNavigationElement",
      "position": 1,
      "name": "Properties in Boisar — Flats, Plots & 1/2 BHK",
      "url": "https://www.majhboisar.in/properties"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 2,
      "name": "Hotels & Hourly Day-Stay in Boisar",
      "url": "https://www.majhboisar.in/hotels"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 3,
      "name": "Travels in Boisar — Tour & Travels, Cabs & Transport",
      "url": "https://www.majhboisar.in/hire-vehicle"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 4,
      "name": "Home Services & Repairs in Boisar",
      "url": "https://www.majhboisar.in/services"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 5,
      "name": "Find Jobs in Boisar & Tarapur MIDC",
      "url": "https://www.majhboisar.in/jobs"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 6,
      "name": "Resorts & Pool Villas in Boisar & Kelwa Beach",
      "url": "https://www.majhboisar.in/resorts"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 7,
      "name": "Emergency Blood Donors in Boisar",
      "url": "https://www.majhboisar.in/blood-donation"
    },
    {
      "@type": "SiteNavigationElement",
      "position": 8,
      "name": "Advertise & Promote Business in Boisar",
      "url": "https://www.majhboisar.in/advertise"
    }
  ]
};

const localBusinessDirectoryJsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "Majh Boisar — Boisar Local Search Engine & City Directory",
  "image": "https://www.majhboisar.in/majh-boisar-mb-logo.png",
  "@id": "https://www.majhboisar.in",
  "url": "https://www.majhboisar.in",
  "telephone": "+919022388123",
  "priceRange": "₹ - ₹₹₹",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Boisar West & East, Tarapur MIDC",
    "addressLocality": "Boisar",
    "addressRegion": "Maharashtra",
    "postalCode": "401501",
    "addressCountry": "IN"
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": 19.8037,
    "longitude": 72.7554
  },
  "areaServed": [
    { "@type": "City", "name": "Boisar" },
    { "@type": "AdministrativeArea", "name": "Tarapur MIDC" },
    { "@type": "AdministrativeArea", "name": "Palghar" },
    { "@type": "AdministrativeArea", "name": "Kelwa Beach" },
    { "@type": "AdministrativeArea", "name": "Dahanu" },
    { "@type": "AdministrativeArea", "name": "Ostwal Empire" },
    { "@type": "AdministrativeArea", "name": "Boisar Station" }
  ],
  "openingHoursSpecification": {
    "@type": "OpeningHoursSpecification",
    "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    "opens": "00:00",
    "closes": "23:59"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.9",
    "reviewCount": "4850",
    "bestRating": "5",
    "worstRating": "1"
  },
  "founder": {
    "@type": "Person",
    "name": "Ganesh Bhadane",
    "jobTitle": "Founder & Lead Software Engineer",
    "description": "Ganesh Bhadane is a B.Tech Computer Engineer and the Founder & Architect of Majh Boisar."
  }
};

const localFaqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "Who is the owner and founder of Majh Boisar?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Majh Boisar (माझं बोईसर) was founded and developed by Ganesh Bhadane, a professional B.Tech Computer Engineer. He built Majh Boisar as a modern, high-speed hyperlocal city directory and digital super-app connecting residents, businesses, hotels, real estate, and industries across Boisar and Tarapur MIDC."
      }
    },
    {
      "@type": "Question",
      "name": "What is Majh Boisar (माझं बोईसर)?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Majh Boisar (majhboisar.in) is Boisar's #1 All-in-One local city portal and search engine. Yahan Boisar me sab kuch milega — 1000+ verified shops, budget & hourly hotels, flats for sale/rent, home services, doctors, Tarapur MIDC jobs, cabs, tempo & emergency blood donors."
      }
    },
    {
      "@type": "Question",
      "name": "How to book hourly hotels and night stays in Boisar?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "You can browse verified hotels near Boisar Railway Station and Tarapur MIDC directly on Majh Boisar Hotels portal (majhboisar.in/hotels) with transparent 3-hour, 6-hour, and overnight rates with instant hotel WhatsApp confirmation."
      }
    },
    {
      "@type": "Question",
      "name": "How to hire verified house maids and home cooks in Boisar?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Visit Majh Boisar Home Services (majhboisar.in/services) to find background-verified house maids, cooks, babysitters, and cleaning helpers across Boisar West, Boisar East, and Ostwal Empire."
      }
    },
    {
      "@type": "Question",
      "name": "Where can I find direct jobs in Tarapur MIDC & Boisar?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Majh Boisar Jobs portal (majhboisar.in/jobs) updates direct hiring vacancies daily for chemical plants, engineering companies, pharma units, office admin, sales, and delivery jobs in Tarapur MIDC and Boisar."
      }
    },
    {
      "@type": "Question",
      "name": "How to list my shop or business on Majh Boisar?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Shop owners and service professionals can list their business for free on Majh Boisar by visiting majhboisar.in and clicking 'List My Business' to reach over 50,000+ local Boisar customers."
      }
    }
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full dark`}>
      <head>
        {/* Google Tag Manager */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-K2LRR286');`,
          }}
        />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192x192.png" />
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <link rel="preload" as="image" href="/majh-boisar-mb-logo.png" />
        <link rel="preload" as="image" type="image/webp" href="/imagess/home icons/properties.webp" fetchPriority="high" />
        <link rel="preload" as="image" type="image/webp" href="/imagess/home icons/jobs.webp" fetchPriority="high" />
        <link rel="preload" as="image" type="image/webp" href="/imagess/home icons/servies.webp" fetchPriority="high" />
        <link rel="preload" as="image" type="image/webp" href="/imagess/home icons/hotels.webp" fetchPriority="high" />
      </head>
      <body className="min-h-full bg-white text-slate-800 font-sans antialiased flex flex-col">
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-K2LRR286"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ganeshBhadanePersonJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteNavigationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessDirectoryJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localFaqJsonLd) }}
        />
        {/* Google Analytics GA4 with Next.js App Router Page Tracking */}
        <GoogleAnalytics />
        <Script id="google-translate-init" strategy="lazyOnload">
          {`
            function googleTranslateElementInit() {
              if (window.google && window.google.translate) {
                new window.google.translate.TranslateElement({
                  pageLanguage: 'en',
                  includedLanguages: 'en,hi,mr',
                  autoDisplay: false
                }, 'google_translate_element');
              }
            }
          `}
        </Script>
        <Script
          id="google-translate-script"
          src="//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
          strategy="lazyOnload"
        />
        <LanguageProvider>
          <AppProvider>
            <Suspense fallback={null}>
              <ScrollToTopOnNav />
            </Suspense>
            <ServiceWorkerRegister />
            <NetworkStatusListener />
            <VisitorTracker />
            <WhatsAppHelpFloating />
            <div className="w-full min-h-screen flex flex-col relative">
              <Suspense fallback={<div className="h-16 bg-white border-b border-slate-200 w-full shrink-0" />}>
                <Navbar />
              </Suspense>
              <main className="flex-1 flex flex-col">
                {children}
              </main>
              <SiteFooter />
            </div>
          </AppProvider>
        </LanguageProvider>
        <Script id="chunk-css-recovery" strategy="beforeInteractive">
          {`(function(){
            function tryReload(){
              try{
                var last=Number(sessionStorage.getItem('mb_asset_reload')||'0');
                if(Date.now()-last>15000){
                  sessionStorage.setItem('mb_asset_reload',String(Date.now()));
                  window.location.reload();
                }
              }catch(e){}
            }
            window.addEventListener('error',function(e){
              var t=e&&e.target;
              if(!t)return;
              var url=t.href||t.src||'';
              if((t.tagName==='LINK'||t.tagName==='SCRIPT')&&url.indexOf('/_next/static/')!==-1){
                tryReload();
              }
            },true);
            window.addEventListener('unhandledrejection',function(e){
              var msg=String((e&&e.reason&&(e.reason.message||e.reason))||'');
              if(msg.indexOf('ChunkLoadError')!==-1||msg.indexOf('Loading chunk')!==-1||msg.indexOf('Loading CSS chunk')!==-1){
                tryReload();
              }
            });
          })();`}
        </Script>
        <Script src="https://sdk.cashfree.com/js/v3/cashfree.js" strategy="lazyOnload" id="cashfree-checkout-global" />
      </body>
    </html>
  );
}
