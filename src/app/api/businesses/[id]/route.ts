import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { uploadImage, uploadGallery } from '@/lib/cloudinary';
import { specialProfiles } from '@/lib/mockProfiles';
import { apiBusinessesCache } from '../route';
import { isAdminRequest, getVerifiedUserPhone } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const businessId = parseInt(id);

    // 1. First try finding in Prisma Database (by ID or by Slug)
    try {
      const business = await prisma.business.findFirst({
        where: !isNaN(businessId) ? { id: businessId } : { slug: id },
        include: {
          reviews: { orderBy: { createdAt: 'desc' } },
          services: true,
          products: true,
          faqs: true,
          leads: { orderBy: { createdAt: 'desc' } }
        }
      });

      if (business) {
        const shouldTrackView = request.nextUrl.searchParams.get('trackView') === 'true';
        if (shouldTrackView) {
          // Increment view count asynchronously only on actual user profile visit
          prisma.business.update({
            where: { id: business.id },
            data: { views: { increment: 1 } }
          }).catch(() => {});
        }

        const parts = (business.image || '').split('||gallery_sep||');
        
        const isManage = request.nextUrl.searchParams.get('manage') === 'true';
        const sub = business.subscription || 'Free';
        const isPaidActive = Boolean(business.premium && sub !== 'Free');
        const allowedCatalogLimit = isPaidActive 
          ? (sub === 'Starter' || sub === 'Basic' ? 25 : 9999) 
          : 5;

        const publicProducts = (business.products || []).slice(0, isManage ? undefined : allowedCatalogLimit);
        const publicServices = (business.services || []).slice(0, isManage ? undefined : allowedCatalogLimit);

        return NextResponse.json({
          ...business,
          image: parts[0] || "",
          gallery: parts.slice(1),
          products: publicProducts,
          services: publicServices,
          allProducts: business.products || [],
          allServices: business.services || [],
          totalProductsCount: (business.products || []).length,
          totalServicesCount: (business.services || []).length,
          catalogLimit: allowedCatalogLimit,
          isPaidActive
        }, {
          headers: {
            'Cache-Control': isManage 
              ? 'no-store, no-cache, must-revalidate' 
              : 'public, s-maxage=60, stale-while-revalidate=300'
          }
        });
      }
    } catch (dbErr) {
      console.warn('Prisma DB business lookup error, checking fallback profiles:', dbErr);
    }

    // 2. Secondary Lookup: Check specialProfiles / mock profiles
    let foundProfile: any = null;
    for (const cat in specialProfiles) {
      const match = specialProfiles[cat].find((p: any) => p.id === businessId);
      if (match) {
        foundProfile = match;
        break;
      }
    }

    if (foundProfile) {
      return NextResponse.json({
        id: foundProfile.id,
        name: foundProfile.name,
        category: foundProfile.category,
        description: foundProfile.bio || foundProfile.description || 'Verified Business in Boisar',
        address: foundProfile.address || "Boisar, MH",
        phone: foundProfile.phone || "9820098200",
        whatsapp: foundProfile.phone || "9820098200",
        verified: foundProfile.verified ?? true,
        premium: true,
        subscription: foundProfile.subscription || 'Premium',
        rating: foundProfile.rating || 4.8,
        reviewCount: foundProfile.reviewsCount || (foundProfile.reviews ? foundProfile.reviews.length : 12),
        image: foundProfile.avatar || foundProfile.image || "",
        gallery: foundProfile.gallery || [],
        location: foundProfile.location || "Boisar, MH",
        workingHours: "9:00 AM - 8:00 PM",
        views: foundProfile.views || 142,
        services: (foundProfile.services || []).map((s: any, idx: number) => typeof s === 'string' ? { id: idx, name: s } : s),
        products: foundProfile.products || [],
        faqs: [],
        reviews: (foundProfile.reviews || []).map((r: any, idx: number) => ({
          id: idx,
          userName: r.user || r.userName || 'Local Customer',
          rating: r.rating || 5,
          comment: r.comment || 'Great experience!',
          createdAt: new Date().toISOString()
        })),
        listingType: foundProfile.listingType || 'agent',
        videos: foundProfile.videos || []
      });
    }

    return NextResponse.json({ error: 'Business profile not found' }, { status: 404 });
  } catch (error: any) {
    console.error('Error fetching business detail:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    let targetId = parseInt(id);
    if (isNaN(targetId)) {
      const b = await prisma.business.findUnique({ where: { slug: id }, select: { id: true } });
      if (b) targetId = b.id;
    }
    const body = await request.json();

    if (!targetId || isNaN(targetId)) {
      return NextResponse.json({ error: 'Invalid business ID' }, { status: 400 });
    }
    const businessId = targetId;

    const {
      name,
      category,
      description,
      address,
      phone,
      whatsapp,
      website,
      email,
      instagram,
      facebook,
      youtube,
      googleMaps,
      workingHours,
      location,
      subscription,
      premium,
      verified,
      image,
      phoneClicks,
      whatsappClicks,
      directionClicks,
      websiteClicks
    } = body;

    const PROTECTED_HOMEPAGE_SERVICES = [
      'Home Loan',
      'Personal Loan',
      'Business Loan',
      'Gold Loan',
      'Vehicle Loan',
      'Education Loan',
      'Health Insurance',
      'Life Insurance',
      'Vehicle Insurance',
      'Home Insurance',
      'Travel Insurance',
      'Shop & Commercial Insurance'
    ];

    const isAdmin = isAdminRequest(request);

    // Safe atomic click counter path: returns early so it can never mutate business fields or ownership
    const isClickOnly =
      (phoneClicks !== undefined || whatsappClicks !== undefined || directionClicks !== undefined || websiteClicks !== undefined) &&
      name === undefined &&
      phone === undefined &&
      category === undefined &&
      description === undefined &&
      address === undefined &&
      body.createdBy === undefined &&
      body.verified === undefined &&
      body.premium === undefined &&
      body.subscription === undefined &&
      body.services === undefined;

    if (isClickOnly && !isAdmin) {
      const clickInc: any = {};
      if (phoneClicks !== undefined) clickInc.phoneClicks = { increment: 1 };
      if (whatsappClicks !== undefined) clickInc.whatsappClicks = { increment: 1 };
      if (directionClicks !== undefined) clickInc.directionClicks = { increment: 1 };
      if (websiteClicks !== undefined) clickInc.websiteClicks = { increment: 1 };
      const updatedClicks = await prisma.business.update({
        where: { id: businessId },
        data: clickInc,
        select: { id: true, phoneClicks: true, whatsappClicks: true, directionClicks: true, websiteClicks: true },
      });
      return NextResponse.json(updatedClicks);
    }

    // Ownership verification: Prevent IDOR (only verified OTP session matching owner or Admin JWT can update listing)
    if (!isAdmin) {
      const existingBiz = await prisma.business.findUnique({
        where: { id: businessId },
        select: { id: true, phone: true, createdBy: true }
      });

      if (!existingBiz) {
        return NextResponse.json({ error: 'Business not found' }, { status: 404 });
      }

      const createdByDigits = (existingBiz.createdBy || '').replace(/\D/g, '').slice(-10);
      const phoneDigits = (existingBiz.phone || '').replace(/\D/g, '').slice(-10);
      const verifiedCallerPhone = getVerifiedUserPhone(request);

      const isAuthorized = Boolean(
        verifiedCallerPhone && (
          (createdByDigits && verifiedCallerPhone === createdByDigits) ||
          (phoneDigits && verifiedCallerPhone === phoneDigits)
        )
      );

      if (!isAuthorized) {
        return NextResponse.json(
          { error: 'Forbidden: Verified owner session or Admin privileges required to modify this business.' },
          { status: 403 }
        );
      }
    }

    // Build update object based on what was passed
    const data: any = {};
    if (name !== undefined) data.name = name;
    if (category !== undefined) {
      let finalCat = category;
      // If not admin, protect homepage loan/insurance categories from direct self-assignment
      if (!isAdmin) {
        const isProtectedLoan = ['home loan', 'personal loan', 'business loan', 'gold loan', 'vehicle loan', 'education loan'].includes((category || '').toLowerCase());
        const isProtectedIns = ['health insurance', 'life insurance', 'vehicle insurance', 'home insurance', 'travel insurance', 'shop & commercial insurance'].includes((category || '').toLowerCase());
        if (isProtectedLoan) finalCat = 'Loan Consultants';
        else if (isProtectedIns) finalCat = 'Insurance Agents';
      }
      data.category = finalCat;
    }
    if (description !== undefined) data.description = description;
    if (address !== undefined) data.address = address;
    if (phone !== undefined) data.phone = phone;
    if (whatsapp !== undefined) data.whatsapp = whatsapp;
    if (website !== undefined) data.website = website;
    if (email !== undefined) data.email = email;
    if (instagram !== undefined) data.instagram = instagram;
    if (facebook !== undefined) data.facebook = facebook;
    if (youtube !== undefined) data.youtube = youtube;
    if (googleMaps !== undefined) data.googleMaps = googleMaps;
    if (workingHours !== undefined) data.workingHours = workingHours;
    if (location !== undefined) data.location = location;
    if (image !== undefined || body.coverImage !== undefined || body.gallery !== undefined) {
      const existing = await prisma.business.findUnique({ where: { id: businessId } });
      const currentParts = existing?.image ? existing.image.split('||gallery_sep||') : [];
      
      let mainLogo = currentParts[0] || '';
      if (image !== undefined && image !== null) {
        mainLogo = (await uploadImage(image)) || mainLogo;
      } else if (body.coverImage !== undefined && body.coverImage !== null) {
        mainLogo = (await uploadImage(body.coverImage)) || mainLogo;
      }

      let galleryPhotos = currentParts.slice(1);
      if (body.gallery !== undefined && Array.isArray(body.gallery)) {
        const uploaded = await uploadGallery(body.gallery);
        galleryPhotos = uploaded.filter((img: string) => img && img !== mainLogo);
      }

      const assembled = [mainLogo, ...galleryPhotos].filter(Boolean);
      data.image = assembled.join('||gallery_sep||');
    }
    // Privilege Escalation Guard: Only Admin can grant premium, verified, or change subscription tier directly
    if (isAdmin) {
      if (subscription !== undefined) {
        data.subscription = subscription;
        const isPaidSub = Boolean(subscription && subscription !== 'Free');
        data.premium = isPaidSub;
      }
      if (premium !== undefined) data.premium = premium;
      if (data.subscription && data.subscription !== 'Free') {
        data.premium = true;
      }
      if (verified !== undefined) {
        data.verified = verified;
        data.isIndexable = verified; // Auto-sync Google indexing with verified/hold status
      }
    }
    if (body.hasHomeDelivery !== undefined) data.hasHomeDelivery = body.hasHomeDelivery === true || body.hasHomeDelivery === 'true';
    
    // Support setting or incrementing clicks & views (Admin only for arbitrary overrides)
    if (isAdmin) {
      if (body.views !== undefined) data.views = body.views;
      if (phoneClicks !== undefined) data.phoneClicks = phoneClicks;
      if (whatsappClicks !== undefined) data.whatsappClicks = whatsappClicks;
      if (directionClicks !== undefined) data.directionClicks = directionClicks;
      if (websiteClicks !== undefined) data.websiteClicks = websiteClicks;
      // Admin: assign/update business owner phone (used for dashboard login)
      if (body.createdBy !== undefined) data.createdBy = body.createdBy ? body.createdBy.toString().replace(/\D/g, '').slice(-10) : null;
    }

    // Sync services if provided
    if (body.services !== undefined && Array.isArray(body.services)) {
      let validServices = body.services
        .map((s: any) => typeof s === 'string' ? s.trim() : (s?.name || '').trim())
        .filter(Boolean);

      // If not admin, do not allow regular businesses to self-assign protected homepage loan/insurance services
      if (!isAdmin) {
        const existingServices = await prisma.service.findMany({ where: { businessId } });
        const existingProtected = existingServices
          .filter(s => PROTECTED_HOMEPAGE_SERVICES.some(p => p.toLowerCase() === s.name.toLowerCase()))
          .map(s => s.name);

        validServices = validServices.filter((s: string) => {
          const isProtected = PROTECTED_HOMEPAGE_SERVICES.some(p => p.toLowerCase() === s.toLowerCase());
          if (!isProtected) return true;
          return existingProtected.some(ep => ep.toLowerCase() === s.toLowerCase());
        });
      }

      await prisma.service.deleteMany({ where: { businessId } });
      if (validServices.length > 0) {
        await prisma.service.createMany({
          data: validServices.map((name: string) => ({
            businessId,
            name
          }))
        });
      }
    }

    const updated = await prisma.business.update({
      where: { id: businessId },
      data,
      include: {
        services: true,
        products: true,
        faqs: true
      }
    });

    const parts = updated.image.split('||gallery_sep||');
    const result = {
      ...updated,
      image: parts[0],
      gallery: parts.slice(1)
    };
    apiBusinessesCache.clear();
    try {
      revalidatePath(`/business/${updated.slug || updated.id}`);
      if (updated.category) {
        revalidatePath(`/category/${updated.category.toLowerCase().replace(/\s+/g, '-')}`);
      }
    } catch (_) {}
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error updating business:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!isAdminRequest(request)) {
      return NextResponse.json({ error: 'Unauthorized: Admin privileges required' }, { status: 401 });
    }

    const { id } = await params;
    let targetId = parseInt(id);
    if (isNaN(targetId)) {
      const b = await prisma.business.findUnique({ where: { slug: id }, select: { id: true } });
      if (b) targetId = b.id;
    }

    if (!targetId || isNaN(targetId)) {
      return NextResponse.json({ error: 'Invalid business ID' }, { status: 400 });
    }
    const businessId = targetId;

    // Delete related records safely
    await prisma.jobApplication.deleteMany({ where: { job: { businessId } } }).catch(() => {});
    await prisma.job.deleteMany({ where: { businessId } }).catch(() => {});
    await prisma.review.deleteMany({ where: { businessId } }).catch(() => {});
    await prisma.service.deleteMany({ where: { businessId } }).catch(() => {});
    await prisma.product.deleteMany({ where: { businessId } }).catch(() => {});
    await prisma.fAQ.deleteMany({ where: { businessId } }).catch(() => {});
    await prisma.lead.deleteMany({ where: { businessId } }).catch(() => {});
    await prisma.adOrder.deleteMany({ where: { businessId } }).catch(() => {});

    // Delete the business itself
    await prisma.business.delete({ where: { id: businessId } });

    apiBusinessesCache.clear();
    return NextResponse.json({ message: 'Business deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting business:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete business' }, { status: 500 });
  }
}
