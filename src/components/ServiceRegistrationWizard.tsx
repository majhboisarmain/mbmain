'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle,
  Clock,
  IndianRupee,
  MapPin,
  MessageSquare,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  Wrench,
  X,
} from 'lucide-react';

export interface ServiceWizardFormValues {
  name: string;
  phone: string;
  role: string;
  location: string;
  timing: string;
  salary: string;
  experience: string;
  allowCalls: boolean;
  image: string;
}

interface RoleHint {
  timingLabel: string;
  timingPlaceholder: string;
  rateLabel: string;
  ratePlaceholder: string;
  expPlaceholder: string;
}

interface ServiceRegistrationWizardProps {
  regions: string[];
  roleHints: Record<string, RoleHint>;
  registeredPhone?: string;
  isSubmitting: boolean;
  successMessage: string;
  onCancel: () => void;
  onSubmit: (values: ServiceWizardFormValues) => Promise<void>;
}

const SERVICE_ROLES = [
  { value: 'House Maid', label: '🧹 House Maid (कामवाली बाई)', group: 'Home Helpers' },
  { value: 'Cook / Chef', label: '👨‍🍳 Cook / Chef (कुक)', group: 'Home Helpers' },
  { value: 'Car Driver', label: '🚗 Car Driver (ड्राइवर)', group: 'Home Helpers' },
  { value: 'Babysitter', label: '👶 Babysitter (बेबीसिटर)', group: 'Home Helpers' },
  { value: 'Elderly Care', label: '👵 Elderly Care', group: 'Home Helpers' },
  { value: 'Electricians', label: '⚡ Electricians (इलेक्ट्रीशियन)', group: 'Technicians' },
  { value: 'Plumbers', label: '🚰 Plumbers (प्लंबर)', group: 'Technicians' },
  { value: 'AC Service', label: '❄️ AC Service & Repair (एसी)', group: 'Technicians' },
  { value: 'RO Purifier', label: '💧 RO Water Filter', group: 'Technicians' },
  { value: 'Washing Machine & Fridge', label: '🧊 Appliance Repair', group: 'Technicians' },
  { value: 'Carpenters', label: '🪚 Carpenters (कारपेंटर)', group: 'Technicians' },
  { value: 'Painters', label: '🎨 Painters (पेंटर)', group: 'Technicians' },
  { value: 'Deep Clean', label: '✨ Deep Clean (सफाई)', group: 'Technicians' },
  { value: 'Pest Control', label: '🦟 Pest Control', group: 'Technicians' },
  { value: 'Packers & Movers', label: '📦 Packers & Movers', group: 'Technicians' },
  { value: 'CCTV & Security', label: '📹 CCTV & Security', group: 'Technicians' },
  { value: 'Solar Panels', label: '☀️ Solar & Inverter', group: 'Technicians' },
  { value: 'Tile & Masonry', label: '🧱 Masonry Work', group: 'Technicians' },
  { value: 'Auto Mechanic', label: '🔧 Auto Mechanic', group: 'Technicians' },
];

const QUICK_TIMING_CHIPS = [
  'Daily 9 AM - 8 PM',
  'Morning & Evening',
  'Full Day (8 AM - 6 PM)',
  '24x7 Emergency',
];

const QUICK_RATE_CHIPS = [
  '₹199 Visit Fee',
  'Starting ₹299',
  'Call for Quote',
  '₹2,500/mo',
];

const QUICK_EXP_CHIPS = ['Fresher', '1-2 Yrs', '3-5 Yrs', '5+ Yrs', '10+ Yrs'];

/**
 * Full-page 2-step service & domestic helper registration wizard.
 */
