'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Search, ChevronDown, ArrowLeft, User, X, Plus, Minus, ShoppingBag,
  Store, CheckCircle2, XCircle, Clock, Package, MapPin, Truck, ShieldCheck,
  LogIn, ShoppingCart, Camera, Edit3, Trash2
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { compressImage } from '@/lib/imageCompressor';

interface CategoryTile {
  id: string;
  label: string;
  image: string;
}

interface CategorySection {
  id: string;
  title: string;
  layout: 'grid' | 'carousel' | 'themed-grid';
  bannerImage?: string;
  tileBg?: string;
  items: CategoryTile[];
}

interface SellerItem {
  id: string;
  name: string;
  price: number;
  mrp?: number;
  weight: string;
  category: string;
  image: string;
  sellerName: string;
  sellerPhone: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
}

interface ShoppingOrder {
  id: string;
  buyerName: string;
  buyerPhone: string;
  deliveryAddress: string;
  area: string;
  items: {
    itemId: string;
    name: string;
    weight: string;
    price: number;
    qty: number;
    sellerPhone: string;
    sellerName: string;
    category: string;
  }[];
  totalAmount: number;
  status: 'Scheduled (12 hrs)' | 'Confirmed' | 'Packed' | 'Out for Delivery' | 'Delivered';
  createdAt: number;
}

const IS_SELL_ENABLED = false;
const ITEMS_STORAGE_KEY = 'majh_boisar_shopping_items';
const ORDERS_STORAGE_KEY = 'majh_boisar_shopping_orders';

