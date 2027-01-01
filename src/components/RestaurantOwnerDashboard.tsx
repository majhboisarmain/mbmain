'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { BOISAR_FOOD_DIRECTORY, FoodItem } from '@/lib/foodDiningData';
import { compressImage } from '@/lib/imageCompressor';
import {
  Utensils, ShoppingBag, IndianRupee, Clock, CheckCircle2,
  Plus, Trash2, Save, ExternalLink, Store, ChefHat, Sparkles, Camera, Edit3, X, Bell, Volume2, VolumeX
} from 'lucide-react';

interface RestaurantOwnerDashboardProps {
  userPhone: string;
  isAdmin: boolean;
}

export default function RestaurantOwnerDashboard({ userPhone, isAdmin }: RestaurantOwnerDashboardProps) {
  const [customRestos, setCustomRestos] = useState<FoodItem[]>([]);
  const [selectedRestoId, setSelectedRestoId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'orders' | 'menu' | 'details'>('orders');
  const [orderFilter, setOrderFilter] = useState<'all' | 'new' | 'cooking' | 'ready' | 'completed'>('all');
  const [orders, setOrders] = useState<any[]>([]);
  const [saveNotice, setSaveNotice] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [newOrderAlert, setNewOrderAlert] = useState<any | null>(null);
  const seenOrderIdsRef = useRef<Set<string>>(new Set());
  const isInitialLoadRef = useRef<boolean>(true);

  // Editable details state
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Cafe');
  const [editArea, setEditArea] = useState('Boisar West');
  const [editLocation, setEditLocation] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editWhatsapp, setEditWhatsapp] = useState('');
  const [editTimings, setEditTimings] = useState('');
  const [editPriceForTwo, setEditPriceForTwo] = useState('');
  const [editSpeciality, setEditSpeciality] = useState('');
  const [editDiscount, setEditDiscount] = useState('');
  const [editImage, setEditImage] = useState('');
  const [editIsPureVeg, setEditIsPureVeg] = useState(false);
  const [editServiceMode, setEditServiceMode] = useState<'both' | 'dinein_only' | 'delivery_only'>('both');
  const [editGallery, setEditGallery] = useState<string[]>([]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');

  // Add dish state
  const [dishName, setDishName] = useState('');
  const [dishPrice, setDishPrice] = useState('');
  const [dishIsVeg, setDishIsVeg] = useState(true);
  const [dishImage, setDishImage] = useState('');

  // Inline edit existing dish state
  const [editingDishIdx, setEditingDishIdx] = useState<number | null>(null);
  const [editDishName, setEditDishName] = useState('');
  const [editDishPrice, setEditDishPrice] = useState('');
  const [editDishIsVeg, setEditDishIsVeg] = useState(true);
  const [editDishImage, setEditDishImage] = useState('');

  const cleanPhone = (userPhone || '').replace(/\D/g, '').slice(-10);

  const loadCustomRestos = () => {
    try {
      const saved = localStorage.getItem('majh_boisar_custom_restaurants');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCustomRestos(parsed);
      }
    } catch (e) {}
  };

  useEffect(() => {
    loadCustomRestos();
    const onUpdate = () => loadCustomRestos();
    window.addEventListener('storage', onUpdate);
    window.addEventListener('boisar_restaurant_updated', onUpdate);
    return () => {
      window.removeEventListener('storage', onUpdate);
      window.removeEventListener('boisar_restaurant_updated', onUpdate);
    };
  }, []);

  const allRestos = useMemo(() => {
    const customMap = new Map<string, FoodItem>();
    customRestos.forEach((r) => customMap.set(r.id, r));
    const mergedStatic = BOISAR_FOOD_DIRECTORY.map((r) => customMap.get(r.id) || r);
    const newOnes = customRestos.filter((r) => !BOISAR_FOOD_DIRECTORY.some((b) => b.id === r.id));
    return [...newOnes, ...mergedStatic];
  }, [customRestos]);

  const ownedRestos = useMemo(() => {
    if (isAdmin) return allRestos;
    if (!cleanPhone) return [];
    return allRestos.filter((r: any) => {
      const p1 = (r.phone || '').replace(/\D/g, '').slice(-10);
      const p2 = (r.whatsapp || '').replace(/\D/g, '').slice(-10);
      const p3 = (r.ownerPhone || '').replace(/\D/g, '').slice(-10);
      return p1 === cleanPhone || p2 === cleanPhone || p3 === cleanPhone;
    });
  }, [allRestos, cleanPhone, isAdmin]);

  useEffect(() => {
    if (ownedRestos.length > 0 && (!selectedRestoId || !ownedRestos.some((r) => r.id === selectedRestoId))) {
      setSelectedRestoId(ownedRestos[0].id);
    }
  }, [ownedRestos, selectedRestoId]);

  const selectedResto = useMemo(
    () => ownedRestos.find((r) => r.id === selectedRestoId) || ownedRestos[0] || null,
    [ownedRestos, selectedRestoId]
  );

  // Sync edit form whenever selectedResto changes
  useEffect(() => {
    if (!selectedResto) return;
    setEditName(selectedResto.name || '');
    setEditCategory(selectedResto.category || 'Cafe');
    setEditArea(selectedResto.area || 'Boisar West');
    setEditLocation(selectedResto.location || '');
    setEditPhone(selectedResto.phone || '');
    setEditWhatsapp(selectedResto.whatsapp || '');
    setEditTimings(selectedResto.timings || '');
    setEditPriceForTwo(selectedResto.priceForTwo || '');
    setEditSpeciality(selectedResto.speciality || '');
    setEditDiscount(selectedResto.discount || '');
    setEditImage(selectedResto.image || '');
    setEditIsPureVeg(Boolean(selectedResto.isPureVeg));
    const modes = selectedResto.serviceModes || ['dinein', 'delivery'];
    if (modes.includes('dinein') && modes.includes('delivery')) setEditServiceMode('both');
    else if (modes.includes('dinein')) setEditServiceMode('dinein_only');
    else setEditServiceMode('delivery_only');
    setEditGallery(Array.isArray(selectedResto.gallery) ? selectedResto.gallery : []);
    setEditingDishIdx(null);
  }, [selectedResto]);

  const playOrderBell = () => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [880, 1174.66, 1318.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.12);
        gain.gain.setValueAtTime(0.001, now + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.28, now + i * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.46);
      });
    } catch (e) {}
  };

  // Load orders for selectedResto
  const loadOrders = () => {
    if (!selectedResto) {
      setOrders([]);
      return;
    }
    try {
      const specific = JSON.parse(localStorage.getItem(`majh_boisar_kitchen_orders_${selectedResto.id}`) || '[]');
      const globalAll = JSON.parse(localStorage.getItem('majh_boisar_kitchen_orders_all') || '[]');
      const fromGlobal = Array.isArray(globalAll)
        ? globalAll.filter((o: any) => o.restoId === selectedResto.id)
        : [];
      const mergedMap = new Map<string, any>();
      [...(Array.isArray(specific) ? specific : []), ...fromGlobal].forEach((o: any) => {
        if (o && o.id) mergedMap.set(o.id, o);
      });
      const sorted = Array.from(mergedMap.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

      if (isInitialLoadRef.current) {
        sorted.forEach((o) => seenOrderIdsRef.current.add(o.id));
        isInitialLoadRef.current = false;
      } else {
        const freshOrder = sorted.find((o) => !seenOrderIdsRef.current.has(o.id));
        sorted.forEach((o) => seenOrderIdsRef.current.add(o.id));
        if (freshOrder) {
          setNewOrderAlert(freshOrder);
          playOrderBell();
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification(`New Order ${freshOrder.id} • ₹${freshOrder.totalAmount}`, {
              body: `${freshOrder.customerName || 'Customer'} (${freshOrder.orderType === 'delivery' ? 'Delivery' : `Table ${freshOrder.tableNumber || '1'}`})`
            });
          }
        }
      }

      setOrders(sorted);
    } catch (e) {
      setOrders([]);
    }
  };

  useEffect(() => {
    isInitialLoadRef.current = true;
    seenOrderIdsRef.current.clear();
    loadOrders();
    const onNewOrder = () => loadOrders();
    window.addEventListener('storage', onNewOrder);
    window.addEventListener('majh_boisar_new_food_order', onNewOrder);
    const poll = setInterval(loadOrders, 2000);
    return () => {
      window.removeEventListener('storage', onNewOrder);
      window.removeEventListener('majh_boisar_new_food_order', onNewOrder);
      clearInterval(poll);
    };
  }, [selectedResto?.id, soundEnabled]);

  const handleImageFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onDone: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 900, 900, 0.8);
      onDone(compressed);
    } catch {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') onDone(reader.result);
      };
      reader.readAsDataURL(file);
    } finally {
      e.target.value = '';
    }
  };

  const persistRestoUpdate = (updatedResto: FoodItem, message: string) => {
    try {
      const saved = JSON.parse(localStorage.getItem('majh_boisar_custom_restaurants') || '[]');
      const list = Array.isArray(saved) ? saved : [];
      const exists = list.some((r: FoodItem) => r.id === updatedResto.id);
      const next = exists
        ? list.map((r: FoodItem) => (r.id === updatedResto.id ? updatedResto : r))
        : [updatedResto, ...list];
      localStorage.setItem('majh_boisar_custom_restaurants', JSON.stringify(next));
      setCustomRestos(next);
      window.dispatchEvent(new Event('boisar_restaurant_updated'));
      window.dispatchEvent(new Event('storage'));
      setSaveNotice(message);
      setTimeout(() => setSaveNotice(''), 3500);
    } catch (e) {}
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResto) return;
    const updated: FoodItem = {
      ...selectedResto,
      name: editName.trim() || selectedResto.name,
      category: editCategory as any,
      categoryLabel: editCategory,
      area: editArea as any,
      location: editLocation.trim() || selectedResto.location,
      phone: editPhone.trim() || selectedResto.phone,
      whatsapp: editWhatsapp.trim() || editPhone.trim() || selectedResto.whatsapp,
      timings: editTimings.trim() || selectedResto.timings,
      priceForTwo: editPriceForTwo.trim() || selectedResto.priceForTwo,
      speciality: editSpeciality.trim() || selectedResto.speciality,
      discount: editDiscount.trim(),
      image: editImage.trim() || selectedResto.image,
      gallery: editGallery,
      isPureVeg: editIsPureVeg,
      serviceModes:
        editServiceMode === 'both'
          ? ['dinein', 'delivery']
          : editServiceMode === 'dinein_only'
          ? ['dinein']
          : ['delivery'],
    };
    persistRestoUpdate(updated, 'Restaurant details updated successfully!');
  };

  const handleAddDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResto || !dishName.trim() || !dishPrice.trim()) return;
    const formattedPrice = dishPrice.trim().startsWith('₹') ? dishPrice.trim() : `₹${dishPrice.trim()}`;
    const nextDish = {
      name: dishName.trim(),
      price: formattedPrice,
      isVeg: dishIsVeg,
      image: dishImage.trim() || undefined,
    };
    const updated: FoodItem = {
      ...selectedResto,
      popularDishes: [nextDish, ...(selectedResto.popularDishes || [])],
    };
    persistRestoUpdate(updated, `Added "${nextDish.name}" to your menu!`);
    setDishName('');
    setDishPrice('');
    setDishImage('');
  };

  const startEditingDish = (idx: number, dish: any) => {
    setEditingDishIdx(idx);
    setEditDishName(dish.name || '');
    setEditDishPrice((dish.price || '').replace(/[^\d]/g, '') || dish.price || '');
    setEditDishIsVeg(Boolean(dish.isVeg));
    setEditDishImage(dish.image || '');
  };

  const handleSaveDishEdit = (idx: number) => {
    if (!selectedResto || !editDishName.trim() || !editDishPrice.trim()) return;
    const formattedPrice = editDishPrice.trim().startsWith('₹') ? editDishPrice.trim() : `₹${editDishPrice.trim()}`;
    const nextDishes = (selectedResto.popularDishes || []).map((d, i) =>
      i === idx
        ? {
            ...d,
            name: editDishName.trim(),
            price: formattedPrice,
            isVeg: editDishIsVeg,
            image: editDishImage.trim() || undefined,
          }
        : d
    );
    persistRestoUpdate({ ...selectedResto, popularDishes: nextDishes }, `Updated "${editDishName.trim()}"!`);
    setEditingDishIdx(null);
  };

  const handleDeleteDish = (idx: number) => {
    if (!selectedResto) return;
    const nextDishes = (selectedResto.popularDishes || []).filter((_, i) => i !== idx);
    persistRestoUpdate({ ...selectedResto, popularDishes: nextDishes }, 'Dish removed from menu.');
    if (editingDishIdx === idx) setEditingDishIdx(null);
  };

  const handleUpdateOrderStatus = (orderId: string, nextStatus: 'new' | 'cooking' | 'ready' | 'completed') => {
    if (!selectedResto) return;
    const updatedOrders = orders.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o));
    setOrders(updatedOrders);
    try {
      localStorage.setItem(`majh_boisar_kitchen_orders_${selectedResto.id}`, JSON.stringify(updatedOrders));
      const allGlobal = JSON.parse(localStorage.getItem('majh_boisar_kitchen_orders_all') || '[]');
      if (Array.isArray(allGlobal)) {
        const nextGlobal = allGlobal.map((o: any) => (o.id === orderId ? { ...o, status: nextStatus } : o));
        localStorage.setItem('majh_boisar_kitchen_orders_all', JSON.stringify(nextGlobal));
      }
      window.dispatchEvent(new Event('storage'));
    } catch (e) {}
  };

  const totalOrdersCount = orders.length;
  const totalSalesAmount = orders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
  const activeOrdersCount = orders.filter((o) => o.status !== 'completed').length;
  const completedOrdersCount = orders.filter((o) => o.status === 'completed').length;
  const avgOrderValue = totalOrdersCount > 0 ? Math.round(totalSalesAmount / totalOrdersCount) : 0;

  const filteredOrders = orders.filter((o) => (orderFilter === 'all' ? true : o.status === orderFilter));

  if (!selectedResto) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
        <Utensils className="w-10 h-10 text-teal-700 mx-auto" />
        <h3 className="text-base font-bold text-slate-900">No Restaurant Listed Yet</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          List your restaurant, cafe, or food joint on Majh Boisar to manage your digital menu, outlet details, and live customer orders &amp; sales.
        </p>
        <Link
          href="/food"
          className="inline-flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all"
        >
          <Plus className="w-4 h-4" /> List Your Restaurant
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in text-left">
      {/* Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src={selectedResto.image}
            alt={selectedResto.name}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border border-slate-200 shrink-0"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">{selectedResto.name}</h2>
              <span className="bg-teal-50 text-teal-800 border border-teal-200 text-[10.5px] font-semibold px-2 py-0.5 rounded-md">
                {selectedResto.category}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">{selectedResto.location}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {ownedRestos.length > 1 && (
            <select
              value={selectedResto.id}
              onChange={(e) => setSelectedRestoId(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none"
            >
              {ownedRestos.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) {
                playOrderBell();
                if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                  Notification.requestPermission().catch(() => {});
                }
              }
            }}
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border transition-all cursor-pointer ${
              soundEnabled
                ? 'bg-teal-50 text-teal-800 border-teal-200'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
            title="Toggle order bell sound"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-teal-700" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Bell: {soundEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <Link
            href={`/food?id=${selectedResto.id}`}
            className="inline-flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Live Menu
          </Link>
        </div>
      </div>

      {newOrderAlert && (
        <div className="bg-[#ff5200] text-white px-4 py-3 rounded-2xl shadow-lg flex items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-2.5 min-w-0">
            <Bell className="w-5 h-5 shrink-0 animate-bounce" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-black truncate">
                New Order Received! {newOrderAlert.id} • ₹{newOrderAlert.totalAmount}
              </p>
              <p className="text-[11px] text-orange-100 truncate">
                {newOrderAlert.customerName || 'Guest'} • {newOrderAlert.orderType === 'delivery' ? 'Home Delivery' : `Table ${newOrderAlert.tableNumber || '1'}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('orders');
                setNewOrderAlert(null);
              }}
              className="bg-white text-[#ff5200] text-xs font-black px-3 py-1.5 rounded-xl cursor-pointer"
            >
              View Order
            </button>
            <button
              type="button"
              onClick={() => setNewOrderAlert(null)}
              className="p-1 text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {saveNotice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* 4 Sales & Order KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Total Orders</span>
          <span className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-teal-700" /> {totalOrdersCount}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Total Sales</span>
          <span className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-1">
            <IndianRupee className="w-4 h-4 text-teal-700" /> {totalSalesAmount.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Active Orders</span>
          <span className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-teal-700" /> {activeOrdersCount}
          </span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-2xs">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 block">Completed / Avg</span>
          <span className="text-base sm:text-lg font-bold text-slate-900 mt-1 block">
            {completedOrdersCount} <span className="text-xs font-medium text-slate-500">(₹{avgOrderValue}/order)</span>
          </span>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200 w-fit flex-wrap">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'orders' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ChefHat className="w-3.5 h-3.5" /> Orders &amp; Sales ({totalOrdersCount})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('menu')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'menu' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Utensils className="w-3.5 h-3.5" /> Menu &amp; Dishes ({selectedResto.popularDishes?.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('details')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'details' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Store className="w-3.5 h-3.5" /> Outlet Details
        </button>
      </div>

      {/* TAB 1: ORDERS & SALES */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-sm font-bold text-slate-900">Incoming Orders &amp; Sales</h3>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(['all', 'new', 'cooking', 'ready', 'completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase cursor-pointer border transition-colors ${
                    orderFilter === st
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-xs font-bold text-slate-500">No orders in this status yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredOrders.map((ord) => (
                <div key={ord.id} className="border border-slate-200 rounded-2xl p-3.5 space-y-2.5 bg-slate-50/50">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-black text-slate-900">{ord.id}</span>
                      <span className="ml-2 text-[10px] font-semibold px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                        {ord.orderType === 'delivery' ? 'Delivery' : `Table ${ord.tableNumber || '1'}`}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-teal-700">₹{ord.totalAmount}</span>
                  </div>

                  <div className="text-xs text-slate-600">
                    <p className="font-bold text-slate-800">
                      {ord.customerName} {ord.customerPhone ? `• ${ord.customerPhone}` : ''}
                    </p>
                    {ord.deliveryAddress && <p className="text-[11px] text-slate-500">{ord.deliveryAddress}</p>}
                    <p className="text-[10px] text-slate-400">{ord.time}</p>
                  </div>

                  <ul className="text-xs space-y-1 border-t border-slate-200 pt-2">
                    {(ord.items || []).map((it: any, i: number) => (
                      <li key={i} className="flex justify-between">
                        <span>
                          {it.count}x {it.name}
                        </span>
                        <span className="font-bold">₹{(it.price || 0) * (it.count || 1)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                    <span className="text-[10px] font-black uppercase px-2 py-1 rounded bg-white border border-slate-200">
                      Status: {ord.status}
                    </span>
                    <div className="flex gap-1.5">
                      {ord.status === 'new' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(ord.id, 'cooking')}
                          className="bg-blue-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          Accept &amp; Cook
                        </button>
                      )}
                      {ord.status === 'cooking' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(ord.id, 'ready')}
                          className="bg-amber-500 text-slate-950 text-[10px] font-black px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          Mark Ready
                        </button>
                      )}
                      {ord.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(ord.id, 'completed')}
                          className="bg-emerald-600 text-white text-[10px] font-black px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          Complete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MENU & DISHES */}
      {activeTab === 'menu' && (
        <div className="space-y-4">
          <form onSubmit={handleAddDish} className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-orange-600" /> Add New Dish to Menu
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Dish name *"
                value={dishName}
                onChange={(e) => setDishName(e.target.value)}
                required
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500"
              />
              <input
                type="text"
                placeholder="Price (e.g. 180) *"
                value={dishPrice}
                onChange={(e) => setDishPrice(e.target.value)}
                required
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                type="url"
                placeholder="Paste dish image URL (or upload below)"
                value={dishImage}
                onChange={(e) => setDishImage(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500"
              />
              <label className="inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-black px-3.5 py-2 rounded-xl cursor-pointer shrink-0">
                <Camera className="w-3.5 h-3.5 text-orange-600" />
                <span>{dishImage ? 'Change Photo' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageFileSelect(e, setDishImage)}
                />
              </label>
            </div>

            {dishImage && (
              <div className="flex items-center gap-2.5 bg-orange-50/70 border border-orange-200 rounded-xl p-2">
                <img src={dishImage} alt="Preview" className="w-11 h-11 rounded-lg object-cover border border-orange-200" />
                <span className="text-[11px] font-bold text-slate-700 flex-1">Dish photo ready</span>
                <button
                  type="button"
                  onClick={() => setDishImage('')}
                  className="text-xs font-bold text-rose-600 px-2 py-1 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDishIsVeg(!dishIsVeg)}
                className={`px-3.5 py-2 rounded-xl text-xs font-black border cursor-pointer ${
                  dishIsVeg ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-rose-50 text-rose-700 border-rose-300'
                }`}
              >
                {dishIsVeg ? 'Veg' : 'Non-Veg'}
              </button>
              <button
                type="submit"
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-black px-4 py-2 rounded-xl cursor-pointer"
              >
                Add Dish
              </button>
            </div>
          </form>

          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-black text-slate-900">Current Menu Items</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(selectedResto.popularDishes || []).map((dish, idx) => {
                const isEditing = editingDishIdx === idx;
                return (
                  <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                    {isEditing ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-orange-600">Editing Dish</span>
                          <button
                            type="button"
                            onClick={() => setEditingDishIdx(null)}
                            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={editDishName}
                          onChange={(e) => setEditDishName(e.target.value)}
                          placeholder="Dish name"
                          className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none focus:border-orange-500"
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editDishPrice}
                            onChange={(e) => setEditDishPrice(e.target.value)}
                            placeholder="Price (e.g. 180)"
                            className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none focus:border-orange-500"
                          />
                          <button
                            type="button"
                            onClick={() => setEditDishIsVeg(!editDishIsVeg)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black border cursor-pointer ${
                              editDishIsVeg ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-rose-50 text-rose-700 border-rose-300'
                            }`}
                          >
                            {editDishIsVeg ? 'Veg' : 'Non-Veg'}
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="url"
                            value={editDishImage}
                            onChange={(e) => setEditDishImage(e.target.value)}
                            placeholder="Image URL (optional)"
                            className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none focus:border-orange-500"
                          />
                          <label className="inline-flex items-center gap-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-[11px] font-black px-2.5 py-1.5 rounded-lg cursor-pointer shrink-0">
                            <Camera className="w-3 h-3 text-orange-600" />
                            <span>Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleImageFileSelect(e, setEditDishImage)}
                            />
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSaveDishEdit(idx)}
                          className="w-full bg-orange-600 hover:bg-orange-700 text-white text-xs font-black py-1.5 rounded-lg cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Save className="w-3 h-3" /> Save Dish Changes
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {(dish as any).image ? (
                            <img src={(dish as any).image} alt={dish.name} className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0" />
                          ) : (
                            <span className={`w-3 h-3 rounded-xs border shrink-0 ${dish.isVeg ? 'border-emerald-600 bg-emerald-500' : 'border-rose-600 bg-rose-500'}`} />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{dish.name}</p>
                            <p className="text-xs font-black text-emerald-700">{dish.price}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingDish(idx, dish)}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 cursor-pointer"
                            title="Edit price, name or photo"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDish(idx)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                            title="Delete dish"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

            {/* TAB 3: OUTLET DETAILS */}
      {activeTab === 'details' && (
        <form onSubmit={handleSaveDetails} className="space-y-4">
          {/* Card 1: Basic Info */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3.5">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Store className="w-4 h-4 text-orange-600" /> Basic Outlet Info
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Restaurant Name</label>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} required className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Category</label>
                <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500">
                  <option value="Cafe">Cafe</option>
                  <option value="Family Dining">Family Dining</option>
                  <option value="Pure Veg & Thali">Pure Veg &amp; Thali</option>
                  <option value="Fast Food">Fast Food</option>
                  <option value="Desserts & Bakery">Desserts &amp; Bakery</option>
                  <option value="Biryani & Mughlai">Biryani &amp; Mughlai</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Area</label>
                <input type="text" value={editArea} onChange={(e) => setEditArea(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Address / Landmark</label>
                <input type="text" value={editLocation} onChange={(e) => setEditLocation(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500" />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer pt-1">
              <input type="checkbox" checked={editIsPureVeg} onChange={(e) => setEditIsPureVeg(e.target.checked)} className="rounded" />
              <span>Pure Veg Outlet</span>
            </label>
          </div>

          {/* Card 2: Contact, Timings & Offers */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3.5">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-orange-600" /> Contact, Timings &amp; Offers
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Phone</label>
                <input type="text" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">WhatsApp</label>
                <input type="text" value={editWhatsapp} onChange={(e) => setEditWhatsapp(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Timings</label>
                <input type="text" value={editTimings} onChange={(e) => setEditTimings(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Service Mode</label>
                <select value={editServiceMode} onChange={(e) => setEditServiceMode(e.target.value as any)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500">
                  <option value="both">Dine-In &amp; Home Delivery</option>
                  <option value="dinein_only">Dine-In Only</option>
                  <option value="delivery_only">Home Delivery Only</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Price for Two</label>
                <input type="text" value={editPriceForTwo} onChange={(e) => setEditPriceForTwo(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500" />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Offer / Discount Badge</label>
                <input type="text" value={editDiscount} onChange={(e) => setEditDiscount(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1">Speciality (Must Try)</label>
                <input type="text" value={editSpeciality} onChange={(e) => setEditSpeciality(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500" />
              </div>
            </div>
          </div>

          {/* Card 3: Cover Photo & Gallery Images */}
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-orange-600" /> Cover Photo &amp; Gallery Images
            </h3>

            {/* Cover Photo */}
            <div className="space-y-2">
              <label className="block text-[10px] font-black uppercase text-slate-500">Main Cover Photo</label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                {editImage && (
                  <img src={editImage} alt="Cover" className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0" />
                )}
                <input type="url" value={editImage} onChange={(e) => setEditImage(e.target.value)} placeholder="Cover image URL" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500" />
                <label className="inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-black px-3.5 py-2 rounded-xl cursor-pointer shrink-0">
                  <Camera className="w-3.5 h-3.5 text-orange-600" />
                  <span>Upload Cover</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageFileSelect(e, setEditImage)} />
                </label>
              </div>
            </div>

            {/* Multi-Image Gallery */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="block text-[10px] font-black uppercase text-slate-500">
                  Outlet Gallery Photos ({editGallery.length})
                </label>
                <label className="inline-flex items-center gap-1.5 bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 text-xs font-black px-3 py-1.5 rounded-xl cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Gallery Photos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length === 0) return;
                      const uploaded: string[] = [];
                      for (const file of files) {
                        try {
                          const compressed = await compressImage(file, 1000, 1000, 0.8);
                          uploaded.push(compressed);
                        } catch {
                          const dataUrl = await new Promise<string>((res) => {
                            const reader = new FileReader();
                            reader.onloadend = () => res(typeof reader.result === 'string' ? reader.result : '');
                            reader.readAsDataURL(file);
                          });
                          if (dataUrl) uploaded.push(dataUrl);
                        }
                      }
                      if (uploaded.length > 0) {
                        setEditGallery((prev) => [...prev, ...uploaded]);
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={newGalleryUrl}
                  onChange={(e) => setNewGalleryUrl(e.target.value)}
                  placeholder="Or paste gallery image URL"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-orange-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newGalleryUrl.trim()) return;
                    setEditGallery((prev) => [...prev, newGalleryUrl.trim()]);
                    setNewGalleryUrl('');
                  }}
                  className="bg-slate-900 text-white text-xs font-black px-3.5 py-2 rounded-xl cursor-pointer shrink-0"
                >
                  Add URL
                </button>
              </div>

              {editGallery.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                  {editGallery.map((imgUrl, gIdx) => (
                    <div key={gIdx} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group">
                      <img src={imgUrl} alt={`Gallery ${gIdx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setEditGallery((prev) => prev.filter((_, i) => i !== gIdx))}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-sm cursor-pointer"
                        title="Remove photo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-black px-6 py-3 rounded-xl cursor-pointer shadow-sm"
            >
              <Save className="w-4 h-4" /> Save All Outlet Details
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
