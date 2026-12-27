import type { Metadata } from 'next';
import Link from 'next/link';
import { Receipt, Printer, MessageSquare, ShieldCheck, CheckCircle2, ArrowRight, Clock, IndianRupee } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Free Billing Software in Boisar — GST & Retail Invoice Maker for Business',
  description:
    'Create free GST & non-GST bills, A4 PDF invoices, and share receipts on WhatsApp. Best free billing software for local shops, clinics, salons, and businesses in Boisar & Palghar.',
  keywords: [
    'billing software in boisar',
    'free billing software for business',
    'free billing software boisar',
    'gst billing software boisar',
    'invoice generator boisar',
    'shop billing software palghar',
    'retail billing app boisar',
    'free invoice maker india',
    'majh boisar billing software',
    'tarapur midc billing software',
  ],
  alternates: {
    canonical: 'https://www.majhboisar.in/billing-software',
  },
  openGraph: {
    title: 'Free Billing Software for Boisar Businesses | Majh Boisar',
    description:
      'Generate instant PDF invoices, track pending payments (Udhaar), and send bills on WhatsApp — 100% free for Boisar businesses.',
    url: 'https://www.majhboisar.in/billing-software',
    siteName: 'Majh Boisar',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: '/imagess/MajhBoisar%20Local%20Directory%20Banner.webp',
        width: 1200,
        height: 630,
        alt: 'Free Billing Software in Boisar - Majh Boisar',
      },
    ],
  },
};

const softwareJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'MajhBoisar Free Billing Software',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web, Android',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'INR',
  },
  areaServed: 'Boisar, Tarapur MIDC, Palghar, Maharashtra',
  description:
    'Free online billing & invoice software for local shops, service providers, and businesses in Boisar.',
};

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is MajhBoisar Billing Software free for Boisar businesses?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, every business listed on MajhBoisar gets free access to create GST or non-GST bills, download A4 PDF invoices, and share bills on WhatsApp.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can I send bills directly to customers on WhatsApp?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, after saving a bill you can click Send WhatsApp to share the itemized bill and total directly with your customer, or save the A4 PDF invoice.',
      },
    },
    {
      '@type': 'Question',
      name: 'Does it track pending payments (Udhaar) and daily sales?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes, the Billing dashboard tracks total bills, today’s billing, total sales, and pending (Udhaar) amounts with one-click Paid/Pending updates.',
      },
    },
  ],
};

export default function BillingSoftwarePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Royal Blue Hero */}
      <section className="relative overflow-hidden bg-[#1546d6] text-white py-10 sm:py-16 px-4">
        <div className="pointer-events-none select-none absolute inset-0 overflow-hidden">
          <div className="absolute -bottom-24 -left-16 w-[130%] h-52 rounded-[100%] bg-[#2f63eb]/85" />
          <div className="absolute -bottom-32 -right-12 w-[110%] h-48 rounded-[100%] bg-[#4778f5]/60" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-4">
          <span className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 text-white text-xs font-black px-3 py-1 rounded-full">
            <Receipt className="w-3.5 h-3.5" />
            <span>Made for Boisar &amp; Palghar Businesses</span>
          </span>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
            Free Billing Software for Shops &amp; Businesses in Boisar
          </h1>

          <p className="text-sm sm:text-base text-blue-100 max-w-2xl mx-auto font-medium">
            Create professional GST &amp; Retail bills in 10 seconds, print A4 Portrait PDF invoices,
            track Udhaar, and send bills directly to your customer&apos;s WhatsApp.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/dashboard/billing"
              className="w-full sm:w-auto bg-white text-[#1546d6] hover:bg-blue-50 font-black text-sm px-6 py-3.5 rounded-xl shadow-lg inline-flex items-center justify-center gap-2 transition-all"
            >
              <span>Open Billing Software</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/dashboard?register=true"
              className="w-full sm:w-auto bg-white/15 hover:bg-white/25 border border-white/30 text-white font-black text-sm px-6 py-3.5 rounded-xl inline-flex items-center justify-center gap-2 transition-all"
            >
              <span>List Your Shop Free</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section className="max-w-5xl mx-auto px-4 py-10 sm:py-12 space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: <Printer className="w-5 h-5 text-[#1546d6]" />,
              title: 'A4 Portrait PDF Bills',
              desc: 'Clean boxed invoice PDF with your verified shop name, address, phone & optional GSTIN.',
            },
            {
              icon: <MessageSquare className="w-5 h-5 text-emerald-600" />,
              title: '1-Click WhatsApp Share',
              desc: 'Send itemized bills directly to customer WhatsApp numbers without saving contacts.',
            },
            {
              icon: <Clock className="w-5 h-5 text-amber-600" />,
              title: 'Udhaar & Sales History',
              desc: 'Track Today’s Billing, Total Sales, and Pending payments with instant Paid toggle.',
            },
            {
              icon: <ShieldCheck className="w-5 h-5 text-teal-600" />,
              title: 'Verified Shop Identity',
              desc: 'Auto-fills your registered MajhBoisar business profile so every bill is authentic.',
            },
          ].map((f, i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-2">
              <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                {f.icon}
              </div>
              <h2 className="text-sm font-black text-slate-900">{f.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* Who Can Use It */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-black text-slate-900">
            Best Free Billing App for Every Local Business in Boisar &amp; Tarapur MIDC
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 text-xs font-bold text-slate-700">
            {[
              'Kirana & Grocery Stores',
              'Salons & Beauty Parlours',
              'Hardware & Electrical Shops',
              'Clinics & Medical Stores',
              'AC & Home Repair Services',
              'Garments & Footwear Shops',
              'Restaurants & Cafes',
              'MIDC Industrial Suppliers',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-xl">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* FAQs */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-black text-slate-900">Frequently Asked Questions</h2>
          <div className="space-y-3 text-xs">
            <div>
              <h3 className="font-black text-slate-900">Is MajhBoisar Billing Software really free?</h3>
              <p className="text-slate-600 mt-0.5">
                Yes, any business registered on MajhBoisar can create bills, save PDFs, and share invoices on WhatsApp at zero monthly cost.
              </p>
            </div>
            <div>
              <h3 className="font-black text-slate-900">Can I add GST to my bills?</h3>
              <p className="text-slate-600 mt-0.5">
                Yes, you can choose 0%, 5%, 12%, or 18% GST and optionally enter your GSTIN number.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
