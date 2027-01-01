import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  ChevronDown,
  Globe,
  Mail,
  MessageSquare,
  Store,
  MapPin,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'About Majh Boisar | Local Business & Community Directory',
  description:
    'Learn about Majh Boisar — founded by Ganesh Bhadane (B.Tech Computer Engineer). Boisar & Palghar’s #1 local city platform connecting residents and businesses.',
  alternates: {
    canonical: 'https://www.majhboisar.in/about',
  },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-clip">
      {/* 1. Full-Bleed Dramatic Centered Hero (Zomato Style, Majh Boisar Brand) */}
      <section className="relative min-h-[82vh] sm:min-h-[86vh] w-full flex flex-col items-center justify-center text-center text-white px-4 py-16 overflow-hidden bg-slate-950">
        {/* Blended Full-Bleed Background */}
        <Image
          src="/places/kelve-beach.jpg"
          alt="Boisar & Palghar Coast"
          fill
          priority
          quality={80}
          sizes="100vw"
          className="object-cover object-center opacity-35 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#042f2e]/80 via-[#0f172a]/70 to-[#020617]/92" />

        {/* Centered Content */}
        <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center space-y-5">
          <img
            src="/majh-boisar-full-logo.png"
            alt="Majh Boisar"
            className="h-12 sm:h-16 w-auto object-contain brightness-0 invert drop-shadow-lg select-none"
          />

          <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.1] drop-shadow-sm">
            Boisar&apos;s #1 local city platform
          </h1>

          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm sm:text-base px-7 py-3 rounded-xl shadow-lg shadow-teal-900/40 transition-all active:scale-95"
          >
            <span>Explore Boisar</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <p className="text-sm sm:text-base text-slate-200/90 max-w-lg leading-relaxed pt-1">
            Find verified local shops, hotels, homes, jobs &amp; everyday services across Boisar and Palghar
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/download-app"
              className="inline-flex items-center gap-2 bg-black/50 hover:bg-black/70 backdrop-blur-md border border-white/25 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              <span>Install Mobile App</span>
            </Link>
            <Link
              href="/dashboard?register=true"
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/25 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors"
            >
              <Store className="w-4 h-4" />
              <span>List Your Business</span>
            </Link>
          </div>
        </div>

        {/* Scroll Indicator */}
        <a
          href="#mission"
          className="relative z-10 mt-12 sm:mt-16 inline-flex flex-col items-center gap-1 text-xs font-medium text-white/75 hover:text-white transition-colors"
        >
          <span>Scroll down</span>
          <ChevronDown className="w-4 h-4 animate-bounce" />
        </a>
      </section>

      {/* 2. White Editorial Statement Section with Floating Images + 3-Col Stats Bar */}
      <section
        id="mission"
        className="relative bg-white py-20 sm:py-28 px-4 sm:px-6 lg:px-8 overflow-hidden"
      >
        {/* Subtle Curved Background Accents */}
        <div className="pointer-events-none select-none absolute -top-20 -left-20 w-72 h-72 rounded-full border border-teal-100/90" />
        <div className="pointer-events-none select-none absolute bottom-10 -right-16 w-80 h-80 rounded-full border border-teal-100/90" />

        {/* Floating Studio Cards (Desktop Only — exact Zomato editorial feel) */}
        <div className="hidden lg:block pointer-events-none select-none">
          <div className="absolute left-8 xl:left-16 top-28 w-40 aspect-[4/3] rounded-2xl overflow-hidden shadow-xl border border-slate-100 -rotate-6 bg-[#ebedf0]">
            <Image src="/8 images/Properties.png" alt="" fill sizes="160px" className="object-cover" />
          </div>
          <div className="absolute right-8 xl:right-16 top-16 w-40 aspect-[4/3] rounded-2xl overflow-hidden shadow-xl border border-slate-100 rotate-6 bg-[#ebedf0]">
            <Image src="/8 images/Hotels.png" alt="" fill sizes="160px" className="object-cover" />
          </div>
          <div className="absolute right-12 xl:right-24 bottom-24 w-36 aspect-[4/3] rounded-2xl overflow-hidden shadow-xl border border-slate-100 -rotate-3 bg-[#ebedf0]">
            <Image src="/8 images/Food-Dining.png" alt="" fill sizes="144px" className="object-cover" />
          </div>
          <div className="absolute left-16 xl:left-28 bottom-28 w-32 aspect-[4/3] rounded-2xl overflow-hidden shadow-lg border border-slate-100 rotate-3 bg-[#ebedf0]">
            <Image src="/8 images/Travels.png" alt="" fill sizes="128px" className="object-cover" />
          </div>
        </div>

        {/* Centered Headline */}
        <div className="relative z-10 max-w-2xl mx-auto text-center space-y-4">
          <h2 className="text-3xl sm:text-5xl font-extrabold text-teal-700 tracking-tight leading-[1.12]">
            Everything local,
            <br />
            made simple
          </h2>
          <p className="text-sm sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto">
            Built for Boisar, Tarapur MIDC, and Palghar — helping residents discover trusted local businesses and connect directly without middlemen.
          </p>
        </div>

        {/* Floating 3-Column Stats Pill Card */}
        <div className="relative z-10 max-w-3xl mx-auto mt-14 sm:mt-16 bg-white border border-slate-200/90 rounded-3xl shadow-lg shadow-slate-200/60 p-5 sm:p-7">
          <div className="grid grid-cols-3 divide-x divide-slate-200 text-center">
            <div className="px-2 sm:px-5 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3">
              <div>
                <p className="text-xl sm:text-3xl font-extrabold text-slate-900">1,000+</p>
                <p className="text-[11px] sm:text-sm text-slate-500 font-medium mt-0.5">local listings</p>
              </div>
              <div className="hidden sm:flex w-10 h-10 rounded-xl bg-teal-50 text-teal-700 items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
            </div>

            <div className="px-2 sm:px-5 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3">
              <div>
                <p className="text-xl sm:text-3xl font-extrabold text-slate-900">59+</p>
                <p className="text-[11px] sm:text-sm text-slate-500 font-medium mt-0.5">categories</p>
              </div>
              <div className="hidden sm:flex w-10 h-10 rounded-xl bg-teal-50 text-teal-700 items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
            </div>

            <div className="px-2 sm:px-5 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3">
              <div>
                <p className="text-xl sm:text-3xl font-extrabold text-slate-900">0%</p>
                <p className="text-[11px] sm:text-sm text-slate-500 font-medium mt-0.5">commission</p>
              </div>
              <div className="hidden sm:flex w-10 h-10 rounded-xl bg-teal-50 text-teal-700 items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Founder Spotlight Section */}
      <section className="bg-slate-50 border-t border-slate-200/80 py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-start gap-6">
              <div className="w-18 h-18 sm:w-24 sm:h-24 rounded-2xl bg-teal-700 text-white flex items-center justify-center text-2xl sm:text-4xl font-extrabold shrink-0 shadow-sm">
                GB
              </div>

              <div className="space-y-3.5 flex-1 min-w-0">
                <div>
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Founder &amp; Lead Engineer
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5 tracking-tight">
                    Ganesh Bhadane
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                    B.Tech Computer Engineer · Founder, Majh Boisar &amp; BuildLabs Digital
                  </p>
                </div>

                <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-2xl">
                  Ganesh Bhadane created Majh Boisar with a simple goal: bring every trusted shop, doctor, hotel, home service, and job opportunity in Boisar onto one fast, easy-to-use digital platform — helping residents find what they need instantly and giving local business owners genuine online visibility.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <a
                    href="https://wa.me/917769947217?text=Hi%20Ganesh,%20I%20reached%20out%20via%20Majh%20Boisar%20About%20page."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href="mailto:majhboisar@gmail.com"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>majhboisar@gmail.com</span>
                  </a>
                  <a
                    href="https://buildlabsdigital.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <Globe className="w-4 h-4" />
                    <span>buildlabsdigital.com</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Minimal Bottom CTA */}
          <div className="mt-8 text-center space-y-3">
            <p className="text-sm font-bold text-slate-900">Own a business in Boisar?</p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/dashboard?register=true"
                className="bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl transition-colors"
              >
                List Business Free
              </Link>
              <Link
                href="/claim-business"
                className="bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl transition-colors"
              >
                Claim Existing Listing
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