const BLINKIT_SECTIONS: CategorySection[] = [
  {
    id: 'grocery-kitchen',
    title: 'Grocery & Kitchen',
    layout: 'grid',
    tileBg: 'bg-[#EBF7F8]',
    items: [
      { id: 'vegetables-fruits', label: 'Vegetables & Fruits', image: 'https://cdn.grofers.com/app/images/collections/asset_V7_312x360_1776063046796' },
      { id: 'atta-rice-dal', label: 'Atta, Rice & Dal', image: 'https://cdn.grofers.com/app/images/collections/asset_atta,_rice_&_dal_1697023078302' },
      { id: 'oil-ghee-masala', label: 'Oil, Ghee & Masala', image: 'https://cdn.grofers.com/app/images/collections/asset_Oil,_ghee_&_masala_1697023177309' },
      { id: 'dairy-bread-eggs', label: 'Dairy, Bread & Eggs', image: 'https://cdn.grofers.com/app/images/collections/asset_Dairy,_bread_&_eggs_1697439479199' },
      { id: 'bakery-biscuits', label: 'Bakery & Biscuits', image: 'https://cdn.grofers.com/app/images/collections/asset_Biscuits_&_bakery_1697023878012' },
      { id: 'dry-fruits-cereals', label: 'Dry Fruits & Cereals', image: 'https://cdn.grofers.com/app/images/collections/asset_Dry_Fruits_&_Cereals_(1)_1727547591238' },
      { id: 'chicken-meat-fish', label: 'Chicken, Meat & Fish', image: 'https://cdn.grofers.com/app/images/collections/asset_chicken,_meat_&_fish_1697025365538' },
      { id: 'kitchenware-appliances', label: 'Kitchenware & Appliances', image: 'https://cdn.grofers.com/app/images/collections/asset_Kitchen_Utensils_&_1697802997422' }
    ]
  },
  {
    id: 'snacks-drinks',
    title: 'Snacks & Drinks',
    layout: 'grid',
    tileBg: 'bg-[#EBF7F8]',
    items: [
      { id: 'chips-namkeen', label: 'Chips & Namkeen', image: 'https://cdn.grofers.com/app/images/collections/asset_V1_0_1782816119615' },
      { id: 'sweets-chocolates', label: 'Sweets & Chocolates', image: 'https://cdn.grofers.com/app/images/collections/asset_Sweets_&_chocolates_1697025717829' },
      { id: 'drinks-juices', label: 'Drinks & Juices', image: 'https://cdn.grofers.com/app/images/collections/asset_V7_312x360_(2)_1774455548692' },
      { id: 'tea-coffee-milk', label: 'Tea, Coffee & Milk Drinks', image: 'https://cdn.grofers.com/app/images/collections/asset_L0_v1_0_1746557294148' },
      { id: 'instant-food', label: 'Instant Food', image: 'https://cdn.grofers.com/app/images/collections/asset_Instant_Food_(2)_1766127254031' },
      { id: 'sauces-spreads', label: 'Sauces & Spreads', image: 'https://cdn.grofers.com/app/images/collections/asset_sauces_&_spreads_1697025783179' },
      { id: 'paan-corner', label: 'Paan Corner', image: 'https://cdn.grofers.com/app/images/collections/asset_312x360_(1)_1750440200815' },
      { id: 'ice-creams-more', label: 'Ice Creams & More', image: 'https://cdn.grofers.com/app/images/collections/asset_V7_312x360_(1)_1763118369111' }
    ]
  },
  {
    id: 'beauty-personal-care',
    title: 'Beauty & Personal Care',
    layout: 'grid',
    tileBg: 'bg-[#EBF7F8]',
    items: [
      { id: 'bath-body', label: 'Bath & Body', image: 'https://cdn.grofers.com/app/images/collections/asset_Bath_&_Body_1697028879274' },
      { id: 'hair', label: 'Hair', image: 'https://cdn.grofers.com/app/images/collections/asset_Hair_1697025936187' },
      { id: 'skin-face', label: 'Skin & Face', image: 'https://cdn.grofers.com/app/images/collections/asset_Skin_&_face_(1)_1710665369044' },
      { id: 'beauty-cosmetics', label: 'Beauty & Cosmetics', image: 'https://cdn.grofers.com/app/images/collections/asset_Beauty_&_Cosmetics_1714732446632' },
      { id: 'feminine-hygiene', label: 'Feminine Hygiene', image: 'https://cdn.grofers.com/app/images/collections/asset_Feminine_hygiene_1697028415717' },
      { id: 'baby-care', label: 'Baby Care', image: 'https://cdn.grofers.com/app/images/collections/asset_V7_312x360_1778246752991' },
      { id: 'health-pharma', label: 'Health & Pharma', image: 'https://cdn.grofers.com/app/images/collections/asset_Health_&_pharma_1697028551531' },
      { id: 'sexual-wellness', label: 'Sexual Wellness', image: 'https://cdn.grofers.com/app/images/collections/asset_Sexual_wellness_1697028588156' }
    ]
  },
  {
    id: 'household-essentials',
    title: 'Household Essentials',
    layout: 'grid',
    tileBg: 'bg-[#EBF7F8]',
    items: [
      { id: 'home-lifestyle', label: 'Home & Lifestyle', image: 'https://cdn.grofers.com/app/images/collections/asset_312x360_(2)_1752670450422' },
      { id: 'cleaners-repellents', label: 'Cleaners & Repellents', image: 'https://cdn.grofers.com/app/images/collections/asset_Cleaning_&_repellants-3_1711101791295' },
      { id: 'electronics', label: 'Electronics', image: 'https://cdn.grofers.com/app/images/collections/asset_Electronics_1697028762316' },
      { id: 'stationery-games', label: 'Stationery & Games', image: 'https://cdn.grofers.com/app/images/collections/asset_Stationery_&_Games_1698999971211' }
    ]
  },
  {
    id: 'shop-by-store',
    title: 'Shop by store',
    layout: 'carousel',
    items: [
      { id: 'toy-store', label: 'Toy Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2023-07/toys-store_1.png' },
      { id: 'book-store', label: 'Book Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2023-07/book-store.png' },
      { id: 'pet-store', label: 'Pet Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2024-05/pet-store-new-icon-1.png' },
      { id: 'local-store', label: 'Local Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2023-07/Hyderabad-Entry-point.jpg' },
      { id: 'electronics-store', label: 'Electronics Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2023-07/electrics-store.png' },
      { id: 'stationery-store', label: 'Stationery Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2023-07/stationery-store.png' },
      { id: 'kids-store', label: 'Kids Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2023-07/kid-store_0.png' },
      { id: 'pharma-store', label: 'Pharma Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2024-06/Pharma-Store_store-icon-1.png' },
      { id: 'sports-store', label: 'Sports Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2024-05/Sports-Store-1.png' },
      { id: 'party-store', label: 'Party Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2024-08/Party-Store-v15.png' },
      { id: 'print-store', label: 'Print Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2023-07/print-store_new_0.png' },
      { id: 'beauty-store', label: 'Beauty Store', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2023-07/beauty-store.png' }
    ]
  },
  {
    id: 'cooking-ideas',
    title: 'Cooking ideas',
    layout: 'carousel',
    items: [
      { id: 'quinoa-upma', label: 'Quinoa Upma', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/assets/search/usecase/quinoa_upma_01.png' },
      { id: 'sambhar-vada', label: 'Sambhar Vada', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/assets/search/usecase/sambar_vada_01.png' },
      { id: 'butter-uttapam', label: 'Butter Uttapam', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/assets/search/usecase/butter_uttapam_01.png' },
      { id: 'butter-masala-dosa', label: 'Butter Masala Dosa', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/assets/search/usecase/butter_masala_dosa_01.png' },
      { id: 'rava-upma', label: 'Rava Upma', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/assets/search/usecase/rava_upma_01.png' },
      { id: 'coconut-chutney', label: 'Coconut Chutney', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/assets/search/usecase/coconut_chutney_01.png' },
      { id: 'mysore-masala-dosa', label: 'Mysore Masala Dosa', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/assets/search/usecase/mysore_masala_dosa_01.png' },
      { id: 'lemon-sevai', label: 'Lemon Sevai (Lemon Vermicelli)', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/assets/search/usecase/lemon_sevai__lemon_vermicelli__03.png' },
      { id: 'ghee-roast-dosa', label: 'Ghee Roast Dosa', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/assets/search/usecase/ghee_roast_dosa_01.png' },
      { id: 'moong-dal-dosa', label: 'Moong Dal Dosa', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/assets/search/usecase/moong_dal_dosa_01.png' }
    ]
  },
  {
    id: 'germ-free-home',
    title: 'A clean and germ-free home',
    layout: 'themed-grid',
    bannerImage: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=720/layout-engine/2024-07/1718624389849-Household-cleaning-essentials-KVI-slice-top.png',
    tileBg: 'bg-[#BCE3FA]',
    items: [
      { id: 'surface-cleaners', label: 'Surface Cleaners', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2024-07/1718624426915-Surface-Cleaners-Fresheners.png' },
      { id: 'cleaning-tools', label: 'Cleaning Tools', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2024-07/1718624437262-Cleaning-Tools-Accessories.png' },
      { id: 'trash-disposal', label: 'Trash Disposal', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2024-07/1718624445022-Trash-Disposal.png' },
      { id: 'cleaning-gadgets', label: 'Cleaning Gadgets', image: 'https://cdn.grofers.com/cdn-cgi/image/f=auto,fit=scale-down,q=70,metadata=none,w=360/layout-engine/2024-07/1718624452674-Smart-Cleaning-Gadgets.png' }
    ]
  }
];

const ALL_CATEGORY_NAMES = BLINKIT_SECTIONS.flatMap((s) => s.items.map((i) => i.label));

export default function ShoppingPage() {
  const { isLoggedIn, isAdmin, loggedInUser, setLoginModalOpen, showToast } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [locationLabel, setLocationLabel] = useState('Boisar, Maharashtra 401501, India');
  const [showLocationMenu, setShowLocationMenu] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const [sellerItems, setSellerItems] = useState<SellerItem[]>([]);
  const [orders, setOrders] = useState<ShoppingOrder[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});

  // Modals
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<'orders' | 'sell' | 'seller-orders' | 'admin'>('orders');
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Sell form state
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemMrp, setItemMrp] = useState('');
  const [itemWeight, setItemWeight] = useState('');
  const [itemCategory, setItemCategory] = useState(ALL_CATEGORY_NAMES[0]);
  const [itemImage, setItemImage] = useState('');
  const [sellerNameInput, setSellerNameInput] = useState('');
  const [sellerPhoneInput, setSellerPhoneInput] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editPriceVal, setEditPriceVal] = useState('');
  const [editMrpVal, setEditMrpVal] = useState('');
  const [editWeightVal, setEditWeightVal] = useState('');

  // Checkout form state
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');

  const userPhoneDigits = (loggedInUser?.phone || '').replace(/\D/g, '').slice(-10);

  useEffect(() => {
    if (loggedInUser?.phone && !buyerPhone) setBuyerPhone(loggedInUser.phone);
    if (loggedInUser?.name && !sellerNameInput) setSellerNameInput(loggedInUser.name);
    if (loggedInUser?.phone && !sellerPhoneInput) setSellerPhoneInput(loggedInUser.phone);
  }, [loggedInUser?.phone, loggedInUser?.name, buyerPhone, sellerNameInput, sellerPhoneInput]);

  useEffect(() => {
    const load = () => {
      try {
        const rawItems = localStorage.getItem(ITEMS_STORAGE_KEY);
        if (rawItems) {
          const parsed = JSON.parse(rawItems);
          if (Array.isArray(parsed)) setSellerItems(parsed);
        }
        const rawOrders = localStorage.getItem(ORDERS_STORAGE_KEY);
        if (rawOrders) {
          const parsedOrders = JSON.parse(rawOrders);
          if (Array.isArray(parsedOrders)) setOrders(parsedOrders);
        }
      } catch (e) {}
    };
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  const persistItems = (next: SellerItem[]) => {
    setSellerItems(next);
    try {
      localStorage.setItem(ITEMS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('storage'));
    } catch (e) {}
  };

  const persistOrders = (next: ShoppingOrder[]) => {
    setOrders(next);
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event('storage'));
    } catch (e) {}
  };

  const areas = [
    'Boisar, Maharashtra 401501, India',
    'Boisar West, Station Road, 401501',
    'Ostwal Empire, Boisar East, 401501',
    'Tarapur MIDC, Boisar, 401506',
    'Navapur Road, Boisar, 401501'
  ];

  const approvedItems = useMemo(
    () => sellerItems.filter((it) => it.status === 'approved'),
    [sellerItems]
  );

  const categoryItems = useMemo(() => {
    if (!selectedCategory) return [];
    const q = searchQuery.trim().toLowerCase();
    return approvedItems.filter((it) => {
      const catMatch = it.category === selectedCategory;
      const qMatch = !q || it.name.toLowerCase().includes(q) || it.sellerName.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [approvedItems, selectedCategory, searchQuery]);

  const myListedItems = useMemo(() => {
    if (!userPhoneDigits) return [];
    return sellerItems.filter((it) => it.sellerPhone.replace(/\D/g, '').slice(-10) === userPhoneDigits);
  }, [sellerItems, userPhoneDigits]);

  const myBuyerOrders = useMemo(() => {
    if (!userPhoneDigits) return [];
    return orders.filter((o) => o.buyerPhone.replace(/\D/g, '').slice(-10) === userPhoneDigits);
  }, [orders, userPhoneDigits]);

  const sellerIncomingOrders = useMemo(() => {
    if (isAdmin) return orders;
    if (!userPhoneDigits) return [];
    return orders.filter((o) =>
      o.items.some((it) => it.sellerPhone.replace(/\D/g, '').slice(-10) === userPhoneDigits)
    );
  }, [orders, userPhoneDigits, isAdmin]);

  const pendingApprovalItems = useMemo(
    () => sellerItems.filter((it) => it.status === 'pending'),
    [sellerItems]
  );

  const isSeller = myListedItems.length > 0 || sellerIncomingOrders.length > 0;

  const cartEntries = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = approvedItems.find((p) => p.id === id);
        return item ? { item, qty } : null;
      })
      .filter(Boolean) as { item: SellerItem; qty: number }[];
  }, [cart, approvedItems]);

  const cartCount = cartEntries.reduce((sum, entry) => sum + entry.qty, 0);
  const cartTotal = cartEntries.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);

  const updateCart = (id: string, delta: number) => {
    setCart((prev) => {
      const nextQty = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev };
      if (nextQty === 0) delete copy[id];
      else copy[id] = nextQty;
      return copy;
    });
  };

  const handleCategoryClick = (label: string) => {
    showToast(`${label} — Coming Soon in Boisar!`, 'info', 3000);
  };

  const handleOpenSellModal = (preselectedCat?: string) => {
    if (!IS_SELL_ENABLED) return;
    if (preselectedCat) setItemCategory(preselectedCat);
    setIsSellModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file, 900, 900, 0.8);
      setItemImage(compressed);
    } catch {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') setItemImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSellSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sName = (sellerNameInput || loggedInUser?.name || '').trim();
    const sPhone = (sellerPhoneInput || loggedInUser?.phone || '').replace(/\D/g, '').slice(-10);
    if (!sName || sPhone.length < 10) {
      showToast('Please enter seller name and 10-digit phone number.', 'error');
      return;
    }
    const priceNum = Number(itemPrice);
    if (!itemName.trim() || !priceNum || priceNum <= 0) {
      showToast('Please enter item name and valid price.', 'error');
      return;
    }
    const newItem: SellerItem = {
      id: `shop-${Date.now()}`,
      name: itemName.trim(),
      price: priceNum,
      mrp: itemMrp ? Number(itemMrp) : undefined,
      weight: itemWeight.trim() || '1 unit',
      category: itemCategory,
      image:
        itemImage.trim() ||
        'https://cdn.grofers.com/app/images/collections/asset_V7_312x360_1776063046796',
      sellerName: sName,
      sellerPhone: sPhone,
      status: 'pending',
      createdAt: Date.now()
    };
    persistItems([newItem, ...sellerItems]);
    setItemName('');
    setItemPrice('');
    setItemMrp('');
    setItemWeight('');
    setItemImage('');
    setIsSellModalOpen(false);
    showToast('Item submitted! Waiting for Admin approval before going live.', 'success', 5000);
  };

  const handleStartEdit = (it: SellerItem) => {
    setEditingItemId(it.id);
    setEditPriceVal(String(it.price));
    setEditMrpVal(it.mrp ? String(it.mrp) : '');
    setEditWeightVal(it.weight || '');
  };

  const handleSaveItemEdit = (itemId: string) => {
    const newPrice = Number(editPriceVal);
    if (!newPrice || newPrice <= 0) {
      showToast('Enter a valid price.', 'error');
      return;
    }
    const next = sellerItems.map((it) =>
      it.id === itemId
        ? {
            ...it,
            price: newPrice,
            mrp: editMrpVal ? Number(editMrpVal) : undefined,
            weight: editWeightVal.trim() || it.weight
          }
        : it
    );
    persistItems(next);
    setEditingItemId(null);
    showToast('Item price & details updated!', 'success');
  };

  const handleDeleteItem = (itemId: string) => {
    const next = sellerItems.filter((it) => it.id !== itemId);
    persistItems(next);
    setCart((prev) => {
      if (!prev[itemId]) return prev;
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });
    showToast('Item removed.', 'success');
  };

  const handleAdminDecision = (itemId: string, decision: 'approved' | 'rejected') => {
    if (!isAdmin) return;
    const next = sellerItems.map((it) => (it.id === itemId ? { ...it, status: decision } : it));
    persistItems(next);
    showToast(`Item ${decision === 'approved' ? 'approved & live in category' : 'rejected'}.`, 'success');
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn || !loggedInUser) {
      setLoginModalOpen(true);
      return;
    }
    if (!deliveryAddress.trim()) {
      showToast('Delivery address is required to place order.', 'error');
      return;
    }
    if (cartEntries.length === 0) return;

    const newOrder: ShoppingOrder = {
      id: `ORD-${Date.now().toString().slice(-5)}`,
      buyerName: loggedInUser.name || 'Customer',
      buyerPhone: buyerPhone.trim() || loggedInUser.phone || '',
      deliveryAddress: deliveryAddress.trim(),
      area: locationLabel,
      items: cartEntries.map(({ item, qty }) => ({
        itemId: item.id,
        name: item.name,
        weight: item.weight,
        price: item.price,
        qty,
        sellerPhone: item.sellerPhone,
        sellerName: item.sellerName,
        category: item.category
      })),
      totalAmount: cartTotal,
      status: 'Scheduled (12 hrs)',
      createdAt: Date.now()
    };

    persistOrders([newOrder, ...orders]);
    setCart({});
    setDeliveryAddress('');
    setIsCheckoutOpen(false);
    setIsAccountOpen(true);
    setAccountTab('orders');
    showToast('Order placed! Delivery scheduled within 12 hours.', 'success', 5000);
  };

  const handleOrderStatusChange = (orderId: string, nextStatus: ShoppingOrder['status']) => {
    const next = orders.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o));
    persistOrders(next);
    showToast(`Order ${orderId} marked as ${nextStatus}.`, 'success');
  };

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return BLINKIT_SECTIONS;
    return BLINKIT_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          section.title.toLowerCase().includes(q)
      )
    })).filter((section) => section.items.length > 0);
  }, [searchQuery]);

  return (
    <div
      className="min-h-screen bg-white text-[#1c1c1c] pb-24"
      style={{ fontFamily: "'Okra', 'Helvetica Neue', Helvetica, Arial, sans-serif" }}
    >
      {/* Pure Blinkit-Style Sticky Header */}
      <header className="relative z-30 bg-white border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-5 pt-3 pb-3 space-y-2.5">
          {/* Top Row: Delivery ETA + Location + Account & Cart */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <Link
                href="/"
                aria-label="Back to Home"
                className="mt-0.5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 shrink-0 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="relative min-w-0">
                <h1 className="text-[15px] sm:text-[19px] font-extrabold text-[#1c1c1c] tracking-tight leading-tight whitespace-nowrap">
                  Delivery in 12 hours
                </h1>
                <button
                  type="button"
                  onClick={() => setShowLocationMenu((prev) => !prev)}
                  className="flex items-center gap-1 text-[11.5px] sm:text-[13px] font-normal text-[#333333] truncate max-w-[195px] sm:max-w-sm mt-0.5 cursor-pointer"
                >
                  <span className="truncate">{locationLabel}</span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-800" />
                </button>

                {showLocationMenu && (
                  <div className="absolute left-0 top-full mt-1.5 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl py-1.5 z-50">
                    {areas.map((area) => (
                      <button
                        key={area}
                        type="button"
                        onClick={() => {
                          setLocationLabel(area);
                          setShowLocationMenu(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs font-semibold hover:bg-emerald-50 transition-colors cursor-pointer ${
                          locationLabel === area ? 'text-[#0c831f] bg-emerald-50/70' : 'text-slate-700'
                        }`}
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Account & Cart in Navbar */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsAccountOpen(true);
                  if (isAdmin && pendingApprovalItems.length > 0) setAccountTab('admin');
                }}
                aria-label="Account, Orders & Seller Management"
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 border-[#1c1c1c] flex items-center justify-center text-[#1c1c1c] hover:bg-slate-50 shrink-0 transition-colors cursor-pointer"
              >
                <User className="w-4 h-4" />
                {(myBuyerOrders.length > 0 || (isAdmin && pendingApprovalItems.length > 0)) && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#0c831f] text-white text-[9px] font-black flex items-center justify-center">
                    {isAdmin ? pendingApprovalItems.length || myBuyerOrders.length : myBuyerOrders.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (cartCount === 0) {
                    showToast('Your cart is empty. Select a category to add items!', 'info');
                    return;
                  }
                  if (!isLoggedIn) {
                    setLoginModalOpen(true);
                    return;
                  }
                  setIsCheckoutOpen(true);
                }}
                aria-label="Cart"
                className="relative inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-full bg-[#0c831f] hover:bg-[#096919] text-white text-xs font-extrabold cursor-pointer transition-colors"
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="hidden sm:inline">Cart</span>
                <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-white text-[#0c831f] text-[10px] font-black flex items-center justify-center">
                  {cartCount}
                </span>
              </button>
            </div>
          </div>

          {/* Search Bar + Sell Item Button directly below Navbar */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#1c1c1c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Search "bread"'
                className="w-full bg-[#f8f8f8] border border-slate-200 rounded-xl pl-10 pr-9 py-2.5 text-[13px] sm:text-[14px] font-medium text-[#1c1c1c] placeholder:text-slate-400 outline-none focus:border-slate-400 focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {IS_SELL_ENABLED && (
              <button
                type="button"
                onClick={() => handleOpenSellModal(selectedCategory || undefined)}
                className="inline-flex items-center gap-1.5 bg-[#0c831f] hover:bg-[#096919] text-white font-bold text-xs sm:text-[13px] px-3.5 py-2.5 rounded-xl shadow-xs shrink-0 cursor-pointer transition-colors"
              >
                <Store className="w-4 h-4" />
                <span>Sell Item</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content: Category Items View OR Pure Blinkit Category Sections */}
      <main className="max-w-5xl mx-auto px-3.5 sm:px-5 pt-4 space-y-6">
        {selectedCategory ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-full cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Categories
                </button>
                <h2 className="text-[16px] sm:text-lg font-extrabold text-[#1c1c1c]">
                  {selectedCategory}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleOpenSellModal(selectedCategory)}
                className="text-xs font-bold text-[#0c831f] hover:underline cursor-pointer"
              >
                + Sell in {selectedCategory}
              </button>
            </div>

            {categoryItems.length === 0 ? (
              <div className="bg-[#f8fafb] border border-slate-200 rounded-2xl p-8 text-center space-y-3">
                <Package className="w-9 h-9 text-slate-400 mx-auto" />
                <p className="text-sm font-bold text-slate-800">
                  No approved items in {selectedCategory} yet.
                </p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Local Boisar sellers can list items here using the Sell Item button. Items go live after Admin approval.
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenSellModal(selectedCategory)}
                  className="inline-flex items-center gap-1.5 bg-[#0c831f] text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Sell Item in {selectedCategory}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {categoryItems.map((item) => {
                  const qty = cart[item.id] || 0;
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-2xl p-2.5 flex flex-col justify-between gap-2 shadow-2xs"
                    >
                      <div>
                        <div className="aspect-square w-full rounded-xl bg-[#f7f9fa] overflow-hidden mb-2 flex items-center justify-center p-2">
                          <img src={item.image} alt={item.name} className="w-full h-full object-contain" />
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                          <Clock className="w-2.5 h-2.5" /> 12 HRS
                        </span>
                        <h3 className="text-xs sm:text-[13px] font-bold text-[#1c1c1c] leading-snug mt-1 line-clamp-2">
                          {item.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">{item.weight}</p>
                        <p className="text-[10px] text-slate-400 truncate">By {item.sellerName}</p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div>
                          <span className="text-sm font-extrabold text-[#1c1c1c]">₹{item.price}</span>
                          {item.mrp && item.mrp > item.price && (
                            <span className="text-[11px] text-slate-400 line-through ml-1">₹{item.mrp}</span>
                          )}
                        </div>

                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => updateCart(item.id, 1)}
                            className="border border-[#0c831f] text-[#0c831f] hover:bg-emerald-50 font-extrabold text-xs px-3.5 py-1.5 rounded-lg cursor-pointer"
                          >
                            ADD
                          </button>
                        ) : (
                          <div className="inline-flex items-center bg-[#0c831f] text-white rounded-lg overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateCart(item.id, -1)}
                              className="px-2 py-1.5 hover:bg-[#096919] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-extrabold">{qty}</span>
                            <button
                              type="button"
                              onClick={() => updateCart(item.id, 1)}
                              className="px-2 py-1.5 hover:bg-[#096919] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : filteredSections.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <p className="text-sm font-bold text-slate-700">No categories match &ldquo;{searchQuery}&rdquo;</p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-bold text-[#0c831f] hover:underline cursor-pointer"
            >
              Show all categories
            </button>
          </div>
        ) : (
          filteredSections.map((section) => {
            if (section.layout === 'themed-grid') {
              return (
                <section key={section.id} className="space-y-3">
                  {section.bannerImage ? (
                    <div className="w-full max-w-md rounded-2xl overflow-hidden">
                      <img src={section.bannerImage} alt={section.title} className="w-full h-auto object-cover" loading="lazy" />
                    </div>
                  ) : (
                    <h2 className="text-[16px] sm:text-[18px] font-extrabold text-[#1c1c1c] tracking-tight">
                      {section.title}
                    </h2>
                  )}
                  <div className="grid grid-cols-4 md:grid-cols-8 gap-2.5 sm:gap-3.5">
                    {section.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleCategoryClick(item.label)}
                        className="group flex flex-col items-center text-center gap-1.5 cursor-pointer bg-transparent"
                      >
                        <div className={`w-full aspect-square rounded-[14px] ${section.tileBg || 'bg-[#BCE3FA]'} overflow-hidden flex items-center justify-center p-1.5`}>
                          <img src={item.image} alt={item.label} loading="lazy" className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" />
                        </div>
                        <span className="text-[11px] sm:text-xs font-semibold leading-[14px] text-[#1c1c1c] line-clamp-2 px-0.5">
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              );
            }

            if (section.layout === 'carousel') {
              return (
                <section key={section.id} className="space-y-3">
                  <h2 className="text-[16px] sm:text-[18px] font-extrabold text-[#1c1c1c] tracking-tight">
                    {section.title}
                  </h2>
                  <div className="flex items-start gap-2.5 sm:gap-3.5 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory">
                    {section.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleCategoryClick(item.label)}
                        className="snap-start shrink-0 w-[82px] sm:w-[104px] group flex flex-col items-center text-center gap-1.5 cursor-pointer bg-transparent"
                      >
                        <div className="w-full aspect-square rounded-[12px] overflow-hidden flex items-center justify-center bg-[#f5f7f8]">
                          <img src={item.image} alt={item.label} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        </div>
                        <span className="text-[11px] sm:text-xs font-semibold leading-[14px] text-[#1c1c1c] line-clamp-2 px-0.5">
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              );
            }

            return (
              <section key={section.id} className="space-y-3">
                <h2 className="text-[16px] sm:text-[18px] font-extrabold text-[#1c1c1c] tracking-tight">
                  {section.title}
                </h2>
                <div className="grid grid-cols-4 md:grid-cols-8 gap-2.5 sm:gap-3.5">
                  {section.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleCategoryClick(item.label)}
                      className="group flex flex-col items-center text-center gap-1.5 cursor-pointer bg-transparent"
                    >
                      <div className={`w-full aspect-square rounded-[14px] ${section.tileBg || 'bg-[#EBF7F8]'} overflow-hidden flex items-center justify-center p-1.5`}>
                        <img src={item.image} alt={item.label} loading="lazy" className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" />
                      </div>
                      <span className="text-[11px] sm:text-xs font-semibold leading-[14px] text-[#1c1c1c] line-clamp-2 px-0.5">
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })
        )}
      </main>

      {/* Sticky Green Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 inset-x-0 z-40 px-3.5">
          <div className="max-w-3xl mx-auto">
            <button
              type="button"
              onClick={() => {
                if (!isLoggedIn) {
                  setLoginModalOpen(true);
                  return;
                }
                setIsCheckoutOpen(true);
              }}
              className="w-full bg-[#0c831f] hover:bg-[#096919] text-white rounded-2xl px-4 py-3 shadow-xl flex items-center justify-between cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5 text-left">
                <ShoppingBag className="w-5 h-5" />
                <div>
                  <p className="text-xs font-bold opacity-90">{cartCount} item(s)</p>
                  <p className="text-sm font-extrabold">₹{cartTotal}</p>
                </div>
              </div>
              <span className="text-sm font-extrabold">Enter Address &amp; Buy →</span>
            </button>
          </div>
        </div>
      )}

      {/* Sell Item Modal */}
      {isSellModalOpen && (
        <div className="fixed inset-0 z-[200] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Sell Item on MajhBoisar</h3>
                <p className="text-[11px] text-slate-500">
                  Admin approves items before they appear in the selected category.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSellModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSellSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Category *</label>
                <select
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#0c831f]"
                >
                  {ALL_CATEGORY_NAMES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Fresh Farm Tomatoes / Basmati Rice"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#0c831f]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="99"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#0c831f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={itemMrp}
                    onChange={(e) => setItemMrp(e.target.value)}
                    placeholder="120"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#0c831f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pack / Weight</label>
                  <input
                    type="text"
                    value={itemWeight}
                    onChange={(e) => setItemWeight(e.target.value)}
                    placeholder="500 g"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#0c831f]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Seller Name *</label>
                  <input
                    type="text"
                    required
                    value={sellerNameInput}
                    onChange={(e) => setSellerNameInput(e.target.value)}
                    placeholder="Your / Shop Name"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#0c831f]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Seller Phone *</label>
                  <input
                    type="tel"
                    required
                    value={sellerPhoneInput}
                    onChange={(e) => setSellerPhoneInput(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#0c831f]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Product Photo</label>
                <div className="flex items-center gap-2.5">
                  <label className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer shrink-0">
                    <Camera className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                  <input
                    type="url"
                    value={itemImage.startsWith('data:') ? '' : itemImage}
                    onChange={(e) => setItemImage(e.target.value)}
                    placeholder="or paste image URL"
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold outline-none focus:border-[#0c831f]"
                  />
                </div>
                {itemImage && (
                  <div className="w-16 h-16 rounded-xl border border-slate-200 p-1 bg-slate-50">
                    <img src={itemImage} alt="Preview" className="w-full h-full object-contain" />
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-[#0c831f] hover:bg-[#096919] text-white font-extrabold text-sm py-3 rounded-xl cursor-pointer transition-colors"
              >
                Submit for Admin Approval
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Checkout / Address Required Modal */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-[200] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Confirm Delivery Address</h3>
                <p className="text-[11px] text-[#0c831f] font-bold">Scheduled Delivery within 12 Hours</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-3 space-y-1.5 border border-slate-100">
              {cartEntries.map(({ item, qty }) => (
                <div key={item.id} className="flex justify-between text-xs font-semibold">
                  <span>{item.name} ({item.weight}) × {qty}</span>
                  <span className="font-extrabold">₹{item.price * qty}</span>
                </div>
              ))}
              <div className="border-t border-slate-200 pt-1.5 flex justify-between text-sm font-extrabold">
                <span>Total</span>
                <span>₹{cartTotal}</span>
              </div>
            </div>

            <form onSubmit={handlePlaceOrder} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Delivery Address *</label>
                <textarea
                  required
                  rows={3}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Flat / House No, Building, Landmark, Boisar..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#0c831f]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Contact Phone *</label>
                <input
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#0c831f]"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#0c831f] hover:bg-[#096919] text-white font-extrabold text-sm py-3 rounded-xl cursor-pointer transition-colors"
              >
                Place Order (₹{cartTotal})
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Account, Orders, Seller Management & Admin Approval Modal */}
      {isAccountOpen && (
        <div className="fixed inset-0 z-[200] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#EBF7F8] flex items-center justify-center text-[#0c831f]">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {isLoggedIn ? loggedInUser?.name || 'MajhBoisar User' : 'Guest User'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {isLoggedIn ? `+91 ${loggedInUser?.phone}` : 'Login to view orders or sell items'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAccountOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isLoggedIn ? (
              <div className="text-center py-6 space-y-3">
                <p className="text-xs font-semibold text-slate-600">
                  Please login to see your orders, track 12-hour delivery, or manage seller listings.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsAccountOpen(false);
                    setLoginModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#0c831f] text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Login Now
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  <button
                    type="button"
                    onClick={() => setAccountTab('orders')}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                      accountTab === 'orders' ? 'bg-[#1c1c1c] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    My Orders ({myBuyerOrders.length})
                  </button>
                  {IS_SELL_ENABLED && (
                    <button
                      type="button"
                      onClick={() => setAccountTab('sell')}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                        accountTab === 'sell' ? 'bg-[#1c1c1c] text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      My Items ({myListedItems.length})
                    </button>
                  )}
                  {(isSeller || isAdmin) && (
                    <button
                      type="button"
                      onClick={() => setAccountTab('seller-orders')}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                        accountTab === 'seller-orders' ? 'bg-[#1c1c1c] text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Order Management ({sellerIncomingOrders.length})
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setAccountTab('admin')}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer inline-flex items-center gap-1 ${
                        accountTab === 'admin' ? 'bg-[#0c831f] text-white' : 'bg-emerald-50 text-[#0c831f]'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Admin ({pendingApprovalItems.length})
                    </button>
                  )}
                </div>

                {accountTab === 'orders' && (
                  <div className="space-y-2.5">
                    {myBuyerOrders.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">No orders placed yet.</p>
                    ) : (
                      myBuyerOrders.map((ord) => (
                        <div key={ord.id} className="border border-slate-200 rounded-2xl p-3 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-slate-900">{ord.id}</span>
                            <span className="text-[10px] font-bold bg-emerald-50 text-[#0c831f] px-2 py-0.5 rounded-full">
                              {ord.status}
                            </span>
                          </div>
                          <div className="text-xs text-slate-700 space-y-0.5">
                            {ord.items.map((it, idx) => (
                              <p key={idx}>{it.name} ({it.weight}) × {it.qty} — ₹{it.price * it.qty}</p>
                            ))}
                          </div>
                          <p className="text-[11px] text-slate-500 flex items-start gap-1">
                            <MapPin className="w-3 h-3 shrink-0 mt-0.5" />
                            <span>{ord.deliveryAddress}</span>
                          </p>
                          <p className="text-xs font-extrabold text-slate-900 pt-1">Total: ₹{ord.totalAmount}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {accountTab === 'sell' && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountOpen(false);
                        handleOpenSellModal();
                      }}
                      className="w-full bg-[#0c831f] text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer"
                    >
                      + Sell New Item
                    </button>
                    {myListedItems.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-4">You haven&apos;t listed any items yet.</p>
                    ) : (
                      myListedItems.map((it) => (
                        <div key={it.id} className="border border-slate-200 rounded-2xl p-2.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img src={it.image} alt={it.name} className="w-11 h-11 rounded-xl object-contain bg-slate-50 p-1 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold truncate">{it.name}</p>
                                <p className="text-[11px] text-slate-500 truncate">{it.category} • ₹{it.price} ({it.weight})</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                                  it.status === 'approved'
                                    ? 'bg-emerald-50 text-[#0c831f]'
                                    : it.status === 'rejected'
                                    ? 'bg-rose-50 text-rose-600'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {it.status}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStartEdit(it)}
                                title="Edit Price / Weight"
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(it.id)}
                                title="Remove Item"
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {editingItemId === it.id && (
                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                              <input
                                type="number"
                                min={1}
                                value={editPriceVal}
                                onChange={(e) => setEditPriceVal(e.target.value)}
                                placeholder="Price ₹"
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold outline-none focus:border-[#0c831f]"
                              />
                              <input
                                type="number"
                                min={1}
                                value={editMrpVal}
                                onChange={(e) => setEditMrpVal(e.target.value)}
                                placeholder="MRP ₹"
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold outline-none focus:border-[#0c831f]"
                              />
                              <input
                                type="text"
                                value={editWeightVal}
                                onChange={(e) => setEditWeightVal(e.target.value)}
                                placeholder="Pack"
                                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs font-bold outline-none focus:border-[#0c831f]"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveItemEdit(it.id)}
                                className="col-span-2 bg-[#0c831f] text-white text-xs font-bold py-1.5 rounded-lg cursor-pointer"
                              >
                                Save Changes
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingItemId(null)}
                                className="bg-slate-100 text-slate-700 text-xs font-bold py-1.5 rounded-lg cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {accountTab === 'seller-orders' && (
                  <div className="space-y-2.5">
                    {sellerIncomingOrders.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">No incoming orders yet.</p>
                    ) : (
                      sellerIncomingOrders.map((ord) => (
                        <div key={ord.id} className="border border-slate-200 rounded-2xl p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-xs font-extrabold">{ord.id}</span>
                              <p className="text-[11px] text-slate-600">{ord.buyerName} • +91 {ord.buyerPhone}</p>
                            </div>
                            <span className="text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded-full">{ord.status}</span>
                          </div>
                          <div className="text-xs text-slate-700">
                            {ord.items.map((it, idx) => (
                              <p key={idx}>{it.name} × {it.qty} (₹{it.price * it.qty})</p>
                            ))}
                          </div>
                          <p className="text-[11px] text-slate-500">Address: {ord.deliveryAddress}</p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(['Confirmed', 'Packed', 'Out for Delivery', 'Delivered'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleOrderStatusChange(ord.id, st)}
                                className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${
                                  ord.status === st
                                    ? 'bg-[#0c831f] text-white border-[#0c831f]'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {accountTab === 'admin' && isAdmin && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                      Pending Seller Items ({pendingApprovalItems.length})
                    </h4>
                    {pendingApprovalItems.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2">No pending items for approval.</p>
                    ) : (
                      pendingApprovalItems.map((it) => (
                        <div key={it.id} className="border border-amber-200 bg-amber-50/40 rounded-2xl p-3 space-y-2">
                          <div className="flex items-center gap-2.5">
                            <img src={it.image} alt={it.name} className="w-11 h-11 rounded-xl object-contain bg-white p-1" />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-extrabold truncate">{it.name}</p>
                              <p className="text-[11px] text-slate-600 truncate">
                                Category: <span className="font-bold">{it.category}</span> • ₹{it.price} ({it.weight})
                              </p>
                              <p className="text-[10px] text-slate-500">
                                Seller: {it.sellerName} (+91 {it.sellerPhone})
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleAdminDecision(it.id, 'approved')}
                              className="flex-1 inline-flex items-center justify-center gap-1 bg-[#0c831f] text-white text-xs font-bold py-1.5 rounded-xl cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminDecision(it.id, 'rejected')}
                              className="flex-1 inline-flex items-center justify-center gap-1 bg-rose-600 text-white text-xs font-bold py-1.5 rounded-xl cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </div>
                        </div>
                      ))
                    )}

                    <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide pt-2 flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5" /> All Shopping Orders ({orders.length})
                    </h4>
                    {orders.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2">No orders yet.</p>
                    ) : (
                      orders.map((ord) => (
                        <div key={ord.id} className="border border-slate-200 rounded-xl p-2.5 text-xs space-y-1">
                          <div className="flex justify-between font-bold">
                            <span>{ord.id} • {ord.buyerName}</span>
                            <span className="text-[#0c831f]">₹{ord.totalAmount} ({ord.status})</span>
                          </div>
                          <p className="text-[11px] text-slate-500">{ord.deliveryAddress}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
