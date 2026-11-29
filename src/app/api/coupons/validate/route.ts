import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getVerifiedUserPhone, isAdminRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const ACTIVE_COUPONS: Record<string, { discountPercent: number; maxUsesPerUser: number }> = {
  MAJHBOISAR99: { discountPercent: 100, maxUsesPerUser: 1 },
};

/**
 * Validates and records single-use coupon redemption per verified user server-side.
 */
export async function POST(request: NextRequest) {
  try {
    const isAdmin = isAdminRequest(request);
    const verifiedPhone = getVerifiedUserPhone(request);
    if (!isAdmin && !verifiedPhone) {
      return NextResponse.json({ valid: false, error: 'Login required to apply coupon.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const rawCode = String(body?.code || '').trim().toUpperCase();
    const coupon = ACTIVE_COUPONS[rawCode];

    if (!coupon) {
      return NextResponse.json({ valid: false, error: 'Invalid or expired coupon code.' }, { status: 400 });
    }

    const targetPhone = verifiedPhone || 'admin';
    const usageKey = `coupon_redeemed_${rawCode}_${targetPhone}`;

    // Single-use enforcement per user (unless Admin)
    if (!isAdmin) {
      const existing = await prisma.systemSetting.findUnique({ where: { key: usageKey } });
      if (existing) {
        return NextResponse.json(
          { valid: false, error: 'This coupon has already been used on your account.' },
          { status: 409 }
        );
      }

      await prisma.systemSetting.create({
        data: { key: usageKey, value: JSON.stringify({ code: rawCode, phone: targetPhone, redeemedAt: new Date().toISOString() }) },
      });
    }

    return NextResponse.json({
      valid: true,
      code: rawCode,
      discountPercent: coupon.discountPercent,
    });
  } catch (error: any) {
    return NextResponse.json({ valid: false, error: 'Unable to validate coupon.' }, { status: 500 });
  }
}
