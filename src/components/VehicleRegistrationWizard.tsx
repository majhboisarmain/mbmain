'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Car,
  Check,
  CheckCircle,
  Clock,
  IndianRupee,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

export type VehicleCategoryType =
  | 'Car & Cab'
  | 'Auto Rickshaw'
  | 'Bike Rental'
  | 'Bus & Traveler'
  | 'Tempo & Shifting'
  | 'Commercial';

export interface VehicleWizardFormValues {
  name: string;
  category: VehicleCategoryType;
  vehicleModel: string;
  capacity: string;
  ratePerKm: string;
  location: string;
  phone: string;
  timing: string;
  image: string;
}

interface VehicleHint {
  modelPlaceholder: string;
  ratePlaceholder: string;
}

interface VehicleRegistrationWizardProps {
  presetHints: Record<string, VehicleHint>;
  registeredPhone?: string;
  isSubmitting: boolean;
  successMessage: string;
  onCancel: () => void;
  onSubmit: (values: VehicleWizardFormValues) => Promise<void>;
}

const VEHICLE_CATEGORY_OPTIONS: { value: VehicleCategoryType; label: string }[] = [
  { value: 'Car & Cab', label: '🚗 Car & Cab' },
  { value: 'Auto Rickshaw', label: '🛺 Auto Rickshaw' },
  { value: 'Bike Rental', label: '🏍️ Bike Rental' },
  { value: 'Bus & Traveler', label: '🚌 Bus & Traveler' },
  { value: 'Tempo & Shifting', label: '🚚 Tempo & Shifting' },
  { value: 'Commercial', label: '🚜 Commercial' },
];

const QUICK_STANDS = [
  'Boisar West & Station',
  'Tarapur MIDC',
  'Ostwal Empire',
  'Boisar East',
  'Navapur Road',
];

const QUICK_CAPACITIES = [
  '4+1 Passengers',
  '6+1 Passengers',
  '3 Passengers',
  '750 kg / 1 Ton',
  '17 Seater',
];

const QUICK_RATES = [
  '₹12/km',
  'Starting ₹499',
  'Call for Quote',
  '₹500/Day',
];

const QUICK_TIMINGS = [
  '24x7 Available on Call',
  'Daily 6 AM - 11 PM',
  'Morning & Evening',
];

/**
 * Full-page 2-step travels & vehicle registration wizard (zero pre-typed values).
 */