export default function ServiceRegistrationWizard({
  regions,
  roleHints,
  registeredPhone = '',
  isSubmitting,
  successMessage,
  onCancel,
  onSubmit,
}: ServiceRegistrationWizardProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [errorMessage, setErrorMessage] = useState('');

  // All inputs start completely empty — zero pre-typed values
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [allowCalls, setAllowCalls] = useState(true);
  const [timing, setTiming] = useState('');
  const [salary, setSalary] = useState('');
  const [experience, setExperience] = useState('');
  const [image, setImage] = useState('');

  const activeHint = roleHints[role] || {
    timingLabel: 'Work Timings / Availability*',
    timingPlaceholder: 'e.g. Daily 9 AM - 8 PM or Morning & Evening',
    rateLabel: 'Expected Charge / Salary / Visit Fee*',
    ratePlaceholder: 'e.g. ₹199 Inspection Fee or Monthly Rate',
    expPlaceholder: 'e.g. 3+ Yrs Experience',
  };

  const stepMeta = [
    {
      number: 1,
      title: 'Role, basic details & contact',
      subtitle: 'Work category, name, Boisar area & mobile',
      icon: User,
    },
    {
      number: 2,
      title: 'Timings, rates, photo & publish',
      subtitle: 'Working hours, charges, photo & go live',
      icon: Clock,
    },
  ];

  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (step / 2) * circumference;

  const cleanRegisteredDigits = registeredPhone.replace(/\D/g, '').slice(-10);

  const handleNext = () => {
    setErrorMessage('');

    if (!role.trim()) {
      setErrorMessage('Please select your job role or service category.');
      return;
    }
    if (!name.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!location.trim()) {
      setErrorMessage('Please select your Boisar area.');
      return;
    }
    const cleanDigits = phone.replace(/\D/g, '').slice(-10);
    if (cleanDigits.length !== 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      return;
    }

    setStep(2);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setErrorMessage('');
    if (step === 2) {
      setStep(1);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onCancel();
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { compressImage } = await import('@/lib/imageCompressor');
      const compressed = await compressImage(file, 800, 800, 0.85);
      setImage(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = (ev) => setImage((ev.target?.result as string) || '');
      reader.readAsDataURL(file);
    }
  };

  const handleFinalSubmit = async () => {
    setErrorMessage('');
    const cleanDigits = phone.replace(/\D/g, '').slice(-10);
    if (!role.trim() || !name.trim() || !location.trim() || cleanDigits.length !== 10) {
      setErrorMessage('Please complete Step 1 details.');
      setStep(1);
      return;
    }
    if (!timing.trim()) {
      setErrorMessage('Please enter your availability or working timings.');
      return;
    }
    if (!salary.trim()) {
      setErrorMessage('Please enter your visiting fee or expected charge.');
      return;
    }

    await onSubmit({
      name: name.trim(),
      phone: cleanDigits,
      role: role.trim(),
      location: location.trim(),
      timing: timing.trim(),
      salary: salary.trim(),
      experience: experience.trim(),
      allowCalls,
      image: image.trim(),
    });
  };

  if (successMessage) {
    return (
      <div className="min-h-screen bg-slate-50/70 py-10 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-3xl border border-emerald-200 p-6 sm:p-8 shadow-sm text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-slate-900">Profile Submitted!</h2>
          <p className="text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
            {successMessage}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      <div className="w-full max-w-6xl xl:max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-8">

        {/* Mobile Top Bar */}
        <div className="flex lg:hidden items-center justify-between pb-3 sm:pb-4 border-b border-slate-200/80 mb-5 sm:mb-6">
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-2 text-slate-800 hover:text-blue-700 transition-colors font-bold text-sm sm:text-base cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-full bg-slate-100 group-hover:bg-blue-50 flex items-center justify-center transition-colors">
              <ArrowLeft className="w-4 h-4 text-slate-700 group-hover:text-blue-600" />
            </div>
            <span className="capitalize">{stepMeta[step - 1].title}</span>
          </button>

          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-full px-3 py-1 shadow-2xs">
            <div className="relative w-5 h-5 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="10"
                  cy="10"
                  r={radius}
                  className="stroke-slate-200"
                  strokeWidth="2.5"
                  fill="transparent"
                />
                <circle
                  cx="10"
                  cy="10"
                  r={radius}
                  className="stroke-emerald-500 transition-all duration-300"
                  strokeWidth="2.5"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span className="text-xs font-black text-slate-800 tracking-wide">
              {step} of 2
            </span>
          </div>
        </div>

        {/* Desktop 2-Column Layout matching BusinessRegistrationWizard */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 xl:gap-9 items-start text-left">

          {/* Left Sidebar Stepper (Desktop) */}
          <div className="hidden lg:block lg:col-span-4 xl:col-span-4 sticky top-20 space-y-4">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Services</span>
            </button>

            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-5">
                Register your service profile
              </h3>

              <div className="relative space-y-7">
                <div className="absolute left-[19px] top-4 bottom-4 w-[2px] bg-slate-200 -z-0" />

                {stepMeta.map((s) => {
                  const isCurrent = step === s.number;
                  const isPast = step > s.number;
                  const IconComp = s.icon;

                  return (
                    <div
                      key={s.number}
                      onClick={() => {
                        if (isPast) setStep(1);
                      }}
                      className={`relative z-10 flex items-start gap-3.5 ${isPast ? 'cursor-pointer' : ''}`}
                    >
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 ${
                          isCurrent
                            ? 'border-2 border-blue-500 bg-blue-50 text-blue-600 shadow-sm ring-4 ring-blue-50'
                            : isPast
                              ? 'bg-emerald-500 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-400 border border-slate-200'
                        }`}
                      >
                        {isPast ? <Check className="w-5 h-5 stroke-[2.5]" /> : <IconComp className="w-5 h-5" />}
                      </div>

                      <div className="min-w-0 flex-1 pt-0.5">
                        <h4
                          className={`text-sm font-extrabold leading-snug ${
                            isCurrent ? 'text-slate-900 font-black' : isPast ? 'text-slate-800' : 'text-slate-400'
                          }`}
                        >
                          {s.title}
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5 leading-tight line-clamp-1">
                          {s.subtitle}
                        </p>

                        {isCurrent && (
                          <div className="mt-2.5">
                            <span className="inline-flex items-center gap-1 bg-blue-600 text-white text-[11px] font-black px-3 py-1 rounded-lg shadow-2xs">
                              <span>{s.number === 2 ? 'Ready to Launch' : 'Continue'}</span>
                              <ArrowRight className="w-3 h-3" />
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-950 space-y-1">
                <p className="font-black">100% Free &amp; Zero Commission</p>
                <p className="text-emerald-800 leading-relaxed">
                  Boisar customers call or WhatsApp you directly. No middleman fees.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: 2-Page Full Forms */}
          <div className="lg:col-span-8 xl:col-span-8 space-y-6">

            <div className="hidden lg:flex items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl xl:text-3xl font-black text-slate-900 tracking-tight capitalize">
                  {stepMeta[step - 1].title}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  {step === 1
                    ? 'Select your service category, enter your name, area, and mobile number.'
                    : 'Set your timings, rates, optional photo, and publish your profile.'}
                </p>
              </div>
              <span className="text-xs font-black text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-full shrink-0">
                Step {step} of 2
              </span>
            </div>

            {errorMessage && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs sm:text-sm text-rose-700 font-bold flex items-center gap-3 shadow-xs">
                <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0" />
                <span className="flex-1">{errorMessage}</span>
              </div>
            )}

            {/* ======================================================== */}
            {/* PAGE 1 (STEP 1 OF 2): ROLE, NAME, AREA & CONTACT         */}
            {/* ======================================================== */}
            {step === 1 && (
              <div className="space-y-6 animate-in fade-in duration-200">
                {/* Card 1: Role / Category */}
                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      Job role / service category*
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Tap a quick role or select from the full list
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {['House Maid', 'Electricians', 'Plumbers', 'AC Service', 'Cook / Chef', 'Car Driver', 'Painters', 'Carpenters'].map((quickRole) => (
                      <button
                        key={quickRole}
                        type="button"
                        onClick={() => setRole(quickRole)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          role === quickRole
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {quickRole}
                      </button>
                    ))}
                  </div>

                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 bg-white outline-none cursor-pointer"
                  >
                    <option value="">Select Job Role / Service Category*</option>
                    <optgroup label="Home Helpers & Domestic">
                      {SERVICE_ROLES.filter((r) => r.group === 'Home Helpers').map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Technicians & Repair">
                      {SERVICE_ROLES.filter((r) => r.group === 'Technicians').map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {/* Card 2: Name, Area & Mobile */}
                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      Basic details &amp; contact number*
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Customers will contact you directly on this number
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Full Name / Service Name*
                      </label>
                      <input
                        type="text"
                        autoComplete="off"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Sunita Kamble or Ramesh Sharma"
                        className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 bg-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Boisar Region / Locality*
                      </label>
                      <select
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 bg-white outline-none cursor-pointer"
                      >
                        <option value="">Select area in Boisar*</option>
                        {regions.map((region) => (
                          <option key={region} value={region}>
                            {region}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700">
                        Mobile / WhatsApp number*
                      </label>
                      {cleanRegisteredDigits.length === 10 && phone !== cleanRegisteredDigits && (
                        <button
                          type="button"
                          onClick={() => setPhone(cleanRegisteredDigits)}
                          className="text-xs font-extrabold text-blue-600 hover:text-blue-700 cursor-pointer"
                        >
                          ⚡ Use +91 {cleanRegisteredDigits}
                        </button>
                      )}
                    </div>

                    <div className="relative flex items-center">
                      <div className="absolute left-4 flex items-center gap-1.5 pr-2.5 border-r border-slate-200">
                        <span className="text-base">🇮🇳</span>
                        <span className="text-sm font-bold text-slate-700">+91</span>
                      </div>
                      <input
                        type="tel"
                        maxLength={10}
                        inputMode="numeric"
                        autoComplete="off"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                        placeholder="10-digit mobile number*"
                        className="w-full h-13 sm:h-14 pl-22 pr-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-bold font-mono text-slate-900 placeholder-slate-400 bg-white outline-none tracking-wider"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setAllowCalls(true)}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                        allowCalls
                          ? 'border-blue-600 bg-blue-50/60 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${allowCalls ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900">Call &amp; WhatsApp</p>
                        <p className="text-[11px] text-slate-500">Show direct Call + WhatsApp</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAllowCalls(false)}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                        !allowCalls
                          ? 'border-emerald-600 bg-emerald-50/60 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${!allowCalls ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900">WhatsApp Only</p>
                        <p className="text-[11px] text-slate-500">Hide direct Call button for privacy</p>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* PAGE 2 (STEP 2 OF 2): TIMINGS, RATES, PHOTO & PUBLISH    */}
            {/* ======================================================== */}
            {step === 2 && (
              <div className="space-y-6 animate-in fade-in duration-200">
                {/* Card 1: Timings, Rates & Experience */}
                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-5">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      Timings, charges &amp; experience
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Type your own details or tap any quick suggestion below
                    </p>
                  </div>

                  {/* Timings */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      {activeHint.timingLabel}
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={timing}
                      onChange={(e) => setTiming(e.target.value)}
                      placeholder={activeHint.timingPlaceholder}
                      className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 bg-white outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {QUICK_TIMING_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setTiming(chip)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            timing === chip
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rate / Fee */}
                  <div className="space-y-2 pt-1">
                    <label className="block text-xs font-bold text-slate-700">
                      {activeHint.rateLabel}
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={salary}
                      onChange={(e) => setSalary(e.target.value)}
                      placeholder={activeHint.ratePlaceholder}
                      className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 bg-white outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {QUICK_RATE_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setSalary(chip)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            salary === chip
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Experience */}
                  <div className="space-y-2 pt-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Work Experience (Optional)
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      placeholder={activeHint.expPlaceholder}
                      className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 bg-white outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {QUICK_EXP_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setExperience(chip === 'Fresher' ? 'Fresher' : `${chip} Experience`)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            experience === (chip === 'Fresher' ? 'Fresher' : `${chip} Experience`)
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card 2: Profile Photo (Optional) + Summary */}
                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-5">
                  <div className="border-b border-slate-100 pb-3 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg sm:text-xl font-black text-slate-900">
                        Profile photo &amp; quick review
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Add an optional photo and verify your summary before publishing
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0">
                      <Wrench className="w-3 h-3" />
                      {role}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-4 sm:p-5">
                    {image ? (
                      <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-blue-500 shrink-0 shadow-xs">
                        <img src={image} alt="Profile Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setImage('')}
                          className="absolute top-1 right-1 bg-black/75 hover:bg-black text-white rounded-full p-1 cursor-pointer"
                          title="Remove photo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
                        <Camera className="w-8 h-8" />
                      </div>
                    )}

                    <div className="flex-1 text-center sm:text-left space-y-1.5">
                      <label className="inline-flex items-center gap-2 bg-white hover:bg-blue-50 text-blue-700 font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl border border-blue-200 shadow-2xs cursor-pointer transition-colors">
                        <Camera className="w-4 h-4" />
                        <span>{image ? 'Change Photo' : 'Upload Photo from Gallery'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      <p className="text-xs text-slate-500">
                        Optional: Clear photo helps customers recognize you easily.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/70">
                      <span className="text-[10px] font-black uppercase text-slate-400 block">Name</span>
                      <span className="font-black text-slate-900">{name}</span>
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/70">
                      <span className="text-[10px] font-black uppercase text-slate-400 block">Area &amp; Contact</span>
                      <span className="font-bold text-slate-800 inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-rose-500" /> {location} • +91 {phone}
                      </span>
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/70">
                      <span className="text-[10px] font-black uppercase text-slate-400 block">Rates</span>
                      <span className="font-bold text-emerald-700 inline-flex items-center gap-1">
                        <IndianRupee className="w-3 h-3" /> {salary || 'Not entered yet'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Footer Bar matching BusinessRegistrationWizard */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleBack}
                className="h-13 sm:h-14 px-5 sm:px-6 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{step === 1 ? 'Cancel' : 'Back'}</span>
              </button>

              {step === 1 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 h-13 sm:h-14 px-5 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-black text-sm sm:text-base shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={isSubmitting}
                  className="flex-1 h-13 sm:h-14 px-5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 active:scale-[0.99] text-white font-black text-sm sm:text-base shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>Submit &amp; Register Profile</span>
                    </>
                  )}
                </button>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
