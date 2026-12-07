import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { 
  MapPin, Phone, MessageSquare, Star, ShieldCheck, 
  ChevronRight, ExternalLink, Building2, Store, Truck, 
  ShoppingBag, Mail, Sparkles 
} from 'lucide-react';
import { getCategorySlug } from '@/lib/categories';

interface Props {
  params: Promise<{ loc: string }>;
}

export const revalidate = 60;

const KNOWN_LOCATIONS: Record<string, { title: string; areaKeywords: string[]; desc: string }> = {
  'boisar': {
    title: 'Boisar',
    areaKeywords: ['boisar', 'tarapur', 'navapur', 'ostwal', 'chitralaya'],
    desc: 'Explore verified shops, doctors, restaurants, schools, gyms and services across Boisar, Maharashtra.'
  },
  'boisar-west': {
    title: 'Boisar West',
    areaKeywords: ['boisar west', 'west'],
    desc: 'Browse verified businesses, shops, and professional services located in Boisar West, Maharashtra.'
  },
  'boisar-east': {
    title: 'Boisar East',
    areaKeywords: ['boisar east', 'east', 'chillar'],
    desc: 'Find trusted local businesses, healthcare providers, and retail stores in Boisar East.'
  },
  'tarapur': {
    title: 'Tarapur MIDC',
    areaKeywords: ['tarapur', 'midc', 'salwad'],
    desc: 'Discover industrial suppliers, fabrication units, logistics, and local services in Tarapur MIDC, Boisar.'
  },
  'palghar': {
    title: 'Palghar & Surrounding Area',
    areaKeywords: ['palghar', 'dahanu', 'boisar'],
    desc: 'Find verified businesses and services connecting Boisar, Palghar and nearby industrial corridors.'
  },
  'ostwal-empire': {
    title: 'Ostwal Empire Boisar',
    areaKeywords: ['ostwal', 'ostwal empire'],
    desc: 'Local directory of businesses, clinics, salons, and food joints in Ostwal Empire, Boisar.'
  },
  'chitralaya': {
    title: 'Chitralaya Boisar',
    areaKeywords: ['chitralaya', 'rooprajat'],
    desc: 'Verified shops, medical clinics, and daily services located in Chitralaya and Rooprajat Nagar, Boisar.'
  }
};

const POPULAR_CATEGORIES = [
  { name: 'Gyms & Fitness', slug: 'gyms-and-fitness-centers', icon: '💪' },
  { name: 'Restaurants & Dining', slug: 'restaurants-and-dining', icon: '🍽️' },
  { name: 'Doctors & Clinics', slug: 'doctors-and-specialists', icon: '🩺' },
  { name: 'Hospitals', slug: 'hospitals-and-emergency', icon: '🏥' },
  { name: 'Mobile Shops & Repair', slug: 'mobile-shops-and-repair', icon: '📱' },
  { name: 'Eye Opticians', slug: 'eye-care-and-opticians', icon: '👓' },
  { name: 'Schools & Education', slug: 'schools-and-colleges', icon: '🎓' },
  { name: 'CA & Tax Consultants', slug: 'ca-and-tax-consultants', icon: '💼' },
  { name: 'Beauty Salons', slug: 'salon-and-beauty-parlour', icon: '💇' },
  { name: 'Water Purifier & RO', slug: 'home-services-and-repairs', icon: '💧' },
  { name: 'Protein & Supplements', slug: 'protein-and-supplements', icon: '🏋️' },
  { name: 'Pharmacy & Medical', slug: 'medical-stores-and-pharmacy', icon: '💊' },
];

const FALLBACK_SHOWCASE_PHOTOS = [
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=600&auto=format&fit=crop&q=80'
];

