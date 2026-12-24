'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { 
  Building2, 
  Search, 
  MapPin, 
  Star, 
  ChevronLeft, 
  ChevronRight, 
  SlidersHorizontal, 
  ShieldCheck, 
  Users, 
  CheckCircle2, 
  Phone, 
  MessageSquare, 
  Sparkles, 
  ArrowUpDown, 
  BedDouble, 
  Clock, 
  Plus, 
  Calendar,
  X,
  ArrowRight,
  Filter,
  Eye,
  Info,
  Camera,
  Upload,
  Ticket,
  Wifi,
  Wind,
  Car,
  Tv,
  Zap,
  Train,
  Lock,
  Bath,
  Coffee,
  Waves,
  Utensils
} from 'lucide-react';
import { BOISAR_HOTELS, HotelItem, getAllHotels, recordHotelClick, calculateStayWindow, normalizeHotelAmenity, deduplicateRules } from '@/lib/hotelsData';
import { useApp } from '@/context/AppContext';
import HotelTimePicker from '@/components/HotelTimePicker';
import MyHotelPassesModal from '@/components/MyHotelPassesModal';
import StaycationTabSwitcher from '@/components/StaycationTabSwitcher';

export default function HotelsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { loggedInUser, isLoggedIn, setLoginModalOpen, showToast } = useApp();

  const initialTabFromPath = (): 'All' | 'Hourly' | 'DayNight' | 'Couple' | 'Luxury' | 'Budget' | 'Station' | 'MIDC' => {
    if (pathname?.includes('couple-friendly')) return 'Couple';
    if (pathname?.includes('hourly-stay')) return 'Hourly';
    if (pathname?.includes('near-railway-station')) return 'Station';
    if (pathname?.includes('near-tarapur-midc')) return 'MIDC';
    return 'All';
  };

  const [hotels, setHotels] = useState<HotelItem[]>([]);
  const [loadingHotels, setLoadingHotels] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'All' | 'Hourly' | 'DayNight' | 'Couple' | 'Luxury' | 'Budget' | 'Station' | 'MIDC'>(initialTabFromPath);
  const [sortBy, setSortBy] = useState<'recommended' | 'price_low' | 'price_high' | 'rating' | 'station' | 'midc'>('recommended');
  
  // User's own booking passes
  const [isMyPassesModalOpen, setIsMyPassesModalOpen] = useState(false);
  const [userPassCount, setUserPassCount] = useState(0);

  const refreshUserPasses = () => {
    if (!isLoggedIn || !loggedInUser?.phone) {
      setUserPassCount(0);
      return;
    }
    try {
      const stored = JSON.parse(localStorage.getItem('majh_boisar_hotel_bookings') || '[]');
      const hiddenIds = JSON.parse(localStorage.getItem('majh_boisar_user_hidden_passes') || '[]');
      const userPhoneClean = (loggedInUser.phone || '').replace(/\D/g, '');
      const myPasses = stored.filter((p: any) => {
        const guestPhoneClean = (p.guestPhone || '').replace(/\D/g, '');
        return guestPhoneClean === userPhoneClean && !hiddenIds.includes(p.id);
      });
      setUserPassCount(myPasses.length);
    } catch (e) {
      setUserPassCount(0);
    }
  };

  useEffect(() => {
    refreshUserPasses();
  }, [isLoggedIn, loggedInUser]);

  // Active slide index for each hotel card carousel
  const [cardPhotoIndex, setCardPhotoIndex] = useState<Record<string, number>>({});

  // Quick Booking Drawer / Modal
  const [quickBookHotel, setQuickBookHotel] = useState<HotelItem | null>(null);
  const [selectedSlotDuration, setSelectedSlotDuration] = useState<'3h' | '6h' | '12h' | 'day' | 'night'>('3h');
  const [checkInTime, setCheckInTime] = useState('11:00 AM');
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [idProof, setIdProof] = useState('Aadhaar Card (Local / Outstation Accepted)');
  const [confirmedPass, setConfirmedPass] = useState<any>(null);
  const [paymentMode, setPaymentMode] = useState<'Pay at Hotel' | 'Online'>('Pay at Hotel');

  // Add Hotel Modal State (Multi-room, Photo Gallery Upload, Amenities)
  const [isAddHotelOpen, setIsAddHotelOpen] = useState(false);

  // Prevent background page from scrolling when modal is open
  useEffect(() => {
    const isAnyModalOpen = Boolean(isAddHotelOpen || quickBookHotel || confirmedPass || isMyPassesModalOpen);
    if (isAnyModalOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow || 'unset';
      };
    }
  }, [isAddHotelOpen, quickBookHotel, confirmedPass, isMyPassesModalOpen]);
  const [partnerPlan, setPartnerPlan] = useState<'starter_149' | 'pro_499'>('pro_499');
  const [newHotelForm, setNewHotelForm] = useState({
    name: '',
    tagline: '',
    category: 'Executive',
    location: '',
    address: '',
    phone: '',
    whatsapp: '',
    stationDistance: '',
    midcDistance: '',
    rating: '4.8',
    reviewsCount: '1',
    isCoupleFriendly: true,
    acceptsLocalId: true,
    nearStation: false,
    nearMidc: false,
    dayStayTimingWindow: '09:00 AM – 07:00 PM',
    nightStayCheckIn: '12:00 PM',
    nightStayCheckOut: '11:00 AM',
    houseRulesTag: 'Easy 2-Min Check-in',
    description: '',
    amenitiesList: ['Wi-Fi', 'AC', 'Parking', 'TV', 'Hot Water', 'Clean Linens'],
    rulesList: [
      '18+ Valid Govt ID Required (Aadhaar / DL / DigiLocker)',
      'Couples & Local Boisar IDs Warmly Welcome',
      '24/7 Flexible Check-in & Standard Check-out',
      'Check-out timings strictly observed for room sanitization',
      'Visitors allowed in Reception Lobby only'
    ]
  });

  const [newHotelCustomAmenity, setNewHotelCustomAmenity] = useState('');
  const [newHotelCustomRule, setNewHotelCustomRule] = useState('');

  const PRESET_HOTEL_PHOTOS = [
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1591088398332-8a7791972843?w=800&auto=format&fit=crop&q=80'
  ];

  const [uploadedGalleryPhotos, setUploadedGalleryPhotos] = useState<string[]>([]);
  const [newRegisterPhotoUrl, setNewRegisterPhotoUrl] = useState('');

  const handleAddRegisterPhotoUrl = () => {
    const trimmed = newRegisterPhotoUrl.trim();
    if (!trimmed) {
      alert('Please enter a valid Image URL.');
      return;
    }
    setUploadedGalleryPhotos(prev => [...prev, trimmed]);
    setNewRegisterPhotoUrl('');
  };

  const [hotelAmenitiesToAdd, setHotelAmenitiesToAdd] = useState<string[]>([
    'Air Conditioning', 'Free Wi-Fi', 'Hot Shower', 'Clean Linen', '24/7 Front Desk'
  ]);

  const [hotelPhotosUploaded, setHotelPhotosUploaded] = useState<string[]>([
    PRESET_HOTEL_PHOTOS[0],
    PRESET_HOTEL_PHOTOS[1],
    PRESET_HOTEL_PHOTOS[2]
  ]);

  // AC & Non-AC Room Tariffs for new hotel (Clean empty initial states, no dummy values)
  const [offersHourly, setOffersHourly] = useState(false);
  const [newHotelAc3h, setNewHotelAc3h] = useState('');
  const [newHotelAc6h, setNewHotelAc6h] = useState('');
  const [newHotelAc12h, setNewHotelAc12h] = useState('');
  const [newHotelAcDay, setNewHotelAcDay] = useState('');
  const [newHotelAcNight, setNewHotelAcNight] = useState('');

  const [newHotelNonAc3h, setNewHotelNonAc3h] = useState('');
  const [newHotelNonAc6h, setNewHotelNonAc6h] = useState('');
  const [newHotelNonAc12h, setNewHotelNonAc12h] = useState('');
  const [newHotelNonAcDay, setNewHotelNonAcDay] = useState('');
  const [newHotelNonAcNight, setNewHotelNonAcNight] = useState('');

  // Dormitory Room Tariff (Per Bed / Per Person)
  const [hasDormitory, setHasDormitory] = useState(false);
  const [newHotelDorm3h, setNewHotelDorm3h] = useState('');
  const [newHotelDorm6h, setNewHotelDorm6h] = useState('');
  const [newHotelDorm12h, setNewHotelDorm12h] = useState('');
  const [newHotelDormDay, setNewHotelDormDay] = useState('');
  const [newHotelDormNight, setNewHotelDormNight] = useState('');
  const [newHotelDormBeds, setNewHotelDormBeds] = useState('');
  const [newHotelDormIsAc, setNewHotelDormIsAc] = useState(true);

  // Luxury Suite / Villa Tariff
  const [hasLuxurySuite, setHasLuxurySuite] = useState(false);
  const [newHotelLuxDay, setNewHotelLuxDay] = useState('');
  const [newHotelLuxNight, setNewHotelLuxNight] = useState('');

  const [hotelRoomsToAdd, setHotelRoomsToAdd] = useState<any[]>([
    {
      id: 'r_initial_1',
      name: 'Deluxe AC Room',
      type: 'Deluxe AC',
      bedType: '1 King Bed',
      maxGuests: 2,
      hourly3h: '699',
      hourly6h: '1099',
      hourly12h: '1599',
      nightRate: '1899',
      image: PRESET_HOTEL_PHOTOS[0]
    }
  ]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setUploadedGalleryPhotos(prev => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveUploadedPhoto = (idx: number) => {
    setUploadedGalleryPhotos(prev => prev.filter((_, i) => i !== idx));
  };

  const handleAddAnotherRoom = () => {
    const newIdx = hotelRoomsToAdd.length + 1;
    setHotelRoomsToAdd(prev => [
      ...prev,
      {
        id: `r_${Date.now()}`,
        name: newIdx === 2 ? 'Super Deluxe AC' : newIdx === 3 ? 'Executive Suite Room' : `Premium Room #${newIdx}`,
        type: newIdx === 2 ? 'Super Deluxe AC' : newIdx === 3 ? 'Suite Room' : 'Deluxe AC',
        bedType: newIdx === 2 ? '1 King Bed + Extra Mattress' : newIdx === 3 ? '1 King Bed + Lounge Sofa' : '1 Queen Bed',
        maxGuests: newIdx >= 2 ? 3 : 2,
        hourly3h: '999',
        hourly6h: '1499',
        hourly12h: '1999',
        nightRate: '2499',
        image: PRESET_HOTEL_PHOTOS[newIdx % PRESET_HOTEL_PHOTOS.length]
      }
    ]);
  };

  const handleRemoveRoom = (id: string) => {
    if (hotelRoomsToAdd.length <= 1) {
      alert('At least one room category is required.');
      return;
    }
    setHotelRoomsToAdd(prev => prev.filter(r => r.id !== id));
  };

  const fetchLiveHotels = async () => {
    try {
      const res = await fetch('/api/hotels', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.hotels) && data.hotels.length > 0) {
          setHotels(data.hotels);
          return;
        }
      }
      setHotels(getAllHotels());
    } catch (e) {
      console.error('Failed to fetch live hotels:', e);
      setHotels(getAllHotels());
    } finally {
      setLoadingHotels(false);
    }
  };

  useEffect(() => {
    fetchLiveHotels();
    if (loggedInUser) {
      setGuestName(loggedInUser.name || '');
      setGuestPhone(loggedInUser.phone || '');
    }
    window.addEventListener('storage', fetchLiveHotels);
    window.addEventListener('boisar_hotel_created', fetchLiveHotels);
    return () => {
      window.removeEventListener('storage', fetchLiveHotels);
      window.removeEventListener('boisar_hotel_created', fetchLiveHotels);
    };
  }, [loggedInUser]);

  // Handle Photo Navigation on specific hotel card
  const handleNextPhoto = (e: React.MouseEvent, hotelId: string, total: number) => {
    e.stopPropagation();
    e.preventDefault();
    setCardPhotoIndex(prev => ({
      ...prev,
      [hotelId]: ((prev[hotelId] || 0) + 1) % total
    }));
  };

  const handlePrevPhoto = (e: React.MouseEvent, hotelId: string, total: number) => {
    e.stopPropagation();
    e.preventDefault();
    setCardPhotoIndex(prev => ({
      ...prev,
      [hotelId]: ((prev[hotelId] || 0) - 1 + total) % total
    }));
  };

  const handleSelectThumbnail = (e: React.MouseEvent, hotelId: string, idx: number) => {
    e.stopPropagation();
    e.preventDefault();
    setCardPhotoIndex(prev => ({
      ...prev,
      [hotelId]: idx
    }));
  };

  // Filter & Sort computation
  const filteredAndSortedHotels = useMemo(() => {
    let result = hotels.filter(h => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        h.name.toLowerCase().includes(q) || 
        h.location.toLowerCase().includes(q) || 
        h.address.toLowerCase().includes(q) ||
        h.category.toLowerCase().includes(q);

      let matchesTab = true;
      if (activeTab === 'Hourly') matchesTab = Boolean(h.offersHourly !== false && (h.is3hAvailable || h.is6hAvailable || h.is12hAvailable));
      else if (activeTab === 'DayNight') matchesTab = Boolean(h.isNightAvailable || h.isDayAvailable);
      else if (activeTab === 'Couple') matchesTab = h.isCoupleFriendly;
      else if (activeTab === 'Luxury') matchesTab = h.category === 'Luxury' || h.category === 'Executive';
      else if (activeTab === 'Budget') matchesTab = (h.offersHourly !== false ? h.hourlyRate3h <= 450 : h.nightRate <= 1400);
      else if (activeTab === 'Station') matchesTab = h.nearStation;
      else if (activeTab === 'MIDC') matchesTab = h.nearMidc;

      return matchesSearch && matchesTab;
    });

    if (sortBy === 'recommended') {
      result.sort((a, b) => {
        const aPinned = (a as any).isPinnedTop ? 1 : 0;
        const bPinned = (b as any).isPinnedTop ? 1 : 0;
        return bPinned - aPinned;
      });
    } else if (sortBy === 'price_low') {
      result.sort((a, b) => a.hourlyRate3h - b.hourlyRate3h);
    } else if (sortBy === 'price_high') {
      result.sort((a, b) => b.hourlyRate3h - a.hourlyRate3h);
    } else if (sortBy === 'rating') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'station') {
      result.sort((a, b) => (b.nearStation ? 1 : 0) - (a.nearStation ? 1 : 0));
    } else if (sortBy === 'midc') {
      result.sort((a, b) => (b.nearMidc ? 1 : 0) - (a.nearMidc ? 1 : 0));
    }

    return result;
  }, [hotels, searchQuery, activeTab, sortBy]);

  // Handle Quick Booking Submit
  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickBookHotel) return;
    if (!guestName.trim() || !guestPhone.trim()) {
      alert('Please enter your full name and 10-digit mobile number.');
      return;
    }

    const price = selectedSlotDuration === '3h' ? quickBookHotel.hourlyRate3h
      : selectedSlotDuration === '6h' ? quickBookHotel.hourlyRate6h
      : selectedSlotDuration === '12h' ? quickBookHotel.hourlyRate12h
      : selectedSlotDuration === 'day' ? (quickBookHotel.dayRate || quickBookHotel.hourlyRate12h || quickBookHotel.nightRate)
      : quickBookHotel.nightRate;

    const calculatedWindow = selectedSlotDuration === 'night' 
      ? 'Overnight Check-in (Night Stay)' 
      : selectedSlotDuration === 'day'
      ? 'Full Day Stay'
      : calculateStayWindow(checkInTime, selectedSlotDuration as any).fullWindowStr;

    const isHotelPayAllowed = (quickBookHotel as any).isPayAtHotelAvailable !== false;
    const finalPaymentMode = (paymentMode === 'Pay at Hotel' && isHotelPayAllowed) ? 'Pay at Hotel' : 'Online';
    const finalPaymentStatus = finalPaymentMode === 'Pay at Hotel' ? 'Pending (Pay at Check-in)' : 'Paid Online';
    const finalStatus = finalPaymentMode === 'Pay at Hotel' ? 'Reserved (Pay at Hotel)' : 'Confirmed';

    const ref = `MB-HTL-${Math.floor(100000 + Math.random() * 900000)}`;
    const newBooking = {
      id: ref,
      hotelId: quickBookHotel.id,
      hotelName: quickBookHotel.name,
      hotelPhone: quickBookHotel.phone,
      hotelAddress: quickBookHotel.address,
      guestName,
      guestPhone,
      idProof,
      roomCategory: 'Deluxe AC Room',
      stayType: selectedSlotDuration === 'night' ? 'Night Stay' : `Hourly (${selectedSlotDuration})`,
      timeSlot: calculatedWindow,
      date: bookingDate,
      totalAmount: price,
      paymentMode: finalPaymentMode,
      paymentStatus: finalPaymentStatus,
      status: finalStatus,
      createdAt: new Date().toLocaleString()
    };

    recordHotelClick(quickBookHotel.id, 'book');

    try {
      const existing = JSON.parse(localStorage.getItem('majh_boisar_hotel_bookings') || '[]');
      localStorage.setItem('majh_boisar_hotel_bookings', JSON.stringify([newBooking, ...existing]));

      // Save to central PostgreSQL DB
      fetch('/api/hotel-bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hotelId: parseInt(quickBookHotel.id.replace(/\D/g, '')) || null,
          hotelSlug: quickBookHotel.slug || quickBookHotel.id,
          hotelName: quickBookHotel.name,
          hotelPhone: quickBookHotel.phone,
          hotelAddress: quickBookHotel.address,
          guestName,
          guestPhone,
          roomCategory: newBooking.roomCategory,
          stayType: newBooking.stayType,
          timeSlot: calculatedWindow,
          checkInDate: bookingDate,
          totalAmount: price,
          paymentMode: finalPaymentMode,
          paymentStatus: finalPaymentStatus,
          status: finalStatus,
          notes: `Pass Ref: ${ref} · ID: ${idProof}`
        })
      }).catch(e => console.error('[Hotel Booking DB Error]:', e));

      // Create Instant Enquiry / Lead in Dashboard
      const newLead = {
        id: `lead_htl_${Date.now()}`,
        businessId: Number(quickBookHotel.id.replace(/\D/g, '')) || 0,
        hotelId: quickBookHotel.id,
        customerName: guestName,
        customerPhone: guestPhone,
        customerEmail: '',
        query: `🏨 Hotel Room Booking: Deluxe Room (${newBooking.stayType} [${calculatedWindow}]) on ${bookingDate}. Tariff: ₹${price} (Pay at Reception). Pass Ref: ${ref}`,
        status: 'New Hotel Booking',
        createdAt: new Date().toISOString(),
        notes: `Pass Ref: ${ref} · Stay: ${newBooking.stayType} · Hotel: ${quickBookHotel.name}`
      };

      const existingLeads = JSON.parse(localStorage.getItem('majh_boisar_leads') || '[]');
      localStorage.setItem('majh_boisar_leads', JSON.stringify([newLead, ...existingLeads]));

      // Create Push Notification
      const newNotif = {
        id: `notif_${Date.now()}`,
        title: '🔔 New Hotel Room Booking Received!',
        message: `${guestName} (${guestPhone}) booked a room at ${quickBookHotel.name} for ₹${price}. Time: ${newBooking.stayType} (${calculatedWindow}).`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
        link: '/dashboard?tab=hotel_bookings'
      };

      const existingNotifs = JSON.parse(localStorage.getItem('majh_boisar_notifications') || '[]');
      localStorage.setItem('majh_boisar_notifications', JSON.stringify([newNotif, ...existingNotifs]));

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new CustomEvent('boisar_new_hotel_booking', { detail: newBooking }));
      }
    } catch (err) {
      console.error(err);
    }

    setConfirmedPass(newBooking);
  };

  // WhatsApp Booking Link
  const triggerWhatsApp = (hotel: HotelItem, durationStr: string, price: number) => {
    recordHotelClick(hotel.id, 'whatsapp');
    const text = encodeURIComponent(
      `Hello ${hotel.name},\nI want to book a room through Majh Boisar Hotel portal.\n\n🏨 Hotel: ${hotel.name}\n📍 Location: ${hotel.location}\n⏰ Slot: ${durationStr} (₹${price})\n👤 Guest Name: ${guestName || 'Customer'}\n\nPlease confirm room availability.`
    );
    window.open(`https://wa.me/${hotel.whatsapp}?text=${text}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-20">
      
      {/* Top Breadcrumb & Actions Header Bar */}
      <div className="bg-white border-b border-slate-200 py-2.5 px-4 sm:px-6 lg:px-8 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-left">
          <div className="flex items-center gap-2 text-xs truncate">
            <Link href="/" className="text-slate-500 hover:text-purple-900 font-bold transition-colors">Home</Link>
            <span className="text-slate-300">/</span>
            <span className="text-purple-900 font-black truncate">Hourly &amp; Daily Hotels in Boisar</span>
            <span className="hidden sm:inline-block text-[9.5px] bg-amber-400 text-slate-950 font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              Instant Check-in
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isLoggedIn && userPassCount > 0 && (
              <button
                type="button"
                onClick={() => setIsMyPassesModalOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
              >
                <Ticket className="w-3.5 h-3.5 text-slate-950" />
                <span>My Passes ({userPassCount})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Staycation Top Category Switcher: Hotels / Resorts / Villas */}
      <StaycationTabSwitcher activeTab="hotels" />

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-2 sm:mt-3">
        
        {/* Ultra-Clean & Compact Search, Filter & Sort Control Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-2 shadow-2xs space-y-1.5 mb-2 text-left">
          
          {/* Row 1: Search & Sort in a single compact row */}
          <div className="flex items-center gap-1.5">
            
            {/* Search Input */}
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search hotel name, area..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-7 pr-6 py-1 text-[11px] font-semibold text-slate-800 outline-none focus:border-purple-600 focus:bg-white transition-all placeholder:text-slate-400"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')} 
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 shadow-2xs shrink-0">
              <ArrowUpDown className="w-3 h-3 text-purple-700 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent text-[11px] font-bold text-slate-800 outline-none cursor-pointer pr-0.5"
              >
                <option value="recommended">Recommended</option>
                <option value="price_low">Price: Low to High</option>
                <option value="price_high">Price: High to Low</option>
                <option value="rating">Top Rated</option>
                <option value="station">Near Station</option>
                <option value="midc">Near MIDC</option>
              </select>
            </div>

          </div>

          {/* Filter Pills (Ultra-compact horizontal scroll) */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none border-t border-slate-100 pt-1">
            {[
              { id: 'All', label: 'All' },
              { id: 'Hourly', label: 'Hourly (3h/6h)' },
              { id: 'DayNight', label: 'Day & Night Stays' },
              { id: 'Couple', label: 'Couple Friendly' },
              { id: 'Luxury', label: 'Luxury' },
              { id: 'Budget', label: 'Under ₹500' },
              { id: 'Station', label: 'Near Station' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-purple-900 text-white font-black shadow-2xs'
                    : 'bg-slate-50 hover:bg-purple-50 text-slate-600 hover:text-purple-950 border border-slate-200/80'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

        </div>

        {/* If no hotels listed: Display Minimal Property Sold-Out Style Coming Soon Cards */}
        {filteredAndSortedHotels.length === 0 ? (
          <div className="space-y-3.5 my-2 text-left">
            {[
              { id: 'cs-hotel-1', tag: 'BOISAR WEST', area: 'Boisar West' },
              { id: 'cs-hotel-2', tag: 'TARAPUR MIDC', area: 'Tarapur MIDC' },
              { id: 'cs-hotel-3', tag: 'STATION ROAD', area: 'Station Road, Boisar' }
            ].map(item => (
              <div
                key={item.id}
                className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-3.5 sm:p-4 text-left shadow-xs transition-all relative overflow-hidden"
              >
                <div className="flex flex-col sm:flex-row gap-3.5 sm:gap-5 items-center">
                  {/* Left Thumbnail with ROTATED COMING SOON STAMP */}
                  <div className="relative w-full sm:w-[220px] md:w-[250px] h-[130px] sm:h-[140px] rounded-xl sm:rounded-2xl overflow-hidden bg-slate-900 shrink-0 select-none pointer-events-none">
                    <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 flex flex-col items-center justify-center p-3 text-center">
                      <Building2 className="w-10 h-10 text-slate-700/60 mb-1" />
                      <span className="text-[9.5px] font-bold text-slate-500 uppercase tracking-widest">Boisar Stays</span>
                    </div>

                    {/* Big Bold COMING SOON Overlay */}
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px] flex items-center justify-center z-20 p-2 text-center">
                      <div className="px-3 py-1.5 rounded-lg border-2 border-rose-300 shadow-2xl transform -rotate-6 text-center tracking-wider bg-rose-600 text-white font-black">
                        <span className="text-xs sm:text-sm font-black uppercase block leading-tight drop-shadow-sm">
                          COMING SOON
                        </span>
                        <span className="text-[7.5px] sm:text-[8px] font-extrabold uppercase opacity-90 block mt-0.5 tracking-wider">
                          NOT AVAILABLE YET
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Only Location, Coming Soon & Locked Status */}
                  <div className="flex-1 min-w-0 flex flex-col justify-center py-1 w-full space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                        {item.tag}
                      </span>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200">
                        COMING SOON
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                        Coming Soon
                      </h3>
                      <p className="text-xs font-semibold text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{item.area}</span>
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
                        <span>Private Room</span>
                        <span>•</span>
                        <span>Attached Bath</span>
                      </div>
                      <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Coming Soon</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Results Header */}
            <div className="flex items-center justify-between gap-2 mb-2 px-0.5 text-left">
              <h2 className="text-xs sm:text-sm font-black text-slate-900 whitespace-nowrap">
                {filteredAndSortedHotels.length} {activeTab === 'Hourly' ? 'Hourly ' : activeTab === 'DayNight' ? 'Day & Night Stay ' : activeTab === 'Couple' ? 'Couple Friendly ' : activeTab === 'Luxury' ? 'Luxury ' : activeTab === 'Budget' ? 'Budget ' : ''}Hotels in Boisar
              </h2>
              <span className="text-[10.5px] sm:text-[11px] text-slate-500 font-medium whitespace-nowrap">
                {activeTab === 'Hourly' ? 'Flexible Short Stays · 3h, 6h, 12h' : 'Verified Boisar Stays · Instant Confirmation'}
              </span>
            </div>

            {/* Hotel Cards List */}
            <div className="space-y-4">
              {loadingHotels && hotels.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3 animate-pulse">
                  <div className="w-full h-[260px] rounded-2xl bg-slate-200" />
                  <div className="h-5 w-48 bg-slate-200 rounded-lg" />
                  <div className="h-4 w-64 bg-slate-100 rounded-lg" />
                </div>
              ) : filteredAndSortedHotels.map((hotel, hotelIdx) => {
                const currentImgIdx = cardPhotoIndex[hotel.id] || 0;
                const activePhoto = hotel.gallery[currentImgIdx] || hotel.gallery[0];
                const thumbnails = hotel.gallery.slice(0, 4);

                return (
                  <div 
                    key={hotel.id}
                    onClick={() => {
                      recordHotelClick(hotel.id, 'click');
                      router.push(`/hotels/${hotel.slug}`);
                    }}
                    className={`bg-white rounded-3xl border transition-all p-3.5 sm:p-4 text-left group cursor-pointer ${
                      (hotel as any).isPinnedTop 
                        ? 'border-amber-400 ring-2 ring-amber-400/25 shadow-md hover:shadow-lg' 
                        : 'border-slate-200 hover:border-purple-300 hover:shadow-md'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row gap-4 lg:gap-5 items-stretch">
                      {/* Left: Main Image */}
                      <div 
                        style={{ minWidth: '380px', maxWidth: '420px', height: '270px' }} 
                        className="hidden sm:flex gap-2 shrink-0"
                      >
                        <div className="relative flex-1 h-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 shrink-0 flex items-center justify-center">
                          <img 
                            src={activePhoto} 
                            alt={hotel.name} 
                            loading={hotelIdx < 2 ? "eager" : "lazy"}
                            decoding="async"
                            className="max-w-full max-h-full w-auto h-auto object-contain group-hover:scale-105 transition-transform duration-500" 
                          />

                          <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5 flex-wrap pointer-events-none">
                            {(hotel as any).isPinnedTop && (
                              <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-md">
                                👑 TOP RECOMMENDED
                              </span>
                            )}
                            {hotel.badge && (
                              <span className="bg-slate-900/85 backdrop-blur-xs text-white text-[9.5px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider shadow-md">
                                {hotel.badge.replace(/[♦★⭐⚡]/g, '').trim()}
                              </span>
                            )}
                          </div>

                          <div className="absolute top-2 right-2 z-20 pointer-events-none">
                            <span className="bg-emerald-600/95 backdrop-blur-xs text-white text-[11px] font-black px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-md">
                              <Star className="w-3 h-3 fill-white text-white" />
                              <span>{hotel.rating}</span>
                              <span className="text-emerald-100 font-medium text-[9.5px]">({hotel.reviewsCount})</span>
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handlePrevPhoto(e, hotel.id, hotel.gallery.length)}
                            className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center transition-all z-20 cursor-pointer"
                            title="Previous Photo"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleNextPhoto(e, hotel.id, hotel.gallery.length)}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center transition-all z-20 cursor-pointer"
                            title="Next Photo"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>

                        <div style={{ width: '56px', minWidth: '56px' }} className="flex flex-col gap-1.5 shrink-0 h-full">
                          {thumbnails.map((thumb, tIdx) => (
                            <div
                              key={tIdx}
                              onClick={(e) => handleSelectThumbnail(e, hotel.id, tIdx)}
                              className={`flex-1 rounded-xl overflow-hidden cursor-pointer border-2 transition-all bg-slate-100 relative ${
                                currentImgIdx === tIdx ? 'border-purple-600 ring-2 ring-purple-600/30' : 'border-slate-200 opacity-75 hover:opacity-100'
                              }`}
                            >
                              <img src={thumb} alt="thumb" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Mobile Photo Banner */}
                      <div className="sm:hidden space-y-1.5 w-full">
                        <div className="relative w-full h-[260px] rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 shrink-0 flex items-center justify-center">
                          <img 
                            src={activePhoto} 
                            alt={hotel.name} 
                            loading={hotelIdx < 2 ? "eager" : "lazy"}
                            decoding="async"
                            className="max-w-full max-h-full w-auto h-auto object-contain" 
                          />

                          <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5 flex-wrap pointer-events-none">
                            {(hotel as any).isPinnedTop && (
                              <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-md">
                                👑 TOP RECOMMENDED
                              </span>
                            )}
                            {hotel.badge && (
                              <span className="bg-slate-900/85 backdrop-blur-xs text-white text-[9.5px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider shadow-md">
                                {hotel.badge.replace(/[♦★⭐⚡]/g, '').trim()}
                              </span>
                            )}
                          </div>

                          <div className="absolute top-2 right-2 z-20 pointer-events-none">
                            <span className="bg-emerald-600/95 backdrop-blur-xs text-white text-[11px] font-black px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-md">
                              <Star className="w-3 h-3 fill-white text-white" />
                              <span>{hotel.rating}</span>
                              <span className="text-emerald-100 font-medium text-[9.5px]">({hotel.reviewsCount})</span>
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handlePrevPhoto(e, hotel.id, hotel.gallery.length)}
                            className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center transition-all z-20 cursor-pointer"
                            title="Previous Photo"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleNextPhoto(e, hotel.id, hotel.gallery.length)}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center transition-all z-20 cursor-pointer"
                            title="Next Photo"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5">
                          {thumbnails.map((thumb, tIdx) => (
                            <div
                              key={tIdx}
                              onClick={(e) => handleSelectThumbnail(e, hotel.id, tIdx)}
                              className={`h-11 rounded-lg overflow-hidden cursor-pointer border-2 transition-all bg-slate-100 relative ${
                                currentImgIdx === tIdx ? 'border-purple-600 ring-2 ring-purple-600/30' : 'border-slate-200 opacity-75 hover:opacity-100'
                              }`}
                            >
                              <img src={thumb} alt="thumb" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Right Column: Hotel Details & Hourly Slot Pricing */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between space-y-2 py-0.5">
                        <div className="space-y-1.5">
                          <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-purple-900 transition-colors leading-tight">
                            {hotel.name}
                          </h3>

                          <div className="flex items-center gap-2.5 flex-wrap text-[11px] font-bold text-slate-500">
                            <span className="flex items-center gap-1 text-slate-600">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              <span>{hotel.location}</span>
                            </span>
                            <span>•</span>
                            <span className="text-purple-900 font-extrabold flex items-center gap-1">
                              <Train className="w-3.5 h-3.5 text-purple-700" />
                              <span>{hotel.nearStation ? '3 mins to Station' : '8 mins to Station'}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-4 text-xs font-bold text-slate-700 pt-0.5">
                            <span className="flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-purple-700" /> Couple Friendly
                            </span>
                            <span className="flex items-center gap-1.5">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Accepts Local ID
                            </span>
                          </div>
                        </div>

                        {/* Bottom Row */}
                        <div className="pt-2 border-t border-slate-100 flex items-center gap-2 sm:gap-2.5">
                          {hotel.offersHourly !== false ? (
                            <>
                              <div className="flex-1 bg-slate-50 hover:bg-purple-50 border border-slate-250 hover:border-purple-400 rounded-2xl py-2 px-2.5 text-center transition-all cursor-pointer">
                                <span className="text-sm sm:text-base font-black text-slate-900 block">
                                  ₹{hotel.hourlyRate3h}
                                </span>
                                <span className="text-[9.5px] font-bold text-slate-500 block uppercase tracking-wider">
                                  3 Hrs
                                </span>
                              </div>

                              <div className="flex-1 bg-slate-50 hover:bg-purple-50 border border-slate-250 hover:border-purple-400 rounded-2xl py-2 px-2.5 text-center transition-all cursor-pointer">
                                <span className="text-sm sm:text-base font-black text-slate-900 block">
                                  ₹{hotel.hourlyRate6h}
                                </span>
                                <span className="text-[9.5px] font-bold text-slate-500 block uppercase tracking-wider">
                                  6 Hrs
                                </span>
                              </div>

                              <div className="flex-1 bg-slate-50 hover:bg-purple-50 border border-slate-250 hover:border-purple-400 rounded-2xl py-2 px-2.5 text-center transition-all cursor-pointer">
                                <span className="text-sm sm:text-base font-black text-slate-900 block">
                                  ₹{hotel.hourlyRate12h}
                                </span>
                                <span className="text-[9.5px] font-bold text-slate-500 block uppercase tracking-wider">
                                  12 Hrs
                                </span>
                              </div>
                            </>
                          ) : (
                            <>
                              <div 
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  router.push(`/hotels/${hotel.slug || hotel.id}?stay=day`);
                                }}
                                className="flex-1 bg-slate-50 hover:bg-purple-50 border border-slate-200 hover:border-purple-400 rounded-2xl py-2 px-2.5 text-center transition-all cursor-pointer active:scale-95"
                              >
                                <span className="text-sm sm:text-base font-black text-slate-900 block">
                                  ₹{hotel.dayRate || hotel.hourlyRate12h || Math.max(799, Math.round(hotel.nightRate * 0.75))}
                                </span>
                                <span className="text-[9.5px] font-bold text-slate-500 block uppercase tracking-wider">
                                  ☀️ Day Stay
                                </span>
                              </div>

                              <div 
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  router.push(`/hotels/${hotel.slug || hotel.id}?stay=night`);
                                }}
                                className="flex-1 bg-slate-50 hover:bg-purple-50 border border-slate-200 hover:border-purple-400 rounded-2xl py-2 px-2.5 text-center transition-all cursor-pointer active:scale-95"
                              >
                                <span className="text-sm sm:text-base font-black text-slate-900 block">
                                  ₹{hotel.nightRate}
                                </span>
                                <span className="text-[9.5px] font-bold text-slate-500 block uppercase tracking-wider">
                                  🌙 Night Stay
                                </span>
                              </div>
                            </>
                          )}

                          <div className="flex items-center gap-1.5 pl-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                triggerWhatsApp(
                                  hotel,
                                  hotel.offersHourly !== false ? '3 Hours Stay' : 'Day / Night Stay',
                                  hotel.offersHourly !== false ? hotel.hourlyRate3h : hotel.nightRate
                                );
                              }}
                              className="p-2.5 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl transition-all cursor-pointer shadow-2xs"
                              title="WhatsApp Hotel"
                            >
                              <MessageSquare className="w-4 h-4" />
                            </button>

                            <a
                              href={`tel:${hotel.phone}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                recordHotelClick(hotel.id, 'call');
                              }}
                              className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl transition-all cursor-pointer border border-slate-200"
                              title="Call Reception"
                            >
                              <Phone className="w-4 h-4" />
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Bottom Banner: Add Your Hotel (Slim & Compact) */}
        <div 
          style={{ background: 'linear-gradient(135deg, #180630 0%, #2b0c50 50%, #120424 100%)', color: '#ffffff' }}
          className="rounded-2xl p-3.5 sm:p-4 mt-6 border border-amber-400/30 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-left"
        >
          <div className="space-y-0.5">
            <h3 className="text-xs sm:text-sm font-black text-white">
              Are you a Hotel or Lodge Owner in Boisar?
            </h3>
            <p className="text-[10.5px] text-purple-200">
              List your rooms on Majh Boisar and get instant hourly day-stay &amp; night bookings.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                showToast("Please Sign In or Register first to list your hotel and access your dashboard.", "info", 4000);
                setLoginModalOpen(true);
                return;
              }
              setIsAddHotelOpen(true);
            }}
            className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-4 py-2 rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1 shrink-0 active:scale-95 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-slate-950" />
            <span>Add Your Hotel</span>
          </button>
        </div>


      </div>

      {/* ========================================================
          QUICK BOOKING MODAL
      ======================================================== */}
      {quickBookHotel && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl relative border border-slate-200 p-5 sm:p-6 text-left max-h-[90vh] overflow-y-auto overscroll-contain">
            
            <button 
              onClick={() => { setQuickBookHotel(null); setConfirmedPass(null); }}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {!confirmedPass ? (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                
                {/* Hotel Header */}
                <div className="flex items-center gap-3 border-b border-slate-100 pb-3 pr-8">
                  <img 
                    src={quickBookHotel.gallery[0]} 
                    alt={quickBookHotel.name} 
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" 
                  />
                  <div className="min-w-0">
                    <span className="text-[9px] font-black uppercase text-purple-900 bg-purple-50 px-2 py-0.5 rounded">
                      {quickBookHotel.badge}
                    </span>
                    <h3 className="text-sm font-black text-slate-900 truncate mt-0.5">
                      {quickBookHotel.name}
                    </h3>
                    <p className="text-[10px] text-slate-500 font-bold truncate">📍 {quickBookHotel.location}</p>
                  </div>
                </div>

                {/* Duration Picker */}
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">
                    Select Stay Duration *
                  </label>
                  {quickBookHotel.offersHourly === false || (quickBookHotel.hourlyRate3h === 0 && !quickBookHotel.is3hAvailable) ? (
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'day', label: '☀️ Day Stay (Full Day)', price: quickBookHotel.dayRate || quickBookHotel.hourlyRate12h || quickBookHotel.nightRate },
                        { id: 'night', label: '🌙 Night Stay (Overnight)', price: quickBookHotel.nightRate }
                      ].map(slot => (
                        <button
                          type="button"
                          key={slot.id}
                          onClick={() => setSelectedSlotDuration(slot.id as any)}
                          className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                            selectedSlotDuration === slot.id || (slot.id === 'night' && selectedSlotDuration !== 'day')
                              ? 'bg-purple-900 text-white font-black border-purple-950 shadow-xs'
                              : 'bg-slate-50 text-slate-700 font-bold border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span className="text-xs block font-black">{slot.label}</span>
                          <span className={`text-[11px] block mt-0.5 ${(selectedSlotDuration === slot.id || (slot.id === 'night' && selectedSlotDuration !== 'day')) ? 'text-amber-300' : 'text-purple-900 font-black'}`}>
                            ₹{slot.price}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { id: '3h', label: '3 Hrs', price: quickBookHotel.hourlyRate3h },
                        { id: '6h', label: '6 Hrs', price: quickBookHotel.hourlyRate6h },
                        { id: '12h', label: '12 Hrs', price: quickBookHotel.hourlyRate12h },
                        { id: 'night', label: 'Night', price: quickBookHotel.nightRate }
                      ].map(slot => (
                        <button
                          type="button"
                          key={slot.id}
                          onClick={() => setSelectedSlotDuration(slot.id as any)}
                          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                            selectedSlotDuration === slot.id
                              ? 'bg-purple-900 text-white font-black border-purple-950 shadow-xs'
                              : 'bg-slate-50 text-slate-700 font-bold border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span className="text-xs block font-black">{slot.label}</span>
                          <span className={`text-[10px] block mt-0.5 ${selectedSlotDuration === slot.id ? 'text-amber-300' : 'text-purple-900'}`}>
                            ₹{slot.price}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Date & Time Slot */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Date of Stay *</label>
                    <input
                      type="date"
                      required
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                    />
                  </div>

                  {selectedSlotDuration !== 'night' ? (
                    <div>
                      <HotelTimePicker
                        checkInTime={checkInTime}
                        onChange={setCheckInTime}
                        durationSlot={selectedSlotDuration as any}
                        label="What Time ?"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Overnight Check-in</label>
                      <div className="w-full bg-slate-50 border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800">
                        Check-in 12:00 PM · Next Day 11:00 AM
                      </div>
                    </div>
                  )}
                </div>

                {/* Guest Details */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Your Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Enter full name"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Mobile Number *</label>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        placeholder="10-digit phone"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value.replace(/\D/g, ''))}
                        className="w-full bg-slate-50 border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Govt ID Proof to Carry *</label>
                    <select
                      value={idProof}
                      onChange={(e) => setIdProof(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600 cursor-pointer"
                    >
                      <option value="Aadhaar Card (Local / Outstation Accepted)">Aadhaar Card (Local / Outstation Accepted)</option>
                      <option value="Driving License">Driving License</option>
                      <option value="Passport">Passport</option>
                      <option value="Voter ID Card">Voter ID Card</option>
                    </select>
                  </div>
                </div>

                {/* Payment Method Selection */}
                <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[10px] font-black text-slate-600 uppercase tracking-wider">
                      Payment Mode *
                    </label>
                    {(quickBookHotel as any).isPayAtHotelAvailable === false && (
                      <span className="text-[9px] font-black text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                        ⚠️ Pay at Hotel Disabled by Hotelier
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Pay at Hotel */}
                    <div
                      onClick={() => {
                        if ((quickBookHotel as any).isPayAtHotelAvailable !== false) {
                          setPaymentMode('Pay at Hotel');
                        }
                      }}
                      className={`p-2.5 rounded-xl border-2 transition-all flex flex-col justify-between ${
                        (quickBookHotel as any).isPayAtHotelAvailable === false
                          ? 'opacity-40 cursor-not-allowed bg-slate-100 border-slate-200'
                          : paymentMode === 'Pay at Hotel'
                          ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/20 cursor-pointer'
                          : 'border-slate-200 hover:border-slate-300 bg-white cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1">
                          <span>🏨</span> Pay at Hotel
                        </span>
                        <span className="text-[8.5px] font-black bg-emerald-100 text-emerald-800 px-1 py-0.2 rounded">
                          0 Advance
                        </span>
                      </div>
                      <p className="text-[9.5px] text-slate-500 font-medium">
                        Reserve now, pay at check-in desk
                      </p>
                    </div>

                    {/* Pay Online */}
                    <div
                      onClick={() => setPaymentMode('Online')}
                      className={`p-2.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                        paymentMode === 'Online'
                          ? 'border-purple-900 bg-purple-50/80 ring-2 ring-purple-900/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-black text-slate-900 flex items-center gap-1">
                          <span>💳</span> Online / UPI
                        </span>
                        <span className="text-[8.5px] font-black bg-purple-100 text-purple-900 px-1 py-0.2 rounded">
                          Confirmed
                        </span>
                      </div>
                      <p className="text-[9.5px] text-slate-500 font-medium">
                        Instant advance via UPI/GPay
                      </p>
                    </div>
                  </div>
                </div>

                {/* Price Bar & Buttons */}
                <div className="bg-gradient-to-r from-purple-950 to-indigo-950 text-white rounded-2xl p-4 flex items-center justify-between shadow-md">
                  <div>
                    <span className="text-[10px] text-amber-300 font-black uppercase tracking-widest block">
                      {paymentMode === 'Pay at Hotel' && (quickBookHotel as any).isPayAtHotelAvailable !== false ? 'Total Payable at Desk' : 'Pay Online Now'}
                    </span>
                    <span className="text-xl font-black text-white">
                      ₹{selectedSlotDuration === '3h' ? quickBookHotel.hourlyRate3h
                        : selectedSlotDuration === '6h' ? quickBookHotel.hourlyRate6h
                        : selectedSlotDuration === '12h' ? quickBookHotel.hourlyRate12h
                        : selectedSlotDuration === 'day' ? (quickBookHotel.dayRate || quickBookHotel.hourlyRate12h || quickBookHotel.nightRate)
                        : quickBookHotel.nightRate}
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer uppercase tracking-wider active:scale-95"
                  >
                    {paymentMode === 'Pay at Hotel' && (quickBookHotel as any).isPayAtHotelAvailable !== false
                      ? 'Reserve Room (Pay at Hotel)'
                      : 'Pay Online & Confirm'}
                  </button>
                </div>

              </form>
            ) : (
              <div className="space-y-4 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {confirmedPass.paymentMode === 'Pay at Hotel' ? 'Room Reserved (Pay at Hotel)' : 'Booking Confirmed!'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Show this pass at reception upon arrival.</p>
                </div>

                <div 
                  style={{ background: 'linear-gradient(145deg, #140526 0%, #250a48 50%, #10031f 100%)', color: '#ffffff' }}
                  className="rounded-2xl p-4 text-left space-y-2.5 border border-purple-700/60 shadow-xl text-white"
                >
                  <div className="flex justify-between items-center border-b border-purple-800/80 pb-2.5">
                    <div>
                      <span className="text-[9px] text-amber-300 font-extrabold uppercase tracking-widest block">BOOKING REFERENCE</span>
                      <strong className="text-sm font-mono text-white font-black">{confirmedPass.id}</strong>
                    </div>
                    <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      {confirmedPass.paymentMode === 'Pay at Hotel' ? '✓ Reserved' : '✓ Confirmed'}
                    </span>
                  </div>

                  <div className="text-xs space-y-2 pt-1 font-medium">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-purple-200/90 font-semibold shrink-0">🏨 Hotel:</span>
                      <span className="text-white font-black text-right">{confirmedPass.hotelName}</span>
                    </div>
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-purple-200/90 font-semibold shrink-0">⏰ Stay Slot:</span>
                      <span className="text-amber-300 font-black text-right">{confirmedPass.timeSlot || confirmedPass.stayType}</span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-purple-200/90 font-semibold shrink-0">📅 Date:</span>
                      <span className="text-white font-bold">{confirmedPass.date}</span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-purple-200/90 font-semibold shrink-0">👤 Guest:</span>
                      <span className="text-white font-bold">{confirmedPass.guestName} ({confirmedPass.guestPhone})</span>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-purple-200/90 font-semibold shrink-0">💳 Mode:</span>
                      <span className="text-emerald-300 font-black">{confirmedPass.paymentMode === 'Pay at Hotel' ? '🏨 Pay at Hotel Desk' : '💳 Paid Online / UPI'}</span>
                    </div>
                    <div className="flex justify-between items-center gap-2 pt-2 border-t border-purple-800/60">
                      <span className="text-emerald-300 font-bold text-xs">
                        {confirmedPass.paymentMode === 'Pay at Hotel' ? '💰 Payable at Desk:' : '💰 Total Paid:'}
                      </span>
                      <span className="text-lg font-black text-amber-300">₹{confirmedPass.totalAmount}</span>
                    </div>
                  </div>
                </div>

                <a
                  href={`https://wa.me/${quickBookHotel.whatsapp}?text=${encodeURIComponent(
                    `Hello ${quickBookHotel.name},\nI have booked a room on Majh Boisar.\n\n📋 Ref: ${confirmedPass.id}\n👤 Guest: ${confirmedPass.guestName}\n📱 Phone: ${confirmedPass.guestPhone}\n⏰ Stay: ${confirmedPass.stayType}\n💳 Payment Mode: ${confirmedPass.paymentMode || 'Pay at Hotel'}\n💰 Amount: ₹${confirmedPass.totalAmount}\n\nPlease keep room ready.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white font-black text-xs py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Send Pass to Hotel WhatsApp</span>
                </a>

                <button
                  onClick={() => { setQuickBookHotel(null); setConfirmedPass(null); }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  Done &amp; Close
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* ========================================================
          ADD HOTEL MODAL (FOR LOCAL HOTELIERS - MULTI-ROOM & GALLERY)
      ======================================================== */}
      {isAddHotelOpen && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl relative border border-purple-200/80 p-5 sm:p-6 text-left max-h-[92vh] overflow-y-auto space-y-4 overscroll-contain">
            
            <button 
              onClick={() => setIsAddHotelOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 pr-8">
              <Building2 className="w-6 h-6 text-amber-500 shrink-0" />
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 uppercase tracking-wider">List Your Hotel on Majh Boisar</h3>
                <p className="text-[11px] text-slate-500 font-bold">Add rooms, hourly tariffs, gallery photos &amp; reach thousands of Boisar visitors</p>
              </div>
            </div>

            <form 
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newHotelForm.name || !newHotelForm.phone) {
                  alert('Please enter Hotel Name and Reception Phone Number.');
                  return;
                }

                const gallery = uploadedGalleryPhotos.length > 0 ? uploadedGalleryPhotos : PRESET_HOTEL_PHOTOS;

                const lowest3h = offersHourly ? Math.min(Number(newHotelNonAc3h) || 499, Number(newHotelAc3h) || 699) : 0;
                const lowest6h = offersHourly ? Math.min(Number(newHotelNonAc6h) || 799, Number(newHotelAc6h) || 1099) : 0;
                const lowest12h = offersHourly ? Math.min(Number(newHotelNonAc12h) || 1199, Number(newHotelAc12h) || 1599) : 0;
                const lowestDay = Math.min(Number(newHotelNonAcDay) || 999, Number(newHotelAcDay) || 1499);
                const lowestNight = Math.min(Number(newHotelNonAcNight) || 1399, Number(newHotelAcNight) || 1899);

                const newHotelItem: HotelItem = {
                  id: `hotel-${Date.now()}`,
                  slug: newHotelForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                  name: newHotelForm.name,
                  tagline: newHotelForm.tagline || (offersHourly ? 'Verified Couple & Hourly Day-Stay Hotel in Boisar' : 'Verified Day & Night Comfort Stay Hotel in Boisar'),
                  category: newHotelForm.category as any,
                  badge: `♦ ${newHotelForm.category.toUpperCase()}`,
                  offerBadge: 'Special Offer on Majh Boisar',
                  suitabilityTag: '💼 Business & Couple Friendly Stay',
                  location: newHotelForm.location || 'Boisar, Palghar',
                  address: newHotelForm.address || newHotelForm.location || 'Boisar West, Palghar',
                  landmark: newHotelForm.location,
                  phone: newHotelForm.phone,
                  whatsapp: newHotelForm.whatsapp || newHotelForm.phone,
                  rating: 4.6,
                  reviewsCount: 1,
                  hourlyRate3h: lowest3h,
                  hourlyRate6h: lowest6h,
                  hourlyRate12h: lowest12h,
                  dayRate: lowestDay,
                  nightRate: lowestNight,
                  offersHourly: offersHourly,
                  is3hAvailable: offersHourly,
                  is6hAvailable: offersHourly,
                  is12hAvailable: offersHourly,
                  isDayAvailable: true,
                  isNightAvailable: true,
                  isCoupleFriendly: newHotelForm.isCoupleFriendly,
                  acceptsLocalId: newHotelForm.acceptsLocalId,
                  nearStation: newHotelForm.nearStation || newHotelForm.location.toLowerCase().includes('station'),
                  nearMidc: newHotelForm.nearMidc || newHotelForm.location.toLowerCase().includes('midc') || newHotelForm.location.toLowerCase().includes('salwad'),
                  stationDistance: newHotelForm.stationDistance || '3 mins to Boisar Station',
                  midcDistance: newHotelForm.midcDistance || '5 mins to Tarapur MIDC',
                  gallery: gallery,
                  amenities: newHotelForm.amenitiesList.map(a => {
                    const norm = normalizeHotelAmenity(a);
                    return {
                      name: norm,
                      icon: norm === 'Wi-Fi' ? 'Wifi' :
                            norm === 'AC' ? 'AirVent' :
                            norm === 'Parking' ? 'Car' :
                            norm === 'TV' ? 'Tv' :
                            norm === 'Hot Water' ? 'Droplets' :
                            norm === 'Clean Linens' ? 'Bed' :
                            norm === 'Power Backup' ? 'Zap' :
                            norm === 'Elevator / Lift' ? 'Building' :
                            norm === 'Room Service' ? 'Coffee' :
                            norm === 'CCTV Security' ? 'Shield' :
                            norm === 'Swimming Pool' ? 'Waves' :
                            norm === 'Restaurant' ? 'Utensils' : 'Sparkles'
                    };
                  }),
                  description: newHotelForm.description || 'Verified local hotel listed on Majh Boisar directory offering air-conditioned rooms, swift check-ins, complete privacy, and comfortable stays.',
                  dayStayTimingWindow: newHotelForm.dayStayTimingWindow || '09:00 AM – 07:00 PM',
                  nightStayCheckIn: newHotelForm.nightStayCheckIn || '12:00 PM',
                  nightStayCheckOut: newHotelForm.nightStayCheckOut || '11:00 AM',
                  houseRulesTag: newHotelForm.houseRulesTag || 'Easy 2-Min Check-in',
                  rules: deduplicateRules(newHotelForm.rulesList),
                  rooms: (() => {
                    const rList: any[] = [
                      {
                        id: 'r_ac',
                        name: 'Deluxe AC Room',
                        type: 'Deluxe AC',
                        bedType: '1 King Bed',
                        maxGuests: 2,
                        size: '240 sq.ft',
                        hourly3h: offersHourly ? (Number(newHotelAc3h) || 699) : 0,
                        hourly6h: offersHourly ? (Number(newHotelAc6h) || 1099) : 0,
                        hourly12h: offersHourly ? (Number(newHotelAc12h) || 1599) : 0,
                        dayRate: Number(newHotelAcDay) || 1499,
                        nightRate: Number(newHotelAcNight) || 1899,
                        image: gallery[0] || '',
                        amenities: ['AC', 'King Bed', 'Free WiFi', 'Hot Shower', 'Clean Bedding']
                      },
                      {
                        id: 'r_non_ac',
                        name: 'Standard Non-AC Room',
                        type: 'Standard Non-AC',
                        bedType: '1 Queen Bed',
                        maxGuests: 2,
                        size: '220 sq.ft',
                        hourly3h: offersHourly ? (Number(newHotelNonAc3h) || 499) : 0,
                        hourly6h: offersHourly ? (Number(newHotelNonAc6h) || 799) : 0,
                        hourly12h: offersHourly ? (Number(newHotelNonAc12h) || 1199) : 0,
                        dayRate: Number(newHotelNonAcDay) || 999,
                        nightRate: Number(newHotelNonAcNight) || 1399,
                        image: gallery[1] || gallery[0] || '',
                        amenities: ['Fan Ventilated', 'Queen Bed', 'Free WiFi', 'Clean Bedding']
                      }
                    ];

                    if (hasDormitory || newHotelForm.category === 'Dormitory') {
                      rList.push({
                        id: 'r_dorm',
                        name: `${newHotelDormIsAc ? 'AC' : 'Non-AC'} Dormitory Bed (Per Bed / Person)`,
                        type: 'Dormitory Bed',
                        bedType: '1 Single Bed / Bunk Bed (Per Person)',
                        maxGuests: 1,
                        isDormitory: true,
                        priceUnit: 'per bed / person',
                        size: 'Shared Dormitory',
                        totalBeds: Number(newHotelDormBeds) || 8,
                        hourly3h: offersHourly ? (Number(newHotelDorm3h) || 149) : 0,
                        hourly6h: offersHourly ? (Number(newHotelDorm6h) || 249) : 0,
                        hourly12h: offersHourly ? (Number(newHotelDorm12h) || 349) : 0,
                        dayRate: Number(newHotelDormDay) || 299,
                        nightRate: Number(newHotelDormNight) || 399,
                        image: gallery[2] || gallery[0] || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
                        amenities: [newHotelDormIsAc ? 'AC Dormitory' : 'Air Cooled', 'Personal Bed Light', 'Charging Point', 'Locker Storage', 'Shared Clean Washroom', 'Free Wi-Fi']
                      });
                    }

                    if (hasLuxurySuite || newHotelForm.category === 'Luxury' || newHotelForm.category === 'Luxury Suite') {
                      rList.push({
                        id: 'r_luxury_suite',
                        name: 'Luxury Executive Suite / Villa',
                        type: 'Luxury Suite',
                        bedType: '1 King Bed + Lounge Sofa',
                        maxGuests: 4,
                        size: '420 sq.ft',
                        hourly3h: offersHourly ? 1199 : 0,
                        hourly6h: offersHourly ? 1799 : 0,
                        hourly12h: offersHourly ? 2299 : 0,
                        dayRate: Number(newHotelLuxDay) || 2199,
                        nightRate: Number(newHotelLuxNight) || 2999,
                        image: gallery[3] || gallery[0] || 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
                        amenities: ['AC', 'King Size Bed', 'Smart TV', 'Balcony View', 'Bathtub / Jacuzzi', 'Free High-speed Wi-Fi']
                      });
                    }

                    return rList;
                  })(),
                  reviews: [],
                  viewsCount: 1,
                  clicksCount: 0,
                  bookingsCount: 0,
                  status: 'Active',
                  verified: true,
                  partnerPlan: partnerPlan === 'pro_499' ? 'Pro Featured (₹499/mo)' : 'Starter Partner (₹149/mo)',
                  submittedAt: new Date().toISOString()
                } as any;

                try {
                  // 1. Save to central PostgreSQL DB live
                  const dbRes = await fetch('/api/hotels', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      name: newHotelItem.name,
                      tagline: newHotelItem.tagline,
                      category: newHotelItem.category,
                      location: newHotelItem.location,
                      address: newHotelItem.address,
                      landmark: newHotelItem.landmark,
                      phone: newHotelItem.phone,
                      whatsapp: newHotelItem.whatsapp,
                      hourlyRate3h: newHotelItem.hourlyRate3h,
                      hourlyRate6h: newHotelItem.hourlyRate6h,
                      hourlyRate12h: newHotelItem.hourlyRate12h,
                      nightRate: newHotelItem.nightRate,
                      is3hAvailable: newHotelItem.is3hAvailable,
                      is6hAvailable: newHotelItem.is6hAvailable,
                      is12hAvailable: newHotelItem.is12hAvailable,
                      isNightAvailable: newHotelItem.isNightAvailable,
                      isCoupleFriendly: newHotelItem.isCoupleFriendly,
                      acceptsLocalId: newHotelItem.acceptsLocalId,
                      nearStation: newHotelItem.nearStation,
                      nearMidc: newHotelItem.nearMidc,
                      gallery: newHotelItem.gallery,
                      amenities: newHotelItem.amenities,
                      description: newHotelItem.description,
                      rules: newHotelItem.rules,
                      rooms: newHotelItem.rooms,
                      createdBy: loggedInUser?.phone || newHotelItem.phone
                    })
                  });

                  if (dbRes.ok) {
                    const dbData = await dbRes.json();
                    if (dbData.hotel?.id) {
                      newHotelItem.id = String(dbData.hotel.id);
                    }
                  }

                  // 2. Also keep cache in local storage for instant offline resilience
                  const saved = JSON.parse(localStorage.getItem('majh_boisar_custom_hotels_v2') || '[]');
                  localStorage.setItem('majh_boisar_custom_hotels_v2', JSON.stringify([newHotelItem, ...saved]));

                  const savedUser = JSON.parse(localStorage.getItem('majh_boisar_user_hotels') || '[]');
                  localStorage.setItem('majh_boisar_user_hotels', JSON.stringify([newHotelItem, ...savedUser]));

                  if (typeof window !== 'undefined') {
                    localStorage.setItem(`majh_boisar_hotel_day_stay_timing_${newHotelItem.slug}`, newHotelItem.dayStayTimingWindow || '09:00 AM – 07:00 PM');
                    localStorage.setItem(`majh_boisar_hotel_night_checkin_${newHotelItem.slug}`, newHotelItem.nightStayCheckIn || '12:00 PM');
                    localStorage.setItem(`majh_boisar_hotel_night_checkout_${newHotelItem.slug}`, newHotelItem.nightStayCheckOut || '11:00 AM');
                    localStorage.setItem(`majh_boisar_hotel_rules_${newHotelItem.slug}`, JSON.stringify(newHotelItem.rules || []));
                    localStorage.setItem(`majh_boisar_hotel_rules_tag_${newHotelItem.slug}`, newHotelItem.houseRulesTag || 'Easy 2-Min Check-in');
                    localStorage.setItem(`majh_boisar_hotel_hourly_${newHotelItem.slug}`, String(offersHourly));
                    localStorage.setItem(`majh_boisar_hotel_gallery_${newHotelItem.slug}`, JSON.stringify(gallery));
                    localStorage.setItem(`majh_boisar_hotel_gallery_${newHotelItem.id}`, JSON.stringify(gallery));
                    localStorage.setItem(`majh_boisar_hotel_rooms_${newHotelItem.slug}`, JSON.stringify(newHotelItem.rooms || []));
                    localStorage.setItem(`majh_boisar_hotel_rooms_${newHotelItem.id}`, JSON.stringify(newHotelItem.rooms || []));

                    window.dispatchEvent(new Event('storage'));
                    window.dispatchEvent(new Event('majh_boisar_hotel_updated'));
                    window.dispatchEvent(new CustomEvent('boisar_hotel_created', { detail: newHotelItem }));
                  }

                  await fetchLiveHotels();
                } catch (e) {
                  console.error('[Hotel Add Live DB Error]:', e);
                }

                alert(`🎉 Congratulations!\n\n"${newHotelItem.name}" is now LIVE on Majh Boisar Directory!\n\nAll room tariffs, dormitory beds, and contact details are publicly visible.`);
                setIsAddHotelOpen(false);
              }}
              className="space-y-4 text-xs"
            >
              {/* SECTION 1: HOTEL BASICS */}
              <div className="space-y-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200">
                <span className="text-[10px] font-black text-purple-900 uppercase tracking-wider block">
                  1. Hotel Basic &amp; Contact Information
                </span>

                <div>
                  <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">Hotel Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Hotel Grand Boisar / Sea View Resort"
                    value={newHotelForm.name}
                    onChange={(e) => setNewHotelForm({ ...newHotelForm, name: e.target.value })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">Category</label>
                    <select
                      value={newHotelForm.category}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, category: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600 cursor-pointer"
                    >
                      <option value="Executive">Executive / 3-Star</option>
                      <option value="Luxury">Luxury Resort</option>
                      <option value="Luxury Suite">Luxury Suite &amp; Villa</option>
                      <option value="Boutique">Boutique Residency</option>
                      <option value="Budget">Budget Lodge</option>
                      <option value="Residency">Station Residency</option>
                      <option value="Dormitory">Dormitory / Hostel (Per Bed / Person)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">Area in Boisar *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ostwal Empire / Salwad / Station Road"
                      value={newHotelForm.location}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, location: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">Full Address &amp; Landmark</label>
                  <input
                    type="text"
                    placeholder="e.g. Near Reliance Trends, Ostwal Empire Main Avenue, Boisar West"
                    value={newHotelForm.address}
                    onChange={(e) => setNewHotelForm({ ...newHotelForm, address: e.target.value })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">Reception Phone Number *</label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="10-digit mobile number"
                      value={newHotelForm.phone}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, phone: e.target.value.replace(/\D/g, '') })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">WhatsApp Booking Number</label>
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="WhatsApp number"
                      value={newHotelForm.whatsapp}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, whatsapp: e.target.value.replace(/\D/g, '') })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: TAGLINE & NEARBY DISTANCES (NO BLOATED DESCRIPTION) */}
              <div className="space-y-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200">
                <span className="text-[10px] font-black text-purple-900 uppercase tracking-wider block">
                  2. Tagline &amp; Nearby Distances
                </span>

                <div>
                  <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">Catchy Tagline / Headline</label>
                  <input
                    type="text"
                    placeholder="e.g. Luxury Comfort Stay & Flexible Hourly Day-Rest in Boisar"
                    value={newHotelForm.tagline}
                    onChange={(e) => setNewHotelForm({ ...newHotelForm, tagline: e.target.value })}
                    className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">Distance to Boisar Railway Station</label>
                    <input
                      type="text"
                      placeholder="e.g. 3 mins to Boisar Station"
                      value={newHotelForm.stationDistance}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, stationDistance: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">Distance to Tarapur MIDC</label>
                    <input
                      type="text"
                      placeholder="e.g. 5 mins to Tarapur MIDC"
                      value={newHotelForm.midcDistance}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, midcDistance: e.target.value })}
                      className="w-full bg-white border border-slate-250 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-purple-600"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3: PHOTO GALLERY (REAL PHOTO UPLOAD DROPZONE) */}
              <div className="space-y-3 bg-purple-50/40 p-4 rounded-2xl border border-purple-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-purple-900 uppercase tracking-wider block">
                    3. Hotel Photo Gallery ({uploadedGalleryPhotos.length} Photos)
                  </span>
                  <span className="text-[10px] text-slate-500 font-semibold">JPG, PNG supported</span>
                </div>

                {/* Upload Dropzone Box */}
                <label className="border-2 border-dashed border-purple-300 hover:border-purple-600 bg-white rounded-2xl p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all text-center group">
                  <div className="w-10 h-10 rounded-full bg-purple-100 group-hover:bg-purple-900 text-purple-900 group-hover:text-white flex items-center justify-center transition-colors">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-purple-950 block">+ Click to Choose &amp; Upload Hotel Photos</span>
                    <span className="text-[10px] text-slate-500 font-medium">Select photos of rooms, building exterior, reception desk</span>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                {/* Paste Photo URL Input */}
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="url"
                    value={newRegisterPhotoUrl}
                    onChange={(e) => setNewRegisterPhotoUrl(e.target.value)}
                    placeholder="Or paste image URL (e.g. https://images.unsplash.com/...)"
                    className="flex-1 bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddRegisterPhotoUrl();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddRegisterPhotoUrl}
                    className="bg-purple-900 hover:bg-purple-800 text-white font-bold text-xs px-4 py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0 shadow-xs active:scale-95"
                  >
                    <span>+ Add Photo URL</span>
                  </button>
                </div>

                {/* Uploaded Photos Grid Preview */}
                {uploadedGalleryPhotos.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Uploaded Photos Preview:</span>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {uploadedGalleryPhotos.map((photoUrl, idx) => (
                        <div key={idx} className="relative h-20 rounded-xl overflow-hidden border border-purple-300 group shadow-2xs">
                          <img src={photoUrl} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleRemoveUploadedPhoto(idx)}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black flex items-center justify-center cursor-pointer shadow-sm transition-transform active:scale-95"
                            title="Remove photo"
                          >
                            ✕
                          </button>
                          <span className="absolute bottom-1 left-1 bg-slate-950/70 text-white text-[8.5px] font-bold px-1.5 py-0.2 rounded">
                            Photo {idx + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* SECTION 4: AC & NON-AC ROOM TARIFFS */}
              <div className="space-y-3 bg-purple-50/40 p-4 rounded-2xl border border-purple-200">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black text-purple-950 uppercase tracking-wider block">
                      4. Configure AC &amp; Non-AC Room Tariffs
                    </span>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Set pricing for your rooms. (Room numbers are allotted at your front desk upon arrival)
                    </p>
                  </div>
                </div>

                {/* ⏱️ Hourly Booking Question Toggle */}
                <div className="bg-white border border-purple-200 p-3.5 rounded-2xl flex items-center justify-between gap-3 shadow-2xs">
                  <div>
                    <span className="text-xs font-black text-purple-950 flex items-center gap-1.5">
                      <span>⏱️</span> Do you offer Hourly Booking (3h / 6h / 12h)?
                    </span>
                    <p className="text-[10px] text-slate-500 font-medium">
                      {offersHourly 
                        ? 'Hourly booking is ON. Guests can book 3h, 6h, 12h, Full Day or Overnight stays.' 
                        : 'Hourly booking is OFF. Only Day Stay & Night Stay rates will be offered to guests.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOffersHourly(!offersHourly)}
                    className={`px-3.5 py-1.5 rounded-xl font-black text-xs transition-all cursor-pointer shadow-xs shrink-0 ${
                      offersHourly
                        ? 'bg-purple-900 text-white shadow-md'
                        : 'bg-slate-100 text-slate-700 border border-slate-300'
                    }`}
                  >
                    {offersHourly ? '✓ YES (Hourly Stays)' : 'NO (Day & Night Only)'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* ❄️ AC Room Tariff Box */}
                  <div className="bg-white border-2 border-purple-300/80 rounded-2xl p-3.5 space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-purple-100 pb-1.5">
                      <span className="text-xs font-black text-purple-950 flex items-center gap-1.5">
                        <span>❄️</span> AC Room Tariff
                      </span>
                      <span className="text-[9px] bg-purple-900 text-white px-2 py-0.5 rounded-full font-black uppercase">
                        Air Conditioned
                      </span>
                    </div>

                    {offersHourly ? (
                      <div className="grid grid-cols-5 gap-1">
                        <div>
                          <label className="block text-[8px] font-black text-purple-900 text-center uppercase">3h (₹)</label>
                          <input
                            type="number"
                            required
                            value={newHotelAc3h}
                            onChange={(e) => setNewHotelAc3h(e.target.value)}
                            className="w-full bg-purple-50/70 border border-purple-200 rounded-lg px-1 py-1 text-xs font-black text-purple-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-purple-900 text-center uppercase">6h (₹)</label>
                          <input
                            type="number"
                            required
                            value={newHotelAc6h}
                            onChange={(e) => setNewHotelAc6h(e.target.value)}
                            className="w-full bg-purple-50/70 border border-purple-200 rounded-lg px-1 py-1 text-xs font-black text-purple-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-purple-900 text-center uppercase">12h (₹)</label>
                          <input
                            type="number"
                            required
                            value={newHotelAc12h}
                            onChange={(e) => setNewHotelAc12h(e.target.value)}
                            className="w-full bg-purple-50/70 border border-purple-200 rounded-lg px-1 py-1 text-xs font-black text-purple-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-emerald-800 text-center uppercase">Day (₹)</label>
                          <input
                            type="number"
                            required
                            value={newHotelAcDay}
                            onChange={(e) => setNewHotelAcDay(e.target.value)}
                            className="w-full bg-emerald-50/80 border border-emerald-300 rounded-lg px-1 py-1 text-xs font-black text-emerald-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-amber-800 text-center uppercase">Night (₹)</label>
                          <input
                            type="number"
                            required
                            value={newHotelAcNight}
                            onChange={(e) => setNewHotelAcNight(e.target.value)}
                            className="w-full bg-amber-50/80 border border-amber-300 rounded-lg px-1 py-1 text-xs font-black text-amber-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[8px] font-black text-emerald-800 text-center uppercase">☀️ Day Stay Rate (₹)</label>
                          <input
                            type="number"
                            value={newHotelAcDay}
                            onChange={(e) => setNewHotelAcDay(e.target.value)}
                            placeholder="e.g. 1499"
                            className="w-full bg-emerald-50/80 border border-emerald-300 rounded-lg px-2 py-1.5 text-xs font-black text-emerald-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-amber-800 text-center uppercase">🌙 Night Stay Rate (₹)</label>
                          <input
                            type="number"
                            value={newHotelAcNight}
                            onChange={(e) => setNewHotelAcNight(e.target.value)}
                            placeholder="e.g. 1899"
                            className="w-full bg-amber-50/80 border border-amber-300 rounded-lg px-2 py-1.5 text-xs font-black text-amber-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 🌀 Non-AC Room Tariff Box */}
                  <div className="bg-white border-2 border-slate-300/80 rounded-2xl p-3.5 space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                      <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                        <span>🌀</span> Non-AC Room Tariff
                      </span>
                      <span className="text-[9px] bg-slate-700 text-white px-2 py-0.5 rounded-full font-black uppercase">
                        Budget / Fan
                      </span>
                    </div>

                    {offersHourly ? (
                      <div className="grid grid-cols-5 gap-1">
                        <div>
                          <label className="block text-[8px] font-black text-slate-600 text-center uppercase">3h (₹)</label>
                          <input
                            type="number"
                            value={newHotelNonAc3h}
                            onChange={(e) => setNewHotelNonAc3h(e.target.value)}
                            placeholder="499"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-1 py-1 text-xs font-black text-slate-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-slate-600 text-center uppercase">6h (₹)</label>
                          <input
                            type="number"
                            value={newHotelNonAc6h}
                            onChange={(e) => setNewHotelNonAc6h(e.target.value)}
                            placeholder="799"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-1 py-1 text-xs font-black text-slate-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-slate-600 text-center uppercase">12h (₹)</label>
                          <input
                            type="number"
                            value={newHotelNonAc12h}
                            onChange={(e) => setNewHotelNonAc12h(e.target.value)}
                            placeholder="1199"
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-1 py-1 text-xs font-black text-slate-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-emerald-800 text-center uppercase">Day (₹)</label>
                          <input
                            type="number"
                            value={newHotelNonAcDay}
                            onChange={(e) => setNewHotelNonAcDay(e.target.value)}
                            placeholder="999"
                            className="w-full bg-emerald-50/80 border border-emerald-300 rounded-lg px-1 py-1 text-xs font-black text-emerald-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-amber-800 text-center uppercase">Night (₹)</label>
                          <input
                            type="number"
                            value={newHotelNonAcNight}
                            onChange={(e) => setNewHotelNonAcNight(e.target.value)}
                            placeholder="1399"
                            className="w-full bg-amber-50/80 border border-amber-300 rounded-lg px-1 py-1 text-xs font-black text-amber-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[8px] font-black text-emerald-800 text-center uppercase">☀️ Day Stay Rate (₹)</label>
                          <input
                            type="number"
                            value={newHotelNonAcDay}
                            onChange={(e) => setNewHotelNonAcDay(e.target.value)}
                            placeholder="e.g. 999"
                            className="w-full bg-emerald-50/80 border border-emerald-300 rounded-lg px-2 py-1.5 text-xs font-black text-emerald-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-amber-800 text-center uppercase">🌙 Night Stay Rate (₹)</label>
                          <input
                            type="number"
                            value={newHotelNonAcNight}
                            onChange={(e) => setNewHotelNonAcNight(e.target.value)}
                            placeholder="e.g. 1399"
                            className="w-full bg-amber-50/80 border border-amber-300 rounded-lg px-2 py-1.5 text-xs font-black text-amber-900 text-center outline-none focus:border-purple-600 shadow-2xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 🛏️ DORMITORY ROOM TARIFF BOX (PER BED / PER PERSON) */}
                  <div className={`border-2 rounded-2xl p-3.5 space-y-2.5 transition-all shadow-2xs ${hasDormitory || newHotelForm.category === 'Dormitory' ? 'bg-amber-50/50 border-amber-300 ring-2 ring-amber-400/20' : 'bg-slate-50/60 border-slate-200'}`}>
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                      <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                        <span>🛏️</span> Dormitory Tariff (Per Bed)
                      </span>
                      <label className="flex items-center gap-1.5 cursor-pointer bg-white px-2.5 py-1 rounded-xl border border-slate-200 shadow-2xs hover:bg-amber-50">
                        <input
                          type="checkbox"
                          checked={hasDormitory || newHotelForm.category === 'Dormitory'}
                          onChange={(e) => setHasDormitory(e.target.checked)}
                          className="w-3.5 h-3.5 accent-amber-600 rounded cursor-pointer"
                        />
                        <span className="text-[10px] font-black text-slate-700">Has Dormitory</span>
                      </label>
                    </div>

                    {(hasDormitory || newHotelForm.category === 'Dormitory') && (
                      <div className="space-y-2.5 animate-in fade-in duration-200">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[8px] font-black text-slate-600 uppercase mb-1">Dormitory Type</label>
                            <div className="grid grid-cols-2 gap-1 bg-white p-0.5 rounded-lg border border-slate-300">
                              <button
                                type="button"
                                onClick={() => setNewHotelDormIsAc(true)}
                                className={`py-1 text-xs font-black rounded-md transition-all ${newHotelDormIsAc ? 'bg-purple-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                              >
                                ❄️ AC
                              </button>
                              <button
                                type="button"
                                onClick={() => setNewHotelDormIsAc(false)}
                                className={`py-1 text-xs font-black rounded-md transition-all ${!newHotelDormIsAc ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                              >
                                🌀 Non-AC
                              </button>
                            </div>
                          </div>
                          <div>
                            <label className="block text-[8px] font-black text-slate-600 uppercase mb-1">Total Beds</label>
                            <input
                              type="number"
                              min="1"
                              value={newHotelDormBeds}
                              onChange={(e) => setNewHotelDormBeds(e.target.value)}
                              placeholder="e.g. 8"
                              className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 outline-none focus:border-amber-600 h-[29px]"
                            />
                          </div>
                        </div>

                        {offersHourly ? (
                          <div className="grid grid-cols-5 gap-1">
                            <div>
                              <label className="block text-[8px] font-black text-slate-600 text-center uppercase">3h / Bed</label>
                              <input
                                type="number"
                                value={newHotelDorm3h}
                                onChange={(e) => setNewHotelDorm3h(e.target.value)}
                                placeholder="149"
                                className="w-full bg-white border border-amber-300 rounded-lg px-1 py-1 text-xs font-black text-slate-900 text-center outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] font-black text-slate-600 text-center uppercase">6h / Bed</label>
                              <input
                                type="number"
                                value={newHotelDorm6h}
                                onChange={(e) => setNewHotelDorm6h(e.target.value)}
                                placeholder="249"
                                className="w-full bg-white border border-amber-300 rounded-lg px-1 py-1 text-xs font-black text-slate-900 text-center outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] font-black text-slate-600 text-center uppercase">12h / Bed</label>
                              <input
                                type="number"
                                value={newHotelDorm12h}
                                onChange={(e) => setNewHotelDorm12h(e.target.value)}
                                placeholder="349"
                                className="w-full bg-white border border-amber-300 rounded-lg px-1 py-1 text-xs font-black text-slate-900 text-center outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] font-black text-emerald-800 text-center uppercase">Day / Bed</label>
                              <input
                                type="number"
                                value={newHotelDormDay}
                                onChange={(e) => setNewHotelDormDay(e.target.value)}
                                placeholder="299"
                                className="w-full bg-emerald-50 border border-emerald-300 rounded-lg px-1 py-1 text-xs font-black text-emerald-900 text-center outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] font-black text-amber-800 text-center uppercase">Night / Bed</label>
                              <input
                                type="number"
                                value={newHotelDormNight}
                                onChange={(e) => setNewHotelDormNight(e.target.value)}
                                placeholder="399"
                                className="w-full bg-amber-50 border border-amber-300 rounded-lg px-1 py-1 text-xs font-black text-amber-900 text-center outline-none"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[8px] font-black text-emerald-800 text-center uppercase">☀️ Day Stay / Bed (₹)</label>
                              <input
                                type="number"
                                value={newHotelDormDay}
                                onChange={(e) => setNewHotelDormDay(e.target.value)}
                                placeholder="e.g. 299"
                                className="w-full bg-emerald-50 border border-emerald-300 rounded-lg px-2 py-1.5 text-xs font-black text-emerald-900 text-center outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[8px] font-black text-amber-800 text-center uppercase">🌙 Night Stay / Bed (₹)</label>
                              <input
                                type="number"
                                value={newHotelDormNight}
                                onChange={(e) => setNewHotelDormNight(e.target.value)}
                                placeholder="e.g. 399"
                                className="w-full bg-amber-50 border border-amber-300 rounded-lg px-2 py-1.5 text-xs font-black text-amber-900 text-center outline-none"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 👑 LUXURY SUITE / VILLA TARIFF BOX */}
                  <div className={`border-2 rounded-2xl p-3.5 space-y-2.5 transition-all shadow-2xs ${hasLuxurySuite || newHotelForm.category === 'Luxury' || newHotelForm.category === 'Luxury Suite' ? 'bg-purple-50/50 border-purple-300 ring-2 ring-purple-400/20' : 'bg-slate-50/60 border-slate-200'}`}>
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                      <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                        <span>👑</span> Luxury Suite / Villa Tariff
                      </span>
                      <label className="flex items-center gap-1.5 cursor-pointer bg-white px-2.5 py-1 rounded-xl border border-slate-200 shadow-2xs hover:bg-purple-50">
                        <input
                          type="checkbox"
                          checked={hasLuxurySuite || newHotelForm.category === 'Luxury' || newHotelForm.category === 'Luxury Suite'}
                          onChange={(e) => setHasLuxurySuite(e.target.checked)}
                          className="w-3.5 h-3.5 accent-purple-600 rounded cursor-pointer"
                        />
                        <span className="text-[10px] font-black text-slate-700">Has Luxury Suite</span>
                      </label>
                    </div>

                    {(hasLuxurySuite || newHotelForm.category === 'Luxury' || newHotelForm.category === 'Luxury Suite') && (
                      <div className="grid grid-cols-2 gap-2 animate-in fade-in duration-200">
                        <div>
                          <label className="block text-[8px] font-black text-emerald-800 text-center uppercase">☀️ Day Stay Suite (₹)</label>
                          <input
                            type="number"
                            value={newHotelLuxDay}
                            onChange={(e) => setNewHotelLuxDay(e.target.value)}
                            placeholder="e.g. 2199"
                            className="w-full bg-emerald-50 border border-emerald-300 rounded-lg px-2 py-1.5 text-xs font-black text-emerald-900 text-center outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] font-black text-purple-800 text-center uppercase">🌙 Night Stay Suite (₹)</label>
                          <input
                            type="number"
                            value={newHotelLuxNight}
                            onChange={(e) => setNewHotelLuxNight(e.target.value)}
                            placeholder="e.g. 2999"
                            className="w-full bg-purple-50 border border-purple-300 rounded-lg px-2 py-1.5 text-xs font-black text-purple-900 text-center outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION 5: ROOM AMENITIES SELECTION */}
              <div className="space-y-2.5 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-purple-900 uppercase tracking-wider block">
                    5. Select Room Amenities ({newHotelForm.amenitiesList.length} selected)
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">Click to toggle ON/OFF</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'Wi-Fi', label: 'Wi-Fi', icon: Wifi },
                    { id: 'AC', label: 'AC', icon: Wind },
                    { id: 'Parking', label: 'Parking', icon: Car },
                    { id: 'TV', label: 'TV', icon: Tv },
                    { id: 'Hot Water', label: 'Hot Water', icon: Bath },
                    { id: 'Clean Linens', label: 'Clean Linens', icon: Sparkles },
                    { id: 'Power Backup', label: 'Power Backup', icon: Zap },
                    { id: 'Room Service', label: 'Room Service', icon: Coffee },
                    { id: 'Elevator / Lift', label: 'Elevator / Lift', icon: Building2 },
                    { id: 'CCTV Security', label: 'CCTV Security', icon: ShieldCheck },
                    { id: 'Swimming Pool', label: 'Swimming Pool', icon: Waves },
                    { id: 'Restaurant', label: 'Restaurant', icon: Utensils }
                  ].map((amenity) => {
                    const Icon = amenity.icon;
                    const isSelected = newHotelForm.amenitiesList.includes(amenity.label);
                    return (
                      <button
                        type="button"
                        key={amenity.id}
                        onClick={() => {
                          if (isSelected) {
                            setNewHotelForm({
                              ...newHotelForm,
                              amenitiesList: newHotelForm.amenitiesList.filter(a => a !== amenity.label)
                            });
                          } else {
                            setNewHotelForm({
                              ...newHotelForm,
                              amenitiesList: [...newHotelForm.amenitiesList, amenity.label]
                            });
                          }
                        }}
                        className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                          isSelected 
                            ? 'bg-purple-900 text-white border-purple-950 shadow-2xs' 
                            : 'bg-white text-slate-700 border-slate-200 hover:border-purple-300'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
                        <span className="truncate">{amenity.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Additional Custom Amenity Input */}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newHotelCustomAmenity}
                    onChange={(e) => setNewHotelCustomAmenity(e.target.value)}
                    placeholder="+ Add custom amenity (e.g. Balcony, Mini Fridge)..."
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-purple-600 font-medium"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = newHotelCustomAmenity.trim();
                        if (val && !newHotelForm.amenitiesList.includes(val)) {
                          setNewHotelForm({
                            ...newHotelForm,
                            amenitiesList: [...newHotelForm.amenitiesList, val]
                          });
                          setNewHotelCustomAmenity('');
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newHotelCustomAmenity.trim();
                      if (val && !newHotelForm.amenitiesList.includes(val)) {
                        setNewHotelForm({
                          ...newHotelForm,
                          amenitiesList: [...newHotelForm.amenitiesList, val]
                        });
                        setNewHotelCustomAmenity('');
                      }
                    }}
                    className="px-3 py-1.5 bg-purple-900 hover:bg-purple-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    + Add
                  </button>
                </div>
              </div>

              {/* SECTION 6: OFFICIAL STAY TIMINGS */}
              <div className="space-y-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200">
                <span className="text-[10px] font-black text-purple-900 uppercase tracking-wider block">
                  6. Official Stay Timings &amp; Check-In Windows
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">☀️ Day Stay Window</label>
                    <input
                      type="text"
                      value={newHotelForm.dayStayTimingWindow}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, dayStayTimingWindow: e.target.value })}
                      placeholder="09:00 AM – 07:00 PM"
                      className="w-full bg-white border border-slate-250 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-purple-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">🌙 Night Check-In</label>
                    <input
                      type="text"
                      value={newHotelForm.nightStayCheckIn}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, nightStayCheckIn: e.target.value })}
                      placeholder="12:00 PM"
                      className="w-full bg-white border border-slate-250 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-purple-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-600 mb-1 uppercase">🌙 Night Check-Out</label>
                    <input
                      type="text"
                      value={newHotelForm.nightStayCheckOut}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, nightStayCheckOut: e.target.value })}
                      placeholder="11:00 AM"
                      className="w-full bg-white border border-slate-250 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-purple-600"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 7: HOUSE RULES & GUIDELINES */}
              <div className="space-y-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/70 pb-2">
                  <div>
                    <span className="text-[10px] font-black text-purple-900 uppercase tracking-wider block">
                      7. Simple House Rules &amp; ID Policies
                    </span>
                    <p className="text-[10px] text-slate-500 font-medium">Click on rule chips to toggle them ON / OFF instantly</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-500 font-bold">Rule Tag:</span>
                    <select
                      value={newHotelForm.houseRulesTag}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, houseRulesTag: e.target.value })}
                      className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-800 outline-none focus:border-purple-600 cursor-pointer"
                    >
                      <option value="Easy 2-Min Check-in">Easy 2-Min Check-in</option>
                      <option value="Express Check-in">Express Check-in</option>
                      <option value="Couple Friendly Rules">Couple Friendly Rules</option>
                      <option value="Safe & Verified Stay">Safe & Verified Stay</option>
                      <option value="Standard House Rules">Standard House Rules</option>
                    </select>
                  </div>
                </div>

                {/* Quick Select Rule Chips */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    '18+ Valid Govt ID Required (Aadhaar / DL / DigiLocker)',
                    '21+ Valid Govt ID Required (Aadhaar / DL / DigiLocker)',
                    'Couples & Local Boisar IDs Warmly Welcome',
                    '24/7 Flexible Check-in & Standard Check-out',
                    'Check-out timings strictly observed for room sanitization',
                    'Visitors allowed in Reception Lobby only',
                    'No Smoking inside AC Rooms',
                    'Digital Payments (UPI / GPay / Cash) accepted'
                  ].map((ruleText) => {
                    const currentRules = newHotelForm.rulesList;
                    const isSelected = currentRules.some(r => {
                      const cleanR = r.toLowerCase().replace(/[^a-z0-9]/g, '');
                      const cleanRule = ruleText.toLowerCase().replace(/[^a-z0-9]/g, '');
                      return cleanR === cleanRule || cleanR.includes(cleanRule.slice(0, 16)) || cleanRule.includes(cleanR.slice(0, 16));
                    });

                    return (
                      <button
                        key={ruleText}
                        type="button"
                        onClick={() => {
                          const isIdRule = ruleText.startsWith('18+') || ruleText.startsWith('21+') || ruleText.toLowerCase().includes('govt');
                          const isCoupleRule = ruleText.toLowerCase().includes('couple');
                          const isCheckoutRule = ruleText.toLowerCase().includes('check-out') || ruleText.toLowerCase().includes('checkout');
                          const isVisitorRule = ruleText.toLowerCase().includes('visitor');

                          if (isSelected) {
                            const filtered = currentRules.filter(r => {
                              const cleanR = r.toLowerCase().replace(/[^a-z0-9]/g, '');
                              const cleanRule = ruleText.toLowerCase().replace(/[^a-z0-9]/g, '');
                              return cleanR !== cleanRule && !cleanR.includes(cleanRule.slice(0, 16)) && !cleanRule.includes(cleanR.slice(0, 16));
                            });
                            setNewHotelForm({ ...newHotelForm, rulesList: deduplicateRules(filtered) });
                          } else {
                            let updated = [...currentRules];
                            if (isIdRule) {
                              updated = updated.filter(r => {
                                const lower = r.toLowerCase();
                                return !(lower.includes('govt') || lower.includes('aadhaar') || lower.includes('photo id') || lower.includes('valid id') || lower.includes('18+') || lower.includes('21+'));
                              });
                            } else if (isCoupleRule) {
                              updated = updated.filter(r => !r.toLowerCase().includes('couple'));
                            } else if (isCheckoutRule) {
                              updated = updated.filter(r => !r.toLowerCase().includes('check-out') && !r.toLowerCase().includes('checkout'));
                            } else if (isVisitorRule) {
                              updated = updated.filter(r => !r.toLowerCase().includes('visitor'));
                            }
                            setNewHotelForm({ ...newHotelForm, rulesList: deduplicateRules([...updated, ruleText]) });
                          }
                        }}
                        className={`p-2.5 rounded-xl border text-xs font-bold text-left flex items-start justify-between gap-2 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950 shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-start gap-1.5">
                          <span className="text-emerald-700 font-black shrink-0">{isSelected ? '✓' : '+'}</span>
                          <span>{ruleText}</span>
                        </span>
                        <span className={`text-[9.5px] font-black shrink-0 uppercase px-1.5 py-0.5 rounded ${isSelected ? 'bg-emerald-200/80 text-emerald-900' : 'bg-slate-100 text-slate-400'}`}>
                          {isSelected ? 'Active' : 'Off'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Add Custom Rule Input */}
                <div className="pt-2 border-t border-slate-200/70 flex items-center gap-2">
                  <input
                    type="text"
                    value={newHotelCustomRule}
                    onChange={(e) => setNewHotelCustomRule(e.target.value)}
                    placeholder="+ Add custom house rule..."
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-purple-600"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newHotelCustomRule.trim()) {
                          setNewHotelForm({
                            ...newHotelForm,
                            rulesList: deduplicateRules([...newHotelForm.rulesList, newHotelCustomRule.trim()])
                          });
                          setNewHotelCustomRule('');
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newHotelCustomRule.trim()) {
                        setNewHotelForm({
                          ...newHotelForm,
                          rulesList: deduplicateRules([...newHotelForm.rulesList, newHotelCustomRule.trim()])
                        });
                        setNewHotelCustomRule('');
                      }
                    }}
                    className="bg-purple-900 hover:bg-purple-800 text-white text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer shrink-0 transition-all active:scale-98"
                  >
                    + Add
                  </button>
                </div>

                {/* Property Highlight Badges */}
                <div className="pt-2 border-t border-slate-200/70 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <label className="flex items-center gap-1.5 bg-white border border-slate-200 p-2 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newHotelForm.isCoupleFriendly}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, isCoupleFriendly: e.target.checked })}
                      className="accent-purple-900"
                    />
                    <span className="text-[10px] font-bold text-slate-800">Couples 18+ Welcome</span>
                  </label>

                  <label className="flex items-center gap-1.5 bg-white border border-slate-200 p-2 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newHotelForm.acceptsLocalId}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, acceptsLocalId: e.target.checked })}
                      className="accent-purple-900"
                    />
                    <span className="text-[10px] font-bold text-slate-800">Accepts Local ID</span>
                  </label>

                  <label className="flex items-center gap-1.5 bg-white border border-slate-200 p-2 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newHotelForm.nearStation}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, nearStation: e.target.checked })}
                      className="accent-purple-900"
                    />
                    <span className="text-[10px] font-bold text-slate-800">Near Station</span>
                  </label>

                  <label className="flex items-center gap-1.5 bg-white border border-slate-200 p-2 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newHotelForm.nearMidc}
                      onChange={(e) => setNewHotelForm({ ...newHotelForm, nearMidc: e.target.checked })}
                      className="accent-purple-900"
                    />
                    <span className="text-[10px] font-bold text-slate-800">Near MIDC</span>
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddHotelOpen(false)}
                  className="flex-1 bg-white border border-slate-250 hover:bg-slate-100 text-slate-700 font-bold text-xs py-2.5 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-purple-900 hover:bg-purple-950 text-white font-black text-xs py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
                >
                  Publish Hotel &amp; Rooms Listing
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Guest's All Hotel Booking Passes Modal */}
      <MyHotelPassesModal
        isOpen={isMyPassesModalOpen}
        onClose={() => {
          setIsMyPassesModalOpen(false);
          refreshUserPasses();
        }}
      />

    </div>
  );
}
