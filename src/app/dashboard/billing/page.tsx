'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Phone, ShieldCheck, Building } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import BillingPanel from '@/components/BillingPanel';

interface SimpleBusiness {
  id: number;
  name: string;
  address?: string;
  phone?: string;
  whatsapp?: string;
  createdBy?: string | null;
  products?: { id: number; name: string; price: number }[];
  services?: { id: number; name: string; price: number | null }[];
}

export default function DedicatedBillingPage() {
  const { isLoggedIn, loggedInUser, setLoginModalOpen, showToast, isPlatformAdminPhone } = useApp();
  const [businesses, setBusinesses] = useState<SimpleBusiness[]>([]);
  const [selectedId, setSelectedId] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const userPhone = (loggedInUser?.phone || '').replace(/\D/g, '').slice(-10);
  const isAdminPhone = Boolean(isLoggedIn && isPlatformAdminPhone(loggedInUser?.phone));

  useEffect(() => {
    let active = true;
    async function loadOwnerBusinesses() {
      if (!isLoggedIn || !userPhone) {
        if (active) setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch('/api/businesses?manage=true', { cache: 'no-store' });
        if (res.ok) {
          const all = await res.json();
          if (Array.isArray(all)) {
            const owned = isAdminPhone
              ? all
              : all.filter((b: any) => {
                  const p1 = (b.createdBy || '').replace(/\D/g, '').slice(-10);
                  const p2 = (b.phone || '').replace(/\D/g, '').slice(-10);
                  const p3 = (b.whatsapp || '').replace(/\D/g, '').slice(-10);
                  return p1 === userPhone || p2 === userPhone || p3 === userPhone;
                });
            if (active) {
              setBusinesses(owned);
              if (owned.length > 0) setSelectedId(owned[0].id);
            }
          }
        }
      } catch (e) {
        console.error('Failed to load businesses for billing:', e);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOwnerBusinesses();
    return () => {
      active = false;
    };
  }, [isLoggedIn, userPhone, isAdminPhone]);

  const activeBiz = businesses.find((b) => b.id === selectedId) || businesses[0] || null;

  if (!isLoggedIn) {
    return (
      <div className="min-h-[75vh] bg-slate-50 py-10 px-4 flex items-center justify-center">
        <div className="max-w-sm w-full bg-white border border-slate-200 rounded-3xl shadow-xl p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#1546d6]/10 text-[#1546d6] flex items-center justify-center mx-auto">
            <Building className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900">MajhBoisar Billing Software</h1>
            <p className="text-xs text-slate-500 font-medium mt-1">
              Apni shop ka bill banane ke liye mobile number se login karein.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLoginModalOpen(true)}
            className="w-full bg-[#1546d6] hover:bg-[#1038b0] text-white font-black text-xs py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <Phone className="w-4 h-4" />
            <span>Continue with Mobile OTP</span>
          </button>
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Verified Shop Owners Only</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-4 sm:py-6 px-3 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-3">
        {/* Compact Navigation & Shop Selector */}
        <div className="bg-white border border-slate-200 rounded-2xl p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-black text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>

          {businesses.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400">Shop:</span>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(Number(e.target.value))}
                className="bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold px-2.5 py-1.5 rounded-xl outline-none focus:border-[#1546d6] max-w-[180px] truncate"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs font-bold text-slate-400">
            Loading billing workspace...
          </div>
        ) : !activeBiz ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm font-black text-slate-900">No Registered Business Found</p>
            <p className="text-xs text-slate-500">
              Billing use karne ke liye pehle apni shop MajhBoisar par register karein.
            </p>
            <Link
              href="/dashboard?register=true"
              className="inline-flex items-center gap-1.5 bg-[#1546d6] text-white font-black text-xs px-4 py-2.5 rounded-xl"
            >
              List Your Business Free
            </Link>
          </div>
        ) : (
          <BillingPanel
            business={activeBiz}
            ownerPhone={loggedInUser?.phone || ''}
            showToast={showToast}
          />
        )}
      </div>
    </div>
  );
}
