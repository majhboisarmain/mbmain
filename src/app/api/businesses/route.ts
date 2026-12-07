export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { LRUCache } from 'lru-cache';
import { prisma } from '@/lib/db';
import { uploadImage, uploadGallery } from '@/lib/cloudinary';
import { specialProfiles } from '@/lib/mockProfiles'; // Clean HMR
import { businessSchema } from '@/lib/validations';
import { badRequestResponse, internalServerErrorResponse } from '@/lib/authGuard';
import { expandCategorySearchTerms } from '@/lib/categoryMapping';
import { formatCategoryTitle, getCategorySearchTerms, getCategoryMatchingVariants } from '@/lib/categories';
import { generateBusinessSlug } from '@/lib/slugify';
import { isAdminRequest, getVerifiedUserPhone } from '@/lib/auth';
import { safeExternalUrl } from '@/lib/urlSafety';

// In-memory cache for fast search queries and listing summaries (3m TTL)
export const apiBusinessesCache = new LRUCache<string, any[]>({
  max: 100,
  ttl: 1000 * 60 * 3, // 3 minutes
});

function getHaversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const query = searchParams.get('query');
    const location = searchParams.get('location');
    const isAdmin = searchParams.get('admin') === 'true';
    const showAll = searchParams.get('showAll') === 'true' || isAdmin;
    const summary = searchParams.get('summary') === 'true';
    const premium = searchParams.get('premium') === 'true';
    const minRating = searchParams.get('rating') ? parseFloat(searchParams.get('rating')!) : null;
    // Always serve fresh live database records (avoid stale serverless/CDN cache)
    const isDirectBypass = true;


    const userLatStr = searchParams.get('userLat') || searchParams.get('lat');
    const userLngStr = searchParams.get('userLng') || searchParams.get('lng');
    const userLat = userLatStr ? parseFloat(userLatStr) : null;
    const userLng = userLngStr ? parseFloat(userLngStr) : null;
    const hasUserLocation = userLat !== null && !isNaN(userLat) && userLng !== null && !isNaN(userLng);

    const where: any = {};

    if (!showAll) {
      where.verified = true;
    }

    const andClauses: any[] = [];

    if (category && category !== 'All') {
      const cleanCat = category.trim();
      const formattedTitle = formatCategoryTitle(cleanCat);
      const variants = getCategoryMatchingVariants(cleanCat);

      const categoryOrConditions: any[] = [
        { category: { equals: formattedTitle, mode: 'insensitive' } },
        { category: { in: variants, mode: 'insensitive' } },
        { subcategory: { equals: formattedTitle, mode: 'insensitive' } },
        { subcategory: { in: variants, mode: 'insensitive' } }
      ];

      if (formattedTitle.includes(' ') && formattedTitle.length >= 6) {
        categoryOrConditions.push({ category: { contains: formattedTitle, mode: 'insensitive' } });
      }

      andClauses.push({ OR: categoryOrConditions });

      // Category Isolation: Prevent cross-category bleed
      const lowerCat = formattedTitle.toLowerCase();
      if (lowerCat.includes('garage') || lowerCat.includes('auto garage')) {
        andClauses.push({
          category: { notIn: ['Business Automation', 'Accounting Software Dealers'] }
        });
      } else if (lowerCat.includes('automation')) {
        andClauses.push({
          category: { notIn: ['Auto Garages', 'Car Rentals'] }
        });
      } else if (lowerCat.includes('digital marketing')) {
        andClauses.push({
          category: { notIn: ['Digital Printing', '3D Printing'] }
        });
      } else if (lowerCat.includes('digital printing') || lowerCat.includes('printing')) {
        andClauses.push({
          category: { notIn: ['Digital Marketing', 'Digital Marketing Agencies', 'Web Developers'] }
        });
      } else if (lowerCat.includes('dance') || lowerCat.includes('music')) {
        andClauses.push({
          category: { notIn: ['Loans', 'Loan Consultants', 'Finance', 'Insurance', 'Real Estate', 'Properties', 'Hardware', 'Protein', 'Protein Shop', 'Water Purifier', 'RO Service'] }
        });
      } else if (lowerCat.includes('loan') || lowerCat.includes('finance')) {
        andClauses.push({
          category: { notIn: ['Sports Shops', 'Sports', 'Dance Classes', 'Music Classes', 'Gyms', 'Salons', 'Restaurants', 'Protein', 'Protein Shop', 'Water Purifier', 'RO Service', 'Digital Printing', 'Schools', 'Footwear', 'Eye Opticians', 'Clothing', 'Medical Stores', 'Grocery', 'Electronics', 'Mobile Shops'] }
        });
      } else if (lowerCat.includes('water') || lowerCat.includes('purifier') || lowerCat.includes('ro')) {
        andClauses.push({
          category: { notIn: ['Loans', 'Loan Consultants', 'Finance', 'Dance Classes', 'Music Classes', 'Gyms', 'Salons', 'Restaurants', 'Protein', 'Protein Shop'] }
        });
      } else if (lowerCat.includes('furniture')) {
        andClauses.push({
          category: { notIn: ['Footwear', 'Footwear Stores', 'Shoes', 'Shoe Stores', 'Loans', 'Loan Consultants', 'Finance', 'Dance Classes', 'Music Classes', 'Gyms', 'Salons', 'Restaurants', 'Protein', 'Protein Shop', 'Water Purifier', 'Schools'] }
        });
      } else if (lowerCat.includes('footwear') || lowerCat.includes('shoe')) {
        andClauses.push({
          category: { notIn: ['Furniture', 'Furniture Stores', 'Carpenters', 'Loans', 'Finance', 'Dance Classes', 'Music Classes', 'Gyms', 'Salons', 'Restaurants'] }
        });
      }
    }

    if (premium) {
      where.premium = true;
    }

    if (minRating) {
      where.rating = { gte: minRating };
    }

    if (query) {
      const cleanQuery = query.toLowerCase().trim();
      const rawTokens = cleanQuery.split(/\s+/).filter(t => t.length > 0);
      const stopWords = ['in', 'near', 'me', 'boisar', 'tarapur', 'palghar', 'best', 'top', 'service', 'services', 'majh', 'majha', 'maza', 'majhe', 'maze', 'mazaa', 'majhaa', 'माझं', 'माझा', 'माझे', 'बोईसर'];
      const filteredTokens = rawTokens.filter(t => !stopWords.includes(t));
      const expandedTerms = expandCategorySearchTerms(query);
      const orConditions: any[] = [];

      if (filteredTokens.length > 0) {
        const isMultiWord = filteredTokens.length > 1;

        if (isMultiWord) {
          // For multi-word queries (e.g. "Personal Loan", "Home Loan", "Gold Loan"):
          // 1. EXACT PHRASE match in name/category/description (highest priority)
          orConditions.push({ name: { contains: cleanQuery, mode: 'insensitive' } });
          orConditions.push({ category: { contains: cleanQuery, mode: 'insensitive' } });
          orConditions.push({ description: { contains: cleanQuery, mode: 'insensitive' } });
          orConditions.push({ services: { some: { name: { contains: cleanQuery, mode: 'insensitive' } } } });

          // 2. KEY TOKEN: use only the LAST meaningful non-generic token as the key classifier
          //    e.g. "Personal Loan" -> key = "loan", "Home Loan" -> key = "loan"
          //    This prevents "personal" alone matching gyms with "personal trainer"
          const genericModifiers = ['personal', 'home', 'gold', 'vehicle', 'business', 'education', 'health', 'term', 'travel', 'shop', 'godown', 'life'];
          const keyTokens = filteredTokens.filter(t => !genericModifiers.includes(t));
          const primaryTokens = keyTokens.length > 0 ? keyTokens : filteredTokens;

          primaryTokens.forEach(st => {
            orConditions.push({ name: { contains: st, mode: 'insensitive' } });
            orConditions.push({ category: { contains: st, mode: 'insensitive' } });
            orConditions.push({ services: { some: { name: { contains: st, mode: 'insensitive' } } } });
          });

          // Also check all individual tokens in category and services
          filteredTokens.forEach(st => {
            orConditions.push({ category: { contains: st, mode: 'insensitive' } });
            orConditions.push({ services: { some: { name: { contains: st, mode: 'insensitive' } } } });
          });

          // 3. Expanded terms from category mapping
          expandedTerms.forEach(term => {
            orConditions.push({ category: { contains: term.toLowerCase(), mode: 'insensitive' } });
            orConditions.push({ name: { contains: term.toLowerCase(), mode: 'insensitive' } });
          });
        } else {
          // Single token: search broadly across all fields
          filteredTokens.forEach(st => {
            orConditions.push({ name: { contains: st, mode: 'insensitive' } });
            orConditions.push({ description: { contains: st, mode: 'insensitive' } });
            orConditions.push({ category: { contains: st, mode: 'insensitive' } });
            orConditions.push({ address: { contains: st, mode: 'insensitive' } });
            orConditions.push({
              services: {
                some: {
                  name: { contains: st, mode: 'insensitive' }
                }
              }
            });
          });

          expandedTerms.forEach(term => {
            orConditions.push({ category: { contains: term.toLowerCase(), mode: 'insensitive' } });
            orConditions.push({ name: { contains: term.toLowerCase(), mode: 'insensitive' } });
          });
        }

        if (orConditions.length > 0) {
          andClauses.push({ OR: orConditions });
        }
      }
    }

    if (andClauses.length === 1) {
      where.OR = andClauses[0].OR;
    } else if (andClauses.length > 1) {
      where.AND = andClauses;
    }

    const orderBy = [
      { premium: 'desc' as const },
      { rating: 'desc' as const },
      { views: 'desc' as const }
    ];
    const businesses = summary
      ? (await prisma.business.findMany({
        where,
        select: {
          id: true,
          name: true,
          category: true,
          subcategory: true,
          description: true,
          address: true,
          location: true,
          verified: true,
          premium: true,
          subscription: true,
          rating: true,
          image: true,
          views: true,
          latitude: true,
          longitude: true,
          createdBy: true,
        },
        orderBy,
        take: isDirectBypass ? undefined : 100,
      })).map(business => ({
        ...business,
        reviews: [] as { rating: number }[],
        services: [],
        products: [],
      }))
      : await prisma.business.findMany({
        where,
        include: {
          reviews: {
            orderBy: { createdAt: 'desc' },
            take: 5
          },
          services: true,
          products: true,
          faqs: true
        },
        orderBy,
        take: isDirectBypass ? undefined : 100,
      });

    // Exclude auto-created job-only employer shells so job posts don't appear in Shop/Business directories
    const filteredDirectoryBusinesses = businesses.filter((b: any) => {
      if (b.createdBy === 'JobPostEmployer') return false;
      if (b.category === 'Jobs & Placement' && (b.description || '').includes(' - Hiring for ')) return false;
      return true;
    });

    let result: any[] = filteredDirectoryBusinesses.map(b => {
      const parts = (b.image || '').split('||gallery_sep||');
      let cover = parts[0] || '';
      if (!cover || cover.includes('unsplash.com')) {
        cover = '/majh-boisar-mb-logo.png';
      }
      const cleanDescription = (b.description || '').replace(/\[Created by Admin\]\s*/gi, '').trim();

      let distanceKm: number | null = null;
      if (hasUserLocation && b.latitude != null && b.longitude != null) {
        distanceKm = Math.round(getHaversineDistanceKm(userLat, userLng, b.latitude, b.longitude) * 10) / 10;
      }

      const bSub = b.subscription || 'Free';
      const bIsPaidActive = Boolean(b.premium && bSub !== 'Free');
      const bAllowedLimit = bIsPaidActive 
        ? (bSub === 'Starter' || bSub === 'Basic' ? 25 : 9999) 
        : 5;

      const isManageQuery = showAll;
      const slicedProducts = (b.products || []).slice(0, isManageQuery ? undefined : bAllowedLimit);
      const slicedServices = (b.services || []).slice(0, isManageQuery ? undefined : bAllowedLimit);

      return {
        ...b,
        description: cleanDescription,
        image: cover,
        gallery: parts.slice(1),
        products: slicedProducts,
        services: slicedServices,
        totalProductsCount: (b.products || []).length,
        totalServicesCount: (b.services || []).length,
        catalogLimit: bAllowedLimit,
        isPaidActive: bIsPaidActive,
        distanceKm,
        rating: b.reviews && b.reviews.length > 0
          ? Math.round((b.reviews.reduce((acc: number, r: any) => acc + r.rating, 0) / b.reviews.length) * 10) / 10
          : b.rating
      };
    });

    // --- INJECT SPECIAL PROFILES IF ANY MATCH ---
    if (query) {
      const lowerQuery = query.toLowerCase();
      let matchedSpecial: any[] = [];
      for (const cat in specialProfiles) {
        const catMatches = cat.includes(lowerQuery) || 
                           (lowerQuery.includes('maid') && cat === 'helpers') ||
                           (lowerQuery.includes('kamwali') && cat === 'helpers') ||
                           (lowerQuery.includes('real estate') && cat === 'properties') ||
                           (lowerQuery.includes('cook') && cat === 'helpers');
        
        const profilesInCat = (specialProfiles[cat] || []).filter((p: any) => 
          catMatches || 
          p.name.toLowerCase().includes(lowerQuery) || 
          p.category.toLowerCase().includes(lowerQuery) || 
          p.bio?.toLowerCase().includes(lowerQuery) ||
          p.services?.some((s: string) => s.toLowerCase().includes(lowerQuery))
        );
        matchedSpecial.push(...profilesInCat);
      }

      const mappedSpecials = matchedSpecial.map(foundProfile => ({
        id: foundProfile.id,
        name: foundProfile.name,
        category: foundProfile.category,
        description: foundProfile.bio,
        address: "Boisar, MH",
        phone: foundProfile.phone,
        whatsapp: foundProfile.phone,
        verified: foundProfile.verified ?? true,
        premium: true,
        subscription: foundProfile.subscription || 'Premium',
        rating: foundProfile.rating,
        reviewCount: foundProfile.reviewsCount,
        image: foundProfile.avatar || '',
        gallery: foundProfile.gallery || [],
        location: "Boisar, MH",
        workingHours: "9:00 AM - 8:00 PM",
        views: foundProfile.views || 100,
        services: (foundProfile.services || []).map((s: string, idx: number) => ({ id: idx, name: s })),
        listingType: foundProfile.listingType || 'agent',
        videos: foundProfile.videos || [],
        distanceKm: null
      }));

      result = [...result, ...mappedSpecials];
    }

    // Explicit text location filter
    if (location && location !== 'All') {
      result.sort((a, b) => {
        const aMatches = a.location?.toLowerCase().includes(location.toLowerCase());
        const bMatches = b.location?.toLowerCase().includes(location.toLowerCase());
        
        if (aMatches && !bMatches) return -1;
        if (!aMatches && bMatches) return 1;
        return 0;
      });
    }

    // Smart Ranking:
    const isFeatured = (b: any) => Boolean(b.premium || (b.subscription && b.subscription !== 'Free'));

    // Scenario 2: GPS User Location provided
    if (hasUserLocation) {
      const MAX_RADIUS_KM = 1.0;
      const withinRadius = result.filter(b => b.distanceKm !== null && b.distanceKm <= MAX_RADIUS_KM);
      const outsideRadius = result.filter(b => b.distanceKm === null || b.distanceKm > MAX_RADIUS_KM);

      if (withinRadius.length > 0) {
        // Sort 1km businesses: Featured/Subscribed first, then nearest distance, then rating & views
        withinRadius.sort((a, b) => {
          const featA = isFeatured(a);
          const featB = isFeatured(b);
          if (featA && !featB) return -1;
          if (!featA && featB) return 1;
          if ((a.distanceKm ?? 999) !== (b.distanceKm ?? 999)) {
            return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
          }
          if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
          return (b.views || 0) - (a.views || 0);
        });

        // Sort outside 1km businesses: Featured/Subscribed first, then rating & views
        outsideRadius.sort((a, b) => {
          const featA = isFeatured(a);
          const featB = isFeatured(b);
          if (featA && !featB) return -1;
          if (!featA && featB) return 1;
          if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
          return (b.views || 0) - (a.views || 0);
        });

        result = [...withinRadius, ...outsideRadius];
      } else {
        // No businesses in 1km -> Featured/Subscribed first, then rating & views
        result.sort((a, b) => {
          const featA = isFeatured(a);
          const featB = isFeatured(b);
          if (featA && !featB) return -1;
          if (!featA && featB) return 1;
          if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
          return (b.views || 0) - (a.views || 0);
        });
      }
    } else {
      // Scenario 1: Google Direct Search / Category / Organic Traffic -> Featured/Subscribed first, then Rating DESC, Views DESC
      result.sort((a, b) => {
        const featA = isFeatured(a);
        const featB = isFeatured(b);
        if (featA && !featB) return -1;
        if (!featA && featB) return 1;
        if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
        if ((b.views || 0) !== (a.views || 0)) return (b.views || 0) - (a.views || 0);
        return 0;
      });
    }

    const cacheControlHeader = 'no-store, no-cache, must-revalidate, proxy-revalidate';

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': cacheControlHeader,
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
  } catch (error: any) {
    return internalServerErrorResponse('/api/businesses GET', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    apiBusinessesCache.clear(); // Invalidate listing caches
    const body = await request.json();


    // Server-side Zod validation
    const validationResult = businessSchema.safeParse(body);
    if (!validationResult.success) {
      return badRequestResponse(
        validationResult.error.issues[0].message,
        validationResult.error.flatten()
      );
    }

    const { name, category, description, address, phone, whatsapp, website, email, instagram, facebook, youtube, googleMaps, image, location, workingHours } = body;

    // Resilient image processing - never fail listing if photo upload fails
    let uploadedLogo: string | null = null;
    let uploadedCover: string | null = null;
    let uploadedGallery: string[] = [];

    try {
      uploadedLogo = await uploadImage(image);
    } catch (e) {
      console.warn('Logo upload warning:', e);
    }

    try {
      uploadedCover = body.coverImage ? await uploadImage(body.coverImage) : null;
    } catch (e) {
      console.warn('Cover upload warning:', e);
    }

    try {
      uploadedGallery = await uploadGallery(body.gallery);
    } catch (e) {
      console.warn('Gallery upload warning:', e);
    }

    const assembledImages = [uploadedLogo || '/majh-boisar-mb-logo.png'];
    if (uploadedCover) assembledImages.push(uploadedCover);
    if (uploadedGallery.length > 0) {
      assembledImages.push(...uploadedGallery.filter((g: string) => g !== uploadedLogo && g !== uploadedCover));
    }
    const finalImage = assembledImages.join('||gallery_sep||') || '/majh-boisar-mb-logo.png';

    const cleanDesc = (description || '').replace(/\[Created by Admin\]\s*/gi, '').trim() || `${name} in Boisar`;

    const verifiedUserPhone = getVerifiedUserPhone(request);
    const adminPhoneEnv = (process.env.ADMIN_PHONE || '9307294733').replace(/\D/g, '').slice(-10);
    const isAdminCaller = isAdminRequest(request) || (Boolean(verifiedUserPhone) && verifiedUserPhone === adminPhoneEnv);

    let finalCategory = category || 'Other';
    if (!isAdminCaller) {
      const protectedLoans = ['home loan', 'personal loan', 'business loan', 'gold loan', 'vehicle loan', 'education loan'];
      const protectedIns = ['health insurance', 'life insurance', 'vehicle insurance', 'home insurance', 'travel insurance', 'shop & commercial insurance'];
      if (protectedLoans.includes((category || '').toLowerCase())) {
        finalCategory = 'Loan Consultants';
      } else if (protectedIns.includes((category || '').toLowerCase())) {
        finalCategory = 'Insurance Agents';
      }
    }

    // Auto-generate clean unique slug for Local SEO
    let baseSlug = generateBusinessSlug(name, location || 'Boisar');
    let candidateSlug = baseSlug;
    let counter = 2;
    try {
      while (await prisma.business.findUnique({ where: { slug: candidateSlug }, select: { id: true } })) {
        candidateSlug = `${baseSlug}-${counter}`;
        counter++;
      }
    } catch {
      candidateSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    const cleanPhone = (phone || whatsapp || '9307294733').toString().trim();
    const cleanWhatsapp = (whatsapp || phone || '9307294733').toString().trim();
    const cleanAddress = (address || location || 'Boisar, Maharashtra').toString().trim();
    const cleanOwnerPhone = (isAdminCaller ? (body.ownerPhone || body.phone || body.whatsapp || verifiedUserPhone || '') : (verifiedUserPhone || body.ownerPhone || body.phone || body.whatsapp || '')).toString().replace(/\D/g, '').slice(-10);

    // Enforce strict 1-Business per Mobile Number rule (except verified Admin session)
    if (!isAdminCaller) {
      const phoneDigits = cleanPhone.replace(/\D/g, '').slice(-10);
      const whatsappDigits = cleanWhatsapp.replace(/\D/g, '').slice(-10);
      const ownerDigits = cleanOwnerPhone.replace(/\D/g, '').slice(-10);

      const checkPhones = Array.from(new Set([phoneDigits, whatsappDigits, ownerDigits].filter(p => p && p.length === 10)));

      if (checkPhones.length > 0) {
        const candidates = await prisma.business.findMany({
          where: {
            OR: checkPhones.flatMap(p => [
              { phone: { contains: p } },
              { whatsapp: { contains: p } },
              { createdBy: p }
            ])
          },
          select: { id: true, name: true, phone: true, category: true, description: true, createdBy: true }
        });

        const existingBiz = candidates.find(b => {
          if (b.createdBy === 'JobPostEmployer') return false;
          if (b.category === 'Jobs & Placement' && (b.description || '').includes(' - Hiring for ')) return false;
          return true;
        });

        if (existingBiz) {
          return badRequestResponse(
            `Is mobile number (${checkPhones[0]}) se already ek business ("${existingBiz.name}") registered hai. Ek mobile number se sirf ek hi business list ho sakta hai.`
          );
        }
      }
    }

    const parsedLat = (body.latitude != null && !isNaN(parseFloat(body.latitude))) ? parseFloat(body.latitude) : null;
    const parsedLng = (body.longitude != null && !isNaN(parseFloat(body.longitude))) ? parseFloat(body.longitude) : null;
    const subPlan = isAdminCaller ? (body.subscription || 'Admin Created') : 'Free';
    const isBizVerified = isAdminCaller ? (body.verified !== undefined ? Boolean(body.verified) : true) : false;
    const isBizIndexable = isAdminCaller ? (body.isIndexable !== undefined ? Boolean(body.isIndexable) : isBizVerified) : false;
    const isBizPremium = isAdminCaller ? (body.premium !== undefined ? Boolean(body.premium) : subPlan !== 'Free') : false;
    const initialRating = isAdminCaller && body.rating !== undefined ? parseFloat(body.rating) : 0;

    let business: any;
    try {
      business = await prisma.business.create({
        data: {
          slug: candidateSlug,
          name: name.trim(),
          category: finalCategory,
          subcategory: body.subcategory || null,
          locality: body.locality || location || 'Boisar',
          pincode: body.pincode || '401501',
          state: body.state || 'Maharashtra',
          description: cleanDesc,
          address: cleanAddress,
          phone: cleanPhone,
          whatsapp: cleanWhatsapp,
          website: safeExternalUrl(website),
          email: email || null,
          instagram: safeExternalUrl(instagram),
          facebook: safeExternalUrl(facebook),
          youtube: safeExternalUrl(youtube),
          googleMaps: safeExternalUrl(googleMaps),
          image: finalImage,
          location: location || 'Boisar',
          latitude: parsedLat,
          longitude: parsedLng,
          subscription: subPlan,
          hasHomeDelivery: body.hasHomeDelivery === true || body.hasHomeDelivery === 'true',
          verified: isBizVerified,
          isIndexable: isBizIndexable,
          premium: isBizPremium,
          rating: initialRating,
          createdBy: isAdminCaller ? (cleanOwnerPhone || 'Admin') : (cleanOwnerPhone || null)
        }
      });
    } catch (createErr: any) {
      console.warn('Prisma create with createdBy failed, retrying without createdBy:', createErr?.message);
      business = await prisma.business.create({
        data: {
          slug: candidateSlug,
          name: name.trim(),
          category: finalCategory,
          subcategory: body.subcategory || null,
          locality: body.locality || location || 'Boisar',
          pincode: body.pincode || '401501',
          state: body.state || 'Maharashtra',
          description: cleanDesc,
          address: cleanAddress,
          phone: cleanPhone,
          whatsapp: cleanWhatsapp,
          website: safeExternalUrl(website),
          email: email || null,
          instagram: safeExternalUrl(instagram),
          facebook: safeExternalUrl(facebook),
          youtube: safeExternalUrl(youtube),
          googleMaps: safeExternalUrl(googleMaps),
          image: finalImage,
          location: location || 'Boisar',
          latitude: parsedLat,
          longitude: parsedLng,
          workingHours: workingHours || '9:00 AM - 9:00 PM',
          subscription: subPlan,
          verified: isBizVerified,
          isIndexable: isBizIndexable,
          premium: isBizPremium,
          rating: initialRating
        }
      });
    }

    const parts = (business.image || '').split('||gallery_sep||');
    const result = {
      ...business,
      image: parts[0] || '',
      gallery: parts.slice(1),
      leads: [],
      reviews: [],
      products: [],
      services: [],
      faqs: []
    };

    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    console.error('Error in POST /api/businesses:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to create business listing. Please try again.' },
      { status: 500 }
    );
  }
}