export default function VehicleRegistrationWizard({
  presetHints,
  registeredPhone = '',
  isSubmitting,
  successMessage,
  onCancel,
  onSubmit,
}: VehicleRegistrationWizardProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [errorMessage, setErrorMessage] = useState('');

  // All inputs start completely empty — zero pre-typed text
  const [category, setCategory] = useState<VehicleCategoryType | ''>('');
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [capacity, setCapacity] = useState('');
  const [ratePerKm, setRatePerKm] = useState('');
  const [timing, setTiming] = useState('');
  const [image, setImage] = useState('');

  const activeHint = (category && presetHints[category]) || {
    modelPlaceholder: 'e.g. Swift Dzire, Ertiga, Tata Ace, Auto Rickshaw',
    ratePlaceholder: 'e.g. ₹12/km or Starting ₹499',
  };

  const stepMeta = [
    {
      number: 1,
      title: 'Vehicle type, name & contact',
      subtitle: 'Category, driver/agency name, stand & mobile',
      icon: Car,
    },
    {
      number: 2,
      title: 'Vehicle specs, photo & publish',
      subtitle: 'Model, capacity, fare, timing & photo',
      icon: Clock,
    },
  ];

  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (step / 2) * circumference;

  const cleanRegisteredDigits = registeredPhone.replace(/\D/g, '').slice(-10);

  const handleNext = () => {
    setErrorMessage('');
    if (!category) {
      setErrorMessage('Please select your vehicle category.');
      return;
    }
    if (!name.trim()) {
      setErrorMessage('Please enter driver or travel agency name.');
      return;
    }
    if (!location.trim()) {
      setErrorMessage('Please enter your stand or Boisar location.');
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
    if (!category || !name.trim() || !location.trim() || cleanDigits.length !== 10) {
      setErrorMessage('Please complete Step 1 details.');
      setStep(1);
      return;
    }
    if (!vehicleModel.trim()) {
      setErrorMessage('Please enter vehicle model name.');
      return;
    }
    if (!capacity.trim()) {
      setErrorMessage('Please enter passenger or load capacity.');
      return;
    }
    if (!ratePerKm.trim()) {
      setErrorMessage('Please enter your rate or fare.');
      return;
    }
    if (!timing.trim()) {
      setErrorMessage('Please enter your availability or operating timing.');
      return;
    }

    await onSubmit({
      name: name.trim(),
      category,
      vehicleModel: vehicleModel.trim(),
      capacity: capacity.trim(),
      ratePerKm: ratePerKm.trim(),
      location: location.trim(),
      phone: cleanDigits,
      timing: timing.trim(),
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
          <h2 className="text-xl font-black text-slate-900">Vehicle Submitted!</h2>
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

        {/* Desktop 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 xl:gap-9 items-start text-left">

          {/* Left Sidebar Stepper */}
          <div className="hidden lg:block lg:col-span-4 xl:col-span-4 sticky top-20 space-y-4">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Travels</span>
            </button>

            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-5">
                List your vehicle / driver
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
                <p className="font-black">Zero Booking Commission</p>
                <p className="text-emerald-800 leading-relaxed">
                  Boisar passengers call or WhatsApp you directly for rides, shifting, or rentals.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: 2-Page Form */}
          <div className="lg:col-span-8 xl:col-span-8 space-y-6">

            <div className="hidden lg:flex items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl xl:text-3xl font-black text-slate-900 tracking-tight capitalize">
                  {stepMeta[step - 1].title}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  {step === 1
                    ? 'Select vehicle category and enter driver/agency name, stand, and mobile number.'
                    : 'Enter vehicle model, capacity, fare, timing, and upload vehicle photo.'}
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
            {/* PAGE 1 (STEP 1 OF 2): CATEGORY, NAME, STAND & PHONE      */}
            {/* ======================================================== */}
            {step === 1 && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      Vehicle category*
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Choose the type of vehicle you provide in Boisar
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {VEHICLE_CATEGORY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setCategory(opt.value)}
                        className={`px-3 py-3 rounded-2xl text-xs sm:text-sm font-bold border-2 transition-all cursor-pointer text-left ${
                          category === opt.value
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      Driver / agency &amp; contact number*
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Customers will see your name, stand location, and direct phone
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Driver or Travel Agency Name*
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Sai Krupa Travels or Ramesh Patil"
                      className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 bg-white outline-none"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Stand / Boisar Location*
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Boisar West & Station, Tarapur MIDC"
                      className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 bg-white outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {QUICK_STANDS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setLocation(chip)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            location === chip
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          {chip}
                        </button>
                      ))}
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
                </div>
              </div>
            )}

            {/* ======================================================== */}
            {/* PAGE 2 (STEP 2 OF 2): VEHICLE DETAILS, PHOTO & PUBLISH   */}
            {/* ======================================================== */}
            {step === 2 && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-5">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      Vehicle specs, fare &amp; timings
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Type your own vehicle details or tap any quick suggestion
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Vehicle Model Name*
                      </label>
                      <input
                        type="text"
                        autoComplete="off"
                        value={vehicleModel}
                        onChange={(e) => setVehicleModel(e.target.value)}
                        placeholder={activeHint.modelPlaceholder}
                        className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 bg-white outline-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-700">
                        Seating / Load Capacity*
                      </label>
                      <input
                        type="text"
                        autoComplete="off"
                        value={capacity}
                        onChange={(e) => setCapacity(e.target.value)}
                        placeholder="e.g. 4+1 Passengers or 750 kg"
                        className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 bg-white outline-none"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_CAPACITIES.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setCapacity(chip)}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              capacity === chip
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

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Rate / Fare Details*
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={ratePerKm}
                      onChange={(e) => setRatePerKm(e.target.value)}
                      placeholder={activeHint.ratePlaceholder}
                      className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 bg-white outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {QUICK_RATES.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setRatePerKm(chip)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            ratePerKm === chip
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Availability / Operating Timing*
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={timing}
                      onChange={(e) => setTiming(e.target.value)}
                      placeholder="e.g. Daily 6 AM - 11 PM or 24x7 Available"
                      className="w-full h-13 sm:h-14 px-4 rounded-2xl border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 bg-white outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {QUICK_TIMINGS.map((chip) => (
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
                </div>

                {/* Card 2: Photo + Summary */}
                <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-7 shadow-sm space-y-5">
                  <div className="border-b border-slate-100 pb-3 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg sm:text-xl font-black text-slate-900">
                        Vehicle photo &amp; quick review
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Upload a real vehicle photo (optional) and confirm details
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full shrink-0">
                      <Car className="w-3 h-3" />
                      {category}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-4 sm:p-5">
                    {image ? (
                      <div className="relative w-28 h-20 rounded-2xl overflow-hidden border-2 border-blue-500 shrink-0 shadow-xs bg-slate-900">
                        <img src={image} alt="Vehicle Preview" className="w-full h-full object-contain" />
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
                      <div className="w-28 h-20 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
                        <Camera className="w-8 h-8" />
                      </div>
                    )}

                    <div className="flex-1 text-center sm:text-left space-y-1.5">
                      <label className="inline-flex items-center gap-2 bg-white hover:bg-blue-50 text-blue-700 font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl border border-blue-200 shadow-2xs cursor-pointer transition-colors">
                        <Camera className="w-4 h-4" />
                        <span>{image ? 'Change Photo' : 'Upload Vehicle Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                      <p className="text-xs text-slate-500">
                        Optional: Real photos get 3x more booking calls.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/70">
                      <span className="text-[10px] font-black uppercase text-slate-400 block">Driver / Agency</span>
                      <span className="font-black text-slate-900">{name}</span>
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/70">
                      <span className="text-[10px] font-black uppercase text-slate-400 block">Stand &amp; Contact</span>
                      <span className="font-bold text-slate-800 inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-rose-500" /> {location} • +91 {phone}
                      </span>
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/70">
                      <span className="text-[10px] font-black uppercase text-slate-400 block">Fare</span>
                      <span className="font-bold text-emerald-700 inline-flex items-center gap-1">
                        <IndianRupee className="w-3 h-3" /> {ratePerKm || 'Not entered yet'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Navigation Bar */}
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
                      <span>Listing Vehicle...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>Submit &amp; List Vehicle</span>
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
