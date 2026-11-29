import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/db';
import { uploadImage } from '@/lib/cloudinary';
import { isAdminRequest, getVerifiedUserPhone } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const isAdmin = isAdminRequest(req);
    const orders = await prisma.adOrder.findMany({
      where: isAdmin ? undefined : { status: 'Approved' },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    const now = new Date();
    const ordersWithExpiry = orders.map((order: any) => {
      const expiryDate = new Date(order.createdAt.getTime() + (order.durationDays * 24 * 60 * 60 * 1000));
      return {
        ...order,
        expiryDate: expiryDate.toISOString(),
        isExpired: now > expiryDate
      };
    });

    return NextResponse.json(ordersWithExpiry, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
      }
    });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const isAdmin = isAdminRequest(req);
    const verifiedPhone = getVerifiedUserPhone(req);
    if (!isAdmin && !verifiedPhone) {
      return NextResponse.json({ error: 'Unauthorized: Login required to submit an ad order.' }, { status: 401 });
    }

    const body = await req.json();
    const {
      businessId,
      businessName,
      title,
      description,
      image,
      placement,
      targetingScope,
      targetCategory,
      durationDays,
      dailyBudget,
      totalCost,
      showTextOverlay,
      targetUrl,
    } = body;

    if (!businessName) {
      return NextResponse.json({ error: 'Missing businessName' }, { status: 400 });
    }

    // Validate integer duration bounds (prevent 0 / negative / decimal / huge tampering)
    const days = Number(durationDays ?? 7);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return NextResponse.json({ error: 'durationDays must be an integer between 1 and 365' }, { status: 400 });
    }

    const safeTargetUrl = targetUrl && /^https?:\/\//i.test(String(targetUrl).trim()) ? String(targetUrl).trim() : null;
    const safePlacement = ['slider', 'results', 'both', 'sponsored'].includes(placement) ? placement : 'sponsored';

    // Recompute authoritative ad pricing server-side from SystemSettings (never trust client price)
    let serverDailyBudget = 100;
    try {
      const settingsRows = await prisma.systemSetting.findMany({
        where: { key: { in: ['baseDailyBudget', 'sliderMultiplier', 'resultsMultiplier', 'allMultiplier', 'sponsoredMultiplier'] } }
      });
      const settingsMap = Object.fromEntries(settingsRows.map(s => [s.key, parseFloat(s.value)]));
      const base = settingsMap.baseDailyBudget || 100;
      const mult =
        safePlacement === 'slider' ? (settingsMap.sliderMultiplier || 2.0)
        : safePlacement === 'results' ? (settingsMap.resultsMultiplier || 1.5)
        : safePlacement === 'both' ? (settingsMap.allMultiplier || 3.0)
        : (settingsMap.sponsoredMultiplier || 1.0);
      serverDailyBudget = Math.round(base * mult);
    } catch {}

    const computedDaily = isAdmin && Number(dailyBudget) > 0 ? Number(dailyBudget) : serverDailyBudget;
    const computedTotal = isAdmin && Number(totalCost) > 0 ? Number(totalCost) : computedDaily * days;

    // Verify business ownership when non-admin submits an ad order
    const targetBizId = Number(businessId) || 1;
    if (!isAdmin && businessId) {
      const biz = await prisma.business.findUnique({ where: { id: targetBizId }, select: { phone: true, createdBy: true } });
      if (biz) {
        const b1 = (biz.createdBy || '').replace(/\D/g, '').slice(-10);
        const b2 = (biz.phone || '').replace(/\D/g, '').slice(-10);
        if (verifiedPhone !== b1 && verifiedPhone !== b2) {
          return NextResponse.json({ error: 'Forbidden: You can only create ad orders for your own business.' }, { status: 403 });
        }
      }
    }

    const uploadedImage = await uploadImage(image);

    const order = await prisma.adOrder.create({
      data: {
        businessId: targetBizId,
        businessName: String(businessName).trim(),
        title: title ? String(title).trim() : '',
        description: description ? String(description).trim() : '',
        image: uploadedImage,
        placement: safePlacement,
        targetingScope: targetingScope || 'both',
        targetCategory: targetCategory || 'All',
        durationDays: days,
        dailyBudget: computedDaily,
        totalCost: computedTotal,
        status: isAdmin ? (body.status || 'Pending') : 'Pending',
        showTextOverlay: showTextOverlay !== undefined ? Boolean(showTextOverlay) : true,
        targetUrl: safeTargetUrl
      }
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
