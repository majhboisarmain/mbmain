'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, MapPin, Search, Settings2, Check, X } from 'lucide-react';

interface TopBusinessItem {
  id: number;
  slug?: string | null;
  name: string;
  category: string;
  subcategory?: string | null;
  rating: number;
  image: string;
  location: string;
  locality?: string | null;
  verified?: boolean;
  premium?: boolean;
}

interface TopBusinessesSectionProps {
  businesses: TopBusinessItem[];
  isAdmin?: boolean;
}

function getShortArea(location?: string | null, locality?: string | null): string {
  const raw = (locality || location || 'Boisar').trim();
  const first = raw.split(',')[0].trim();
  return first || 'Boisar';
}

function getShortCategory(category?: string | null): string {
  if (!category) return 'Business';
  const clean = category.trim();
  const lower = clean.toLowerCase();
  if (lower.includes('hotel') || lower.includes('residency') || lower.includes('lodge')) return 'Hotels';
  if (lower.includes('hospital') || lower.includes('clinic')) return 'Hospitals';
  if (lower.includes('restaurant') || lower.includes('cafe') || lower.includes('bakery') || lower.includes('food')) return 'Food';
  if (lower.includes('gym') || lower.includes('fitness')) return 'Gyms';
  if (lower.includes('salon') || lower.includes('beauty') || lower.includes('spa')) return 'Salons';
  if (lower.includes('jewel')) return 'Jewellery';
  if (lower.includes('school') || lower.includes('college') || lower.includes('coaching')) return 'Education';
  if (lower.includes('doctor') || lower.includes('dentist')) return 'Doctors';
  if (lower.includes('mobile') || lower.includes('electronic')) return 'Electronics';
  if (lower.includes('cloth') || lower.includes('fashion')) return 'Fashion';
  return clean.split('&')[0].trim().split(' ')[0] || clean;
}

function getPrimaryImage(image?: string | null): string {
  if (!image) return '/imagess/MajhBoisar%20Local%20Directory%20Banner.webp';
  return image.split('||gallery_sep||')[0].trim() || '/imagess/MajhBoisar%20Local%20Directory%20Banner.webp';
}

