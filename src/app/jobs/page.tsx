'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  Search, Briefcase, Luggage, Bookmark, MapPin, Building2, Phone, MessageSquare,
  PlusCircle, CheckCircle2, ArrowRight, Sparkles, Trash2, Clock, AlertCircle, X,
  ChevronLeft, ChevronRight
} from 'lucide-react';

interface Job {
  id: number;
  title: string;
  type: string;
  description: string;
  salary: string | null;
  location: string;
  status: string;
  createdAt: string;
  businessId: number;
  business: {
    name: string;
    image: string;
    location: string;
    phone: string;
    whatsapp: string;
    verified: boolean;
  };
  _count?: { applications: number };
}

function JobLogo({ image, name }: { image?: string | null; name?: string }) {
  const [error, setError] = useState(false);

  const hasValidImage = Boolean(
    image &&
    image.trim() !== '' &&
    !image.includes('unsplash.com/photo-1497366216548') &&
    !error
  );

  if (hasValidImage) {
    return (
      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden shrink-0 shadow-xs bg-slate-100 border border-slate-200/80">
        <img
          src={image!}
          alt={name || 'Company'}
          onError={() => setError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center bg-gradient-to-br from-[#df4d32] to-[#c22e1b] text-white shadow-xs">
      <Luggage className="w-6 h-6 stroke-[2] text-white" />
    </div>
  );
}

export default function JobsBoard() {
  const { isLoggedIn, setLoginModalOpen, showToast, loggedInUser } = useApp();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [showPostModal, setShowPostModal] = useState(false);
  const [savedJobIds, setSavedJobIds] = useState<number[]>([]);
  const roleRailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('mb_saved_jobs');
      if (stored) {
        setSavedJobIds(JSON.parse(stored));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleSaveJob = (id: number) => {
    setSavedJobIds((prev) => {
      let next: number[];
      if (prev.includes(id)) {
        next = prev.filter((item) => item !== id);
        showToast('Removed from saved jobs', 'info', 2000);
      } else {
        next = [...prev, id];
        showToast('Saved to your bookmarked jobs! 📌', 'success', 2500);
      }
      try {
        localStorage.setItem('mb_saved_jobs', JSON.stringify(next));
      } catch { }
      return next;
    });
  };

  const timeAgo = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    let interval = seconds / 86400;
    if (interval >= 1) {
      const days = Math.floor(interval);
      return days === 1 ? '1 day ago' : `${days} days ago`;
    }
    interval = seconds / 3600;
    if (interval >= 1) {
      const hours = Math.floor(interval);
      return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
    }
    interval = seconds / 60;
    if (interval >= 1) {
      const mins = Math.floor(interval);
      return mins === 1 ? '1 min ago' : `${mins} mins ago`;
    }
    return 'Just now';
  };

  const getExperienceTag = (desc: string) => {
    if (!desc) return null;
    const match = desc.match(/(\d+(?:\s*[-–to]\s*\d+)?|\d+\+)\s*(?:yrs|years|yr)(?:\s*(?:of)?\s*exp(?:erience)?)?/i);
    if (match) {
      const text = match[0].trim();
      return text.toLowerCase().includes('exp') ? text : `${text} of exp`;
    }
    if (/\bfresher\b/i.test(desc)) return 'Fresher';
    return null;
  };

  // Post Job form state
  const [postTitle, setPostTitle] = useState('');
  const [postCompany, setPostCompany] = useState('');
  const [postPhone, setPostPhone] = useState('');
  const [postSalary, setPostSalary] = useState('');
  const [postLocation, setPostLocation] = useState('Boisar');
  const [postType, setPostType] = useState('Full Time');
  const [postDesc, setPostDesc] = useState('');

  // Pre-fill phone if logged in
  useEffect(() => {
    if (showPostModal && loggedInUser) {
      if (!postCompany) setPostCompany(loggedInUser.name || '');
      if (!postPhone) setPostPhone(loggedInUser.phone || '');
    }
  }, [showPostModal, loggedInUser]);

  const handleOpenPostModal = () => {
    if (!isLoggedIn) {
      setLoginModalOpen(true);
      showToast('Please login with your mobile number to post a job vacancy.', 'info', 4000);
      return;
    }
    setShowPostModal(true);
  };

  const [pendingDeletions, setPendingDeletions] = useState<number[]>([]);
  const [requestingDeleteId, setRequestingDeleteId] = useState<number | null>(null);

  const userPhoneClean = useMemo(() => {
    const p = loggedInUser?.phone || (typeof window !== 'undefined' ? localStorage.getItem('majh_boisar_user_phone') : '');
    return (p || '').replace(/\D/g, '').slice(-10);
  }, [loggedInUser]);

  const fetchPendingDeletions = async () => {
    if (!userPhoneClean) return;
    try {
      const res = await fetch(`/api/deletion-requests?phone=${userPhoneClean}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const pIds = data
            .filter((d: any) => d.status === 'Pending' && d.type === 'job')
            .map((d: any) => parseInt(d.itemId, 10))
            .filter((n: number) => !isNaN(n));
          setPendingDeletions(pIds);
        }
      }
    } catch (e) { }
  };

  useEffect(() => {
    if (userPhoneClean) {
      fetchPendingDeletions();
    }
  }, [userPhoneClean]);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const apiType = typeFilter === 'Saved' ? 'All' : typeFilter;
      const uDigits = (loggedInUser?.phone || (typeof window !== 'undefined' ? localStorage.getItem('majh_boisar_user_phone') : '') || '').replace(/\D/g, '').slice(-10);
      const userParam = uDigits ? `&userPhone=${uDigits}` : '';
      const res = await fetch(`/api/jobs?type=${encodeURIComponent(apiType)}&query=${encodeURIComponent(query)}&status=Open${userParam}`, { cache: 'no-store' });
      if (!res.ok) {
        setJobs([]);
        return;
      }
      const data = await res.json();
      if (Array.isArray(data)) {
        setJobs(data);
      } else {
        setJobs([]);
      }
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [typeFilter]);

  const displayedJobs = jobs.filter((job) => {
    if (typeFilter === 'Saved') {
      return savedJobIds.includes(job.id);
    }
    return true;
  });

  const myJobs = useMemo(() => {
    if (!userPhoneClean) return [];
    return displayedJobs.filter(j => {
      const bPhone = (j.business?.phone || '').replace(/\D/g, '').slice(-10);
      const bWa = (j.business?.whatsapp || '').replace(/\D/g, '').slice(-10);
      return bPhone === userPhoneClean || bWa === userPhoneClean;
    });
  }, [displayedJobs, userPhoneClean]);

  const otherJobs = useMemo(() => {
    if (!userPhoneClean) return displayedJobs;
    return displayedJobs.filter(j => {
      const bPhone = (j.business?.phone || '').replace(/\D/g, '').slice(-10);
      const bWa = (j.business?.whatsapp || '').replace(/\D/g, '').slice(-10);
      return bPhone !== userPhoneClean && bWa !== userPhoneClean;
    });
  }, [displayedJobs, userPhoneClean]);

  const handleRequestJobDeletion = async (job: Job) => {
    if (!confirm(`Are you sure you want to remove your job opening "${job.title}" (${job.business?.name}) from Majh Boisar?\n\nThis will send a deletion request to the Super Admin for verification and permanent removal.`)) {
      return;
    }

    setRequestingDeleteId(job.id);
    try {
      const res = await fetch('/api/deletion-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'job',
          itemId: job.id,
          itemName: `${job.title} (${job.business?.name || 'Company'})`,
          userName: loggedInUser?.name || job.business?.name,
          userPhone: job.business?.phone || loggedInUser?.phone,
          reason: 'Employer requested job vacancy deletion'
        })
      });

      if (res.ok) {
        setPendingDeletions(prev => [...prev, job.id]);
        showToast('✅ Job deletion request sent! Admin will review and remove the posting shortly.', 'info', 5000);
      } else {
        const data = await res.json().catch(() => ({}));
        if (data.alreadyPending) {
          setPendingDeletions(prev => [...prev, job.id]);
          showToast('⚠️ Deletion request is already pending admin approval.', 'info', 4000);
        } else {
          showToast('Failed to submit deletion request. Please try again.', 'error');
        }
      }
    } catch (e) {
      showToast('Network error submitting deletion request.', 'error');
    } finally {
      setRequestingDeleteId(null);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchJobs();
  };

  const handleApplyWhatsApp = (job: Job) => {
    const phone = job.business?.whatsapp || job.business?.phone || '917769947217';
    const cleanPhone = phone.replace(/\D/g, '').replace(/^0/, '91');
    const msg = encodeURIComponent(
      `Hello ${job.business?.name || 'HR Team'}! 👋\nI am applying for "${job.title}" on Majh Boisar.\nPlease let me know interview timings.`
    );
    window.open(`https://wa.me/${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}?text=${msg}`, '_blank');
  };

  const [isSubmittingJob, setIsSubmittingJob] = useState(false);
  const [postJobSuccess, setPostJobSuccess] = useState(false);

  const handlePostJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle || !postCompany || !postPhone) {
      showToast('Please fill all required fields (Company, Job Title, Mobile Number).', 'warning');
      return;
    }

    setIsSubmittingJob(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: postCompany.trim(),
          title: postTitle.trim(),
          salary: postSalary.trim() || 'Negotiable',
          location: postLocation.trim() || 'Boisar',
          jobType: postType,
          phone: postPhone.trim(),
          description: postDesc.trim() || `${postTitle} required at ${postCompany}.`,
          status: 'Pending'
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to submit job posting.');
      }

      setPostJobSuccess(true);
      showToast('Job submitted for admin approval!', 'success', 5000);
    } catch (err: any) {
      showToast(err?.message || 'Error submitting job. Please try again.', 'error');
    } finally {
      setIsSubmittingJob(false);
    }
  };

  useEffect(() => {
    if (showPostModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showPostModal]);

  return (
    <div className="min-h-screen bg-slate-100 font-sans pb-20 text-left text-slate-900">

      {/* Clean Professional Header (Aligned to max-w-7xl) */}
      <div className="bg-white border-b border-slate-200 py-3.5 px-3 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-3">

          <div className="flex items-center justify-between gap-2">
            <h1 className="text-[15px] sm:text-xl font-bold text-slate-900 tracking-tight truncate">
              <span className="sm:hidden">Jobs in Boisar</span>
              <span className="hidden sm:inline">Jobs in Boisar &amp; Tarapur MIDC</span>
            </h1>
            <button
              type="button"
              onClick={() => setShowPostModal(true)}
              className="bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-[11px] sm:text-xs px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
            >
              <span className="sm:hidden">+ Post</span>
              <span className="hidden sm:inline">+ Post a Vacancy</span>
            </button>
          </div>

          {/* Search Box & Filters */}
          <div className="space-y-2.5">
            <form onSubmit={handleSearch} className="w-full bg-slate-50 border border-slate-200 focus-within:border-slate-400 focus-within:bg-white p-1 rounded-full shadow-2xs flex items-center gap-1.5 transition-all">
              <div className="flex-1 flex items-center pl-3 gap-2 min-w-0">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search job title or skill..."
                  className="w-full text-xs sm:text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none bg-transparent"
                />
              </div>
              <button
                type="submit"
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2 rounded-full transition-all cursor-pointer shrink-0"
              >
                Search
              </button>
            </form>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 text-xs overflow-x-auto pb-0.5">
              {['All', 'Full Time', 'Part Time', 'Saved'].map((type) => (
                <button
                  key={type}
                  onClick={() => setTypeFilter(type)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 flex items-center gap-1.5 border ${typeFilter === type
                      ? 'bg-teal-700 text-white border-teal-700 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                >
                  {type === 'Saved' && <Bookmark className="w-3.5 h-3.5" />}
                  <span>{type}</span>
                  {type === 'Saved' && savedJobIds.length > 0 && (
                    <span className="text-[10px] opacity-80">({savedJobIds.length})</span>
                  )}
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* ── EXPLORE JOB ROLES (MATCHES HOMEPAGE DARK GLASS CAPSULE BAND) ── */}
      <div className="relative w-full overflow-hidden bg-[#0b1920] py-3.5 sm:py-5 rounded-b-[28px] sm:rounded-b-[36px] shadow-sm">
        <img
          src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=1400&auto=format&fit=crop&q=60"
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-25 scale-105 blur-[2px]"
        />
        <div className="pointer-events-none select-none absolute inset-0 bg-gradient-to-r from-[#0b1920]/95 via-[#102a32]/80 to-[#0b1920]/95" />
        <div className="pointer-events-none select-none absolute -top-16 left-1/4 w-56 h-56 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="pointer-events-none select-none absolute -bottom-16 right-1/4 w-56 h-56 rounded-full bg-cyan-400/15 blur-3xl" />

        <div className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
              Explore Job Roles
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => roleRailRef.current?.scrollBy({ left: -240, behavior: 'smooth' })}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Scroll roles left"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => roleRailRef.current?.scrollBy({ left: 240, behavior: 'smooth' })}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Scroll roles right"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={roleRailRef}
            className="flex items-stretch gap-2 sm:gap-3 overflow-x-auto pb-0.5 scrollbar-hide scroll-smooth snap-x snap-mandatory"
          >
            {[
              { label: 'All Jobs', query: '', type: 'All', img: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=300&h=300&fit=crop&auto=format&q=80' },
              { label: 'MIDC Jobs', query: 'MIDC', type: '', img: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=300&h=300&fit=crop&auto=format&q=80' },
              { label: 'Accounts', query: 'Account', type: '', img: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=300&h=300&fit=crop&auto=format&q=80' },
              { label: 'Sales', query: 'Sales', type: '', img: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=300&h=300&fit=crop&auto=format&q=80' },
              { label: 'Office', query: 'Office', type: '', img: 'https://images.unsplash.com/photo-1497215842964-222b430dc094?w=300&h=300&fit=crop&auto=format&q=80' },
              { label: 'Driver', query: 'Driver', type: '', img: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=300&h=300&fit=crop&auto=format&q=80' },
              { label: 'Hotel', query: 'Hotel', type: '', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=300&h=300&fit=crop&auto=format&q=80' },
              { label: 'Engineer', query: 'Engineer', type: '', img: 'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=300&h=300&fit=crop&auto=format&q=80' },
              { label: 'Helper', query: 'Helper', type: '', img: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=300&h=300&fit=crop&auto=format&q=80' },
              { label: 'Saved', query: '', type: 'Saved', img: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=300&h=300&fit=crop&auto=format&q=80' }
            ].map((role) => {
              const isActive = role.type === 'Saved'
                ? typeFilter === 'Saved'
                : role.type === 'All'
                  ? typeFilter === 'All' && !query.trim()
                  : query.trim().toLowerCase() === role.query.toLowerCase();
              return (
                <button
                  key={role.label}
                  type="button"
                  onClick={() => {
                    if (role.type === 'Saved') {
                      setQuery('');
                      setTypeFilter(typeFilter === 'Saved' ? 'All' : 'Saved');
                    } else if (role.type === 'All') {
                      setQuery('');
                      setTypeFilter('All');
                      fetch(`/api/jobs?type=All&query=&status=Open${userPhoneClean ? `&userPhone=${userPhoneClean}` : ''}`, { cache: 'no-store' })
                        .then((r) => (r.ok ? r.json() : []))
                        .then((data) => { if (Array.isArray(data)) setJobs(data); })
                        .catch(() => {});
                    } else {
                      const nextQ = isActive ? '' : role.query;
                      setQuery(nextQ);
                      setTypeFilter('All');
                      fetch(`/api/jobs?type=All&query=${encodeURIComponent(nextQ)}&status=Open${userPhoneClean ? `&userPhone=${userPhoneClean}` : ''}`, { cache: 'no-store' })
                        .then((r) => (r.ok ? r.json() : []))
                        .then((data) => { if (Array.isArray(data)) setJobs(data); })
                        .catch(() => {});
                    }
                  }}
                  className={`snap-start shrink-0 flex flex-col items-center gap-1.5 p-1 pb-2.5 sm:p-1.5 sm:pb-3 rounded-full backdrop-blur-md border shadow-md shadow-black/20 cursor-pointer group active:scale-95 hover:-translate-y-0.5 transition-all duration-200 focus:outline-none w-[70px] sm:w-[78px] ${
                    isActive
                      ? 'bg-teal-600/90 border-teal-300 ring-2 ring-teal-400/50'
                      : 'bg-white/10 hover:bg-white/20 border-white/15 hover:border-white/35'
                  }`}
                >
                  <div className="w-[54px] h-[54px] sm:w-[62px] sm:h-[62px] rounded-full p-0.5 bg-white/30 border border-white/50 shadow-sm overflow-hidden shrink-0">
                    <div className="w-full h-full rounded-full overflow-hidden">
                      <img
                        src={role.img}
                        alt={role.label}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    </div>
                  </div>
                  <span className="text-[10px] sm:text-[10.5px] font-semibold text-white whitespace-nowrap truncate max-w-full px-1">
                    {role.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Jobs Listing Section */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-4 space-y-3">

        {/* Count Bar */}
        <div className="flex items-center justify-between text-xs font-bold text-slate-600 px-1">
          <span>{displayedJobs.length} {displayedJobs.length === 1 ? 'Job Vacancy' : 'Job Vacancies'}</span>
          <span className="text-emerald-700 font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Verified Local Employers</span>
          </span>
        </div>

        {/* ── PINNED USER'S OWN POSTED JOBS ── */}
        {myJobs.length > 0 && (
          <div className="space-y-3 pb-3 border-b border-slate-200">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-900 flex items-center gap-1.5 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Your Posted Jobs (Aapki Job Opening)</span>
              </span>
              <span className="text-[10px] font-bold text-slate-500">
                Visible to you at the top
              </span>
            </div>

            {myJobs.map((job) => {
              const isPendingDeletion = pendingDeletions.includes(job.id);

              return (
                <div
                  key={`my-${job.id}`}
                  className="bg-linear-to-b from-indigo-50/70 to-white rounded-2xl sm:rounded-3xl border-2 border-indigo-400 p-4 sm:p-5 shadow-sm text-left space-y-3 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="bg-indigo-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded-md flex items-center gap-1 uppercase tracking-wider">
                      ⭐ Your Posted Vacancy
                    </span>
                    {isPendingDeletion ? (
                      <span className="bg-rose-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Deletion Pending Approval
                      </span>
                    ) : (
                      <span className="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Live &amp; Open
                      </span>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <JobLogo image={job.business?.image} name={job.business?.name} />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                          {job.title}
                        </h3>
                        <p className="text-xs sm:text-sm font-semibold text-slate-700">
                          {job.business?.name || 'Your Business'} • {job.location || 'Boisar'}
                        </p>
                        {job.salary && (
                          <p className="text-xs font-bold text-emerald-700 mt-0.5">
                            💰 {job.salary}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {isPendingDeletion && (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 text-xs text-rose-800 space-y-0.5">
                      <p className="font-black flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                        <span>Deletion Request Under Review</span>
                      </p>
                      <p className="text-[11px] text-rose-700 leading-tight">
                        Super Admin will review and delete this job opening from the platform.
                      </p>
                    </div>
                  )}

                  {/* Actions Row */}
                  <div className="pt-2 border-t border-indigo-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">
                      Posted {timeAgo(job.createdAt)}
                    </span>
                    {isPendingDeletion ? (
                      <span className="text-xs font-black text-rose-600 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Removal Pending Approval</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={requestingDeleteId === job.id}
                        onClick={() => handleRequestJobDeletion(job)}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 active:scale-95 text-xs font-black px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                        <span>{requestingDeleteId === job.id ? 'Submitting...' : 'Request Removal / Delete Job'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Jobs Grid (Clean Travels-Style 3-Col Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {otherJobs.map((job) => {
            const expTag = getExperienceTag(job.description);
            const isSaved = savedJobIds.includes(job.id);

            return (
              <div
                key={job.id}
                className="bg-white rounded-xl border border-slate-200 hover:border-teal-400 overflow-hidden flex flex-col justify-between text-left transition-colors"
              >
                <div className="p-3 space-y-2.5">
                  {/* Top Row: Logo + Title/Company/Location + Bookmark */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <JobLogo image={job.business?.image} name={job.business?.name} />

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <Link
                          href={`/jobs/${job.id}`}
                          className="text-[14px] sm:text-[15px] font-bold text-slate-900 hover:text-teal-700 transition-colors leading-snug line-clamp-1 block"
                        >
                          {job.title}
                        </Link>
                        <p className="text-xs font-semibold text-teal-700 line-clamp-1">
                          {job.business?.name || 'Verified Company'}
                        </p>
                        <p className="text-[11px] text-slate-500 font-medium line-clamp-1">
                          {job.location || 'Boisar, Maharashtra'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleSaveJob(job.id);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-800 transition-colors shrink-0 cursor-pointer"
                      title={isSaved ? "Remove bookmark" : "Save job"}
                    >
                      <Bookmark
                        className={`w-4 h-4 transition-transform active:scale-90 ${isSaved ? 'fill-slate-900 text-slate-900' : 'stroke-[2]'
                          }`}
                      />
                    </button>
                  </div>

                  {/* Single Clean Metadata Line */}
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <div className="flex items-center gap-1.5 min-w-0 truncate text-slate-600">
                      {job.salary && (
                        <span className="text-slate-900 font-bold truncate">
                          {job.salary}
                        </span>
                      )}
                      {job.salary && <span className="text-slate-300">·</span>}
                      <span className="shrink-0">{job.type || 'Full Time'}</span>
                      {expTag && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="truncate">{expTag}</span>
                        </>
                      )}
                    </div>
                    <span className="text-[10.5px] text-slate-400 font-medium whitespace-nowrap shrink-0">
                      {timeAgo(job.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Clean Edge-to-Edge Action Bar */}
                <div className="border-t border-slate-100 grid grid-cols-2 divide-x divide-slate-100">
                  <Link
                    href={`/jobs/${job.id}`}
                    className="py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 active:bg-slate-100 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>View Details</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleApplyWhatsApp(job)}
                    className="py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 active:bg-emerald-100 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>
            );
          })}

          {myJobs.length === 0 && otherJobs.length === 0 && (
            <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto text-xl">
                💼
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-slate-800">
                  {typeFilter === 'Saved' ? 'No Saved Jobs' : 'No Job Openings Available Right Now'}
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {typeFilter === 'Saved'
                    ? "You haven't bookmarked any jobs yet. Click the bookmark icon on any job card to save it."
                    : 'New job vacancies for Tarapur MIDC & Boisar are updated regularly. Check back shortly!'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Registration Banner (Unified Clean Style) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left mt-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Are you hiring staff in Boisar or Tarapur MIDC?</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Post your job vacancy for free and get direct candidate enquiries.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenPostModal}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-bold text-xs px-4 py-2.5 rounded-lg transition-all cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>+ Post a Vacancy</span>
          </button>
        </div>

      </div>

      {/* Post Job Modal */}
      {showPostModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4 text-left max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Post a Job</h3>
                <p className="text-xs text-slate-500 mt-0.5">Reach local candidates in Boisar &amp; MIDC</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {postJobSuccess ? (
              <div className="py-6 px-2 text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <div className="space-y-1">
                  <h4 className="text-base font-black text-slate-900">Job Sent for Admin Approval! ⏳</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    Aapka job vacancy successfully submit ho gaya hai. Admin review aur approval ke baad ye portal par sabhi job seekers ko dikhega.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 text-left space-y-1 text-xs">
                  <div className="flex justify-between items-center text-slate-500 text-[11px]">
                    <span>Company:</span>
                    <span className="font-bold text-slate-800">{postCompany}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500 text-[11px]">
                    <span>Role:</span>
                    <span className="font-bold text-slate-800">{postTitle}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500 text-[11px]">
                    <span>Location:</span>
                    <span className="font-bold text-slate-800">{postLocation}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500 text-[11px]">
                    <span>Status:</span>
                    <span className="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full text-[10px]">
                      Pending Approval
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowPostModal(false);
                    setPostJobSuccess(false);
                    setPostTitle('');
                    setPostSalary('');
                    setPostDesc('');
                  }}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  Close &amp; View Job Board
                </button>
              </div>
            ) : (
              <form onSubmit={handlePostJobSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Shop Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Royal Hotel / Acme Pharma"
                    value={postCompany}
                    onChange={(e) => setPostCompany(e.target.value)}
                    className="w-full bg-white border border-slate-200 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Job Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Accounts Executive"
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      className="w-full bg-white border border-slate-200 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Salary *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. ₹20,000 - ₹25,000"
                      value={postSalary}
                      onChange={(e) => setPostSalary(e.target.value)}
                      className="w-full bg-white border border-slate-200 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Location *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tarapur MIDC / Boisar West"
                      value={postLocation}
                      onChange={(e) => setPostLocation(e.target.value)}
                      className="w-full bg-white border border-slate-200 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Job Type</label>
                    <select
                      value={postType}
                      onChange={(e) => setPostType(e.target.value)}
                      className="w-full bg-white border border-slate-200 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none transition-all cursor-pointer"
                    >
                      <option value="Full Time">Full Time</option>
                      <option value="Part Time">Part Time</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp / Contact Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile number"
                    value={postPhone}
                    onChange={(e) => setPostPhone(e.target.value)}
                    className="w-full bg-white border border-slate-200 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none font-mono transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Job Details <span className="text-slate-400 font-normal">(optional)</span></label>
                  <textarea
                    rows={2}
                    placeholder="Skills, shift timing, experience..."
                    value={postDesc}
                    onChange={(e) => setPostDesc(e.target.value)}
                    className="w-full bg-white border border-slate-200 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none resize-none transition-all"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingJob}
                  className="w-full bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white font-bold text-sm py-3 rounded-xl transition-colors cursor-pointer shadow-xs flex items-center justify-center gap-2 active:scale-[0.99] mt-1"
                >
                  {isSubmittingJob ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>Post Vacancy</span>
                  )}
                </button>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