function parseGalleryImages(imageStr?: string | null): string[] {
  if (!imageStr) return [];
  if (imageStr.includes('||gallery_sep||')) {
    return imageStr.split('||gallery_sep||').map(s => s.trim()).filter(Boolean);
  }
  if (imageStr.startsWith('[') && imageStr.endsWith(']')) {
    try {
      const parsed = JSON.parse(imageStr);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {}
  }
  return [imageStr.trim()];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { loc } = await params;
  const locLower = loc.toLowerCase().trim();
  const locationInfo = KNOWN_LOCATIONS[locLower] || {
    title: loc.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    desc: `Browse top verified local businesses, shops, and services in ${loc.replace(/-/g, ' ')}, Boisar.`
  };

  const isCityRoot = locLower === 'boisar' || locLower === 'palghar';
  const title = isCityRoot
    ? `${locationInfo.title} Website — #1 City Directory, Shops & Services | Majh Boisar`
    : `Top Businesses & Services in ${locationInfo.title} | Majh Boisar`;
  const description = `${locationInfo.title} local website and directory. ${locationInfo.desc}`;
  const canonicalUrl = `https://www.majhboisar.in/location/${locLower}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
      },
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Majh Boisar Directory',
      type: 'website',
      images: [
        {
          url: 'https://www.majhboisar.in/majh-boisar-mb-logo.png',
          width: 800,
          height: 600,
          alt: `Businesses in ${locationInfo.title}`,
        },
      ],
      locale: 'en_IN',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    keywords: [
      `${locationInfo.title.toLowerCase()} website`,
      `${locationInfo.title.toLowerCase()} city website`,
      `${locationInfo.title.toLowerCase()} portal`,
      `${locationInfo.title.toLowerCase()} directory`,
      `businesses in ${locationInfo.title.toLowerCase()}`,
      `shops in ${locationInfo.title.toLowerCase()}`,
      `services in ${locationInfo.title.toLowerCase()}`,
      'boisar directory',
      'majh boisar',
    ],
  };
}

export default async function LocationPage({ params }: Props) {
  const { loc } = await params;
  const locLower = loc.toLowerCase().trim();
  const locationInfo = KNOWN_LOCATIONS[locLower] || {
    title: loc.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    areaKeywords: [loc.replace(/-/g, ' ')],
    desc: `Verified local businesses and services in ${loc.replace(/-/g, ' ')}, Boisar.`
  };

  // Find matching businesses from Supabase
  const orConditions = locationInfo.areaKeywords.map(k => ({
    OR: [
      { location: { contains: k, mode: 'insensitive' as const } },
      { address: { contains: k, mode: 'insensitive' as const } },
      { locality: { contains: k, mode: 'insensitive' as const } }
    ]
  }));

  const businesses = await prisma.business.findMany({
    where: {
      OR: orConditions.flatMap(c => c.OR),
      verified: true
    },
    orderBy: [
      { rating: 'desc' },
      { views: 'desc' },
      { id: 'asc' }
    ],
    take: 50
  });

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Home',
        'item': 'https://www.majhboisar.in'
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': 'Locations',
        'item': 'https://www.majhboisar.in/location/boisar'
      },
      {
        '@type': 'ListItem',
        'position': 3,
        'name': locationInfo.title,
        'item': `https://www.majhboisar.in/location/${locLower}`
      }
    ]
  };

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    'itemListElement': businesses.slice(0, 10).map((b, idx) => ({
      '@type': 'ListItem',
      'position': idx + 1,
      'name': b.name,
      'url': `https://www.majhboisar.in/business/${b.slug || b.id}`
    }))
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />

      {/* Clean Compact Breadcrumb strip */}
      <div className="bg-white border-b border-slate-200/90 px-4 py-2 text-left">
        <div className="max-w-7xl mx-auto flex items-center text-xs text-slate-500 font-medium">
          <nav aria-label="Breadcrumb" className="flex items-center space-x-1.5 flex-wrap">
            <Link href="/" className="hover:text-teal-700 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/location/boisar" className="hover:text-teal-700 transition-colors">Locations</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-900 font-bold">{locationInfo.title}</span>
          </nav>
        </div>
      </div>

      {/* Compact & Clean Styled Header */}
      <header className="bg-white border-b border-slate-200/90 py-4 px-4 sm:px-6 text-left shadow-2xs">
        <div className="max-w-7xl mx-auto space-y-2.5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200/70">
              <MapPin className="w-3 h-3 text-teal-700" />
              <span>Locality Directory · Boisar</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Businesses & Services in {locationInfo.title}
            </h1>
            <p className="text-xs text-slate-600 font-medium max-w-2xl leading-relaxed">
              {locationInfo.desc} Direct phone numbers, addresses, and WhatsApp enquiry.
            </p>
          </div>

          {/* Compact Category Scroll Chips */}
          <div className="pt-1">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1">
              {POPULAR_CATEGORIES.map(cat => (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  className="bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-slate-700 hover:text-teal-900 text-[11px] font-bold px-3 py-1 rounded-full transition-all flex items-center gap-1.5 shrink-0 shadow-2xs"
                >
                  <span className="text-xs">{cat.icon}</span>
                  <span>{cat.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Main 12-Column Justdial Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 text-left">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: 3-Image Business Cards (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
              <h2 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-1.5">
                <Store className="w-4 h-4 text-teal-700" />
                <span>Verified Listings in {locationInfo.title} ({businesses.length})</span>
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                Boisar, Palghar
              </span>
            </div>

            {businesses.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-2xs space-y-3">
                <Building2 className="w-12 h-12 text-slate-400 mx-auto" />
                <h3 className="text-base font-bold text-slate-900">No businesses listed in this locality yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Do you own a store, clinic or service in {locationInfo.title}?
                </p>
                <div className="pt-2">
                  <Link
                    href="/register-business"
                    className="inline-flex items-center gap-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-xs"
                  >
                    List Your Business Free
                  </Link>
                </div>
              </div>
            ) : (
              businesses.map((biz) => {
                const activeSlug = biz.slug || biz.id.toString();
                const bizHref = `/business/${activeSlug}`;
                const rawGallery = parseGalleryImages(biz.image);
                const coverImage = rawGallery[0] || '/majh-boisar-mb-logo.png';
                
                // Clean real photos only (Zero fake stock demo photos)
                const allPhotos = rawGallery.length > 0 ? rawGallery : [coverImage];

                const cleanPhone = (biz.phone || '').replace(/\D/g, '');
                const cleanWa = (biz.whatsapp || biz.phone || '').replace(/\D/g, '');
                const waLink = `https://wa.me/91${cleanWa}?text=${encodeURIComponent(`Hello ${biz.name}, I saw your listing on Majh Boisar directory.`)}`;
                const hasHomeDelivery = Boolean(biz.hasHomeDelivery);
                const displayAddress = biz.address || `${biz.location || 'Boisar'}, Palghar - 401501`;

                return (
                  <div
                    key={biz.id}
                    className="bg-white border border-slate-200/90 hover:border-teal-500/50 rounded-2xl p-3 sm:p-4 shadow-2xs hover:shadow-md transition-all flex flex-col gap-3 group text-left"
                  >
                    {/* Top Row: Thumbnail Left + Business Details Right */}
                    <div className="flex flex-row gap-3 sm:gap-4 items-start">
                      <Link
                        href={bizHref}
                        className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-none overflow-hidden border border-slate-200/90 bg-slate-50 shadow-2xs block group/photo"
                      >
                        <img
                          src={coverImage}
                          alt={biz.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover/photo:scale-105 transition-transform duration-300"
                        />
                      </Link>

                      <Link href={bizHref} className="flex-1 min-w-0 block space-y-1.5 focus:outline-none">
                        <div className="flex items-start gap-1.5">
                          {biz.verified && (
                            <span title="Verified on Majh Boisar" className="inline-flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-teal-700 text-white shrink-0 mt-0.5">
                              <ShieldCheck className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            </span>
                          )}
                          <h3 className="font-black text-[15px] sm:text-lg text-slate-900 leading-snug group-hover:text-teal-700 transition-colors line-clamp-2">
                            {biz.name}
                          </h3>
                        </div>

                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                          <span className="bg-[#09843c] text-white text-[10.5px] sm:text-xs font-black px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 shrink-0">
                            <span>{biz.rating ? Number(biz.rating).toFixed(1) : '5.0'}</span>
                            <Star className="w-2.5 h-2.5 fill-white text-white" />
                          </span>
                          <span className="text-[11px] sm:text-xs font-semibold text-slate-500 shrink-0">
                            {biz.reviewCount || 0} ratings
                          </span>
                          <span className="bg-teal-50 border border-teal-200/80 text-teal-800 text-[9.5px] sm:text-[10.5px] font-bold px-2 py-0.5 rounded shrink-0">
                            {biz.category}
                          </span>
                          {hasHomeDelivery && (
                            <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-[9.5px] font-black px-1.5 py-0.5 rounded inline-flex items-center gap-1 shrink-0">
                              <Truck className="w-2.5 h-2.5" />
                              <span>Delivery</span>
                            </span>
                          )}
                        </div>

                        <p className="text-[11.5px] sm:text-xs text-slate-600 font-medium flex items-start gap-1 line-clamp-2">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                          <span>{displayAddress}</span>
                        </p>
                      </Link>
                    </div>

                    {/* Bottom Row: Side-by-Side 3 Action Buttons */}
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 pt-2.5 border-t border-slate-100">
                      <a
                        href={cleanPhone ? `tel:${cleanPhone}` : '#'}
                        className="bg-[#09843c] hover:bg-[#076b30] text-white font-black text-[11px] sm:text-xs px-2 py-2 rounded-xl flex items-center justify-center gap-1 transition-all shadow-2xs cursor-pointer"
                      >
                        <Phone className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-white shrink-0" />
                        <span className="truncate">{cleanPhone || 'Call'}</span>
                      </a>

                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-emerald-50/70 hover:bg-emerald-100 border border-[#09843c]/40 text-[#09843c] font-black text-[11px] sm:text-xs px-2 py-2 rounded-xl flex items-center justify-center gap-1 transition-all cursor-pointer shadow-2xs"
                      >
                        <MessageSquare className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#09843c] shrink-0" />
                        <span className="truncate">WhatsApp</span>
                      </a>

                      <Link
                        href={bizHref}
                        className={`${hasHomeDelivery ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-[#0076db] hover:bg-[#0062b8]'} text-white font-black text-[11px] sm:text-xs px-2 py-2 rounded-xl flex items-center justify-center gap-1 transition-all shadow-2xs cursor-pointer`}
                      >
                        {hasHomeDelivery ? (
                          <>
                            <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white shrink-0" />
                            <span className="truncate">Order</span>
                          </>
                        ) : (
                          <>
                            <Mail className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white shrink-0" />
                            <span className="truncate">Enquiry</span>
                          </>
                        )}
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column: Local Ads & Nearby Locality Directory (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Ad Banner 1 - Direct Image */}
            <a
              href="https://wa.me/917769947217?text=Hello%20Majh%20Boisar!%20I%20want%20to%20advertise%20my%20business%20locally."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full aspect-square rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md relative overflow-hidden group block cursor-pointer transition-all hover:scale-[1.01]"
            >
              <img
                src="/grow-your-business-locally.png"
                alt="Grow Your Business Locally - Majh Boisar"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </a>

            {/* Other Boisar Localities Nav Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs text-left space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-teal-700" />
                <span>Other Localities in Boisar</span>
              </h3>
              <div className="space-y-1.5 text-xs">
                {Object.entries(KNOWN_LOCATIONS)
                  .filter(([key]) => key !== locLower)
                  .map(([key, info]) => (
                    <Link
                      key={key}
                      href={`/location/${key}`}
                      className="bg-slate-50 hover:bg-teal-50 border border-slate-200/80 hover:border-teal-200 p-2.5 rounded-xl text-slate-700 hover:text-teal-900 transition-colors flex items-center justify-between shadow-2xs block"
                    >
                      <span className="font-bold">{info.title}</span>
                      <ChevronRight className="w-3 h-3 text-slate-400" />
                    </Link>
                  ))}
              </div>
            </div>

            {/* Ad Banner 2 - Direct Image */}
            <a
              href="https://wa.me/917769947217?text=Hello%20Majh%20Boisar!%20I%20want%20to%20get%20featured%20and%20grow%20my%20business."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full aspect-square rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md relative overflow-hidden group block cursor-pointer transition-all hover:scale-[1.01]"
            >
              <img
                src="/grow-your-business-locally.png"
                alt="Grow Your Business Locally - Majh Boisar"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </a>

          </div>

        </div>
      </main>
    </div>
  );
}