export default function TopBusinessesSection({ businesses, isAdmin = false }: TopBusinessesSectionProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [activeTab, setActiveTab] = useState<string>('All');
  const [loaded, setLoaded] = useState(false);

  // Admin modal state
  const [manageOpen, setManageOpen] = useState(false);
  const [draftIds, setDraftIds] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/top-businesses', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { ids: [] }))
      .then((data) => {
        if (active && Array.isArray(data?.ids)) {
          setSelectedIds(data.ids);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Curated list: admin-selected businesses if set, otherwise fallback to top 8 verified businesses
  const featuredBusinesses = useMemo(() => {
    if (!businesses || businesses.length === 0) return [];
    if (selectedIds.length > 0) {
      const byId = new Map<number, TopBusinessItem>();
      businesses.forEach((b) => byId.set(Number(b.id), b));
      const picked = selectedIds
        .map((id) => byId.get(Number(id)))
        .filter(Boolean) as TopBusinessItem[];
      if (picked.length > 0) return picked;
    }
    return businesses.slice(0, 8);
  }, [businesses, selectedIds]);

  const filterTabs = useMemo(() => {
    const seen = new Set<string>();
    const tabs: string[] = ['All'];
    featuredBusinesses.forEach((b) => {
      const label = getShortCategory(b.category);
      if (label && !seen.has(label)) {
        seen.add(label);
        tabs.push(label);
      }
    });
    return tabs;
  }, [featuredBusinesses]);

  const visibleBusinesses = useMemo(() => {
    if (activeTab === 'All') return featuredBusinesses;
    return featuredBusinesses.filter((b) => getShortCategory(b.category) === activeTab);
  }, [featuredBusinesses, activeTab]);

  const filteredModalBusinesses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return businesses;
    return businesses.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q) ||
        (b.location || '').toLowerCase().includes(q)
    );
  }, [businesses, searchTerm]);

  const handleOpenManage = () => {
    setDraftIds(selectedIds.length > 0 ? [...selectedIds] : featuredBusinesses.map((b) => Number(b.id)));
    setSearchTerm('');
    setSaveMessage('');
    setManageOpen(true);
  };

  const toggleDraftId = (id: number) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage('');
    try {
      const res = await fetch('/api/top-businesses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: draftIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveMessage(data?.error || 'Failed to save. Please try again.');
        return;
      }
      setSelectedIds(Array.isArray(data.ids) ? data.ids : draftIds);
      setActiveTab('All');
      setManageOpen(false);
    } catch {
      setSaveMessage('Network error while saving selection.');
    } finally {
      setSaving(false);
    }
  };

  if (!loaded && businesses.length === 0) return null;
  if (businesses.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-4 sm:mt-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5 text-left">
        {/* Heading Row — Single Clean Line */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[17px] sm:text-xl font-bold text-slate-900 tracking-tight truncate">
            Top Businesses
          </h2>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={handleOpenManage}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Manage</span>
              </button>
            )}

            <Link
              href="/search"
              className="inline-flex items-center gap-0.5 text-xs sm:text-sm font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap transition-colors"
            >
              <span>View all</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Category Filter Pills */}
        {filterTabs.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
            {filterTabs.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        )}

        {/* 2-Col Mobile / 4-Col Desktop Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {visibleBusinesses.map((biz) => {
            const href = `/business/${biz.slug || biz.id}`;
            const ratingNum = Number(biz.rating || 0);
            return (
              <Link
                key={biz.id}
                href={href}
                prefetch={false}
                className="bg-white rounded-xl border border-slate-200/90 overflow-hidden hover:border-slate-300 hover:shadow-sm transition-all flex flex-col group"
              >
                <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                  <img
                    src={getPrimaryImage(biz.image)}
                    alt={biz.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="p-2.5 sm:p-3 flex flex-col gap-1 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-semibold text-teal-700 truncate">
                      {biz.subcategory || biz.category}
                    </span>
                    {ratingNum > 0 && (
                      <span className="text-[10.5px] font-bold text-slate-800 flex items-center gap-0.5 shrink-0">
                        <span className="text-amber-500 text-[10px]">★</span>
                        <span>{ratingNum.toFixed(1)}</span>
                      </span>
                    )}
                  </div>

                  <h3 className="text-[12.5px] sm:text-[13px] font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-teal-700 transition-colors">
                    {biz.name}
                  </h3>

                  <p className="mt-auto pt-0.5 text-[11px] text-slate-500 font-medium flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-orange-500 shrink-0" />
                    <span className="truncate">{getShortArea(biz.location, biz.locality)}</span>
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Admin Manage Modal */}
      {isAdmin && manageOpen && (
        <div
          onClick={() => setManageOpen(false)}
          className="fixed inset-0 z-[700] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden text-left"
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Select Top Businesses</h3>
                <p className="text-[11px] text-slate-500">
                  Choose which businesses appear on the homepage ({draftIds.length} selected).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManageOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-slate-100">
              <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search business name, category or area..."
                  className="w-full bg-transparent text-xs font-medium text-slate-900 placeholder:text-slate-400 outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-2">
              {filteredModalBusinesses.map((biz) => {
                const isChecked = draftIds.includes(Number(biz.id));
                return (
                  <button
                    key={biz.id}
                    type="button"
                    onClick={() => toggleDraftId(Number(biz.id))}
                    className="w-full flex items-center gap-3 px-2 py-2.5 hover:bg-slate-50 text-left cursor-pointer transition-colors"
                  >
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </div>
                    <img
                      src={getPrimaryImage(biz.image)}
                      alt={biz.name}
                      className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">{biz.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {biz.category} · {getShortArea(biz.location, biz.locality)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {saveMessage && (
              <p className="px-4 py-2 text-xs font-semibold text-rose-600 bg-rose-50 border-t border-rose-100">
                {saveMessage}
              </p>
            )}

            <div className="p-3 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50">
              <button
                type="button"
                onClick={() => setDraftIds([])}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1.5 cursor-pointer"
              >
                Clear all
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setManageOpen(false)}
                  className="text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 px-3.5 py-2 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 px-4 py-2 rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : `Save (${draftIds.length})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
