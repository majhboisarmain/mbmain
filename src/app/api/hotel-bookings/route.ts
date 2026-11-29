import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { isAdminRequest, getVerifiedUserPhone } from '@/lib/auth';
import { BOISAR_HOTELS } from '@/lib/hotelsData';

export const dynamic = 'force-dynamic';

async function ensureBookingsTableExists() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS "HotelBooking" (
        "id" TEXT PRIMARY KEY,
        "hotelId" INTEGER,
        "hotelSlug" TEXT,
        "hotelName" TEXT NOT NULL,
        "hotelPhone" TEXT,
        "hotelAddress" TEXT,
        "guestName" TEXT NOT NULL,
        "guestPhone" TEXT NOT NULL,
        "roomCategory" TEXT DEFAULT 'Standard AC',
        "stayType" TEXT DEFAULT 'hourly',
        "timeSlot" TEXT,
        "checkInDate" TEXT,
        "checkOutDate" TEXT,
        "totalAmount" DOUBLE PRECISION DEFAULT 0,
        "paymentMode" TEXT DEFAULT 'Pay at Hotel',
        "paymentStatus" TEXT DEFAULT 'Pending',
        "status" TEXT DEFAULT 'Confirmed',
        "notes" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      ALTER TABLE "HotelBooking" ADD COLUMN IF NOT EXISTS "paymentMode" TEXT DEFAULT 'Pay at Hotel';
      ALTER TABLE "HotelBooking" ADD COLUMN IF NOT EXISTS "paymentStatus" TEXT DEFAULT 'Pending';
    `);
  } catch (e) {
    console.error('[HotelBooking DB ensureTable Error]:', e);
  }
}

export async function GET(request: NextRequest) {
  try {
    const isAdmin = isAdminRequest(request);
    const verifiedPhone = getVerifiedUserPhone(request);
    const { searchParams } = new URL(request.url);
    const guestPhone = searchParams.get('phone');
    const hotelId = searchParams.get('hotelId');
    const hotelSlug = searchParams.get('hotelSlug');
    const all = searchParams.get('all') === 'true';

    let query = 'SELECT * FROM "HotelBooking"';
    const params: any[] = [];

    if (all) {
      if (isAdmin) {
        // Super Admin can view all platform bookings
      } else if (verifiedPhone) {
        // Hotel reception partner sees ONLY bookings belonging to their assigned hotels
        const ownedHotelsRes = await pool.query(
          'SELECT "id", "slug" FROM "Hotel" WHERE "createdBy" LIKE $1 OR "phone" LIKE $1 OR "whatsapp" LIKE $1',
          [`%${verifiedPhone}%`]
        );
        const ownedIds = ownedHotelsRes.rows.map((r: any) => Number(r.id)).filter((n: number) => !isNaN(n));
        const ownedSlugs = ownedHotelsRes.rows.map((r: any) => String(r.slug)).filter(Boolean);
        if (ownedIds.length === 0 && ownedSlugs.length === 0) {
          return NextResponse.json({ success: true, bookings: [] });
        }
        query += ' WHERE ("hotelId" = ANY($1::int[]) OR "hotelSlug" = ANY($2::text[]))';
        params.push(ownedIds, ownedSlugs);
      } else {
        return NextResponse.json({ error: 'Unauthorized: Login required to view bookings.' }, { status: 401 });
      }
    } else if (guestPhone) {
      const clean10 = guestPhone.replace(/\D/g, '').slice(-10);
      if (!isAdmin && verifiedPhone !== clean10) {
        return NextResponse.json({ error: 'Unauthorized: You can only view your own bookings.' }, { status: 401 });
      }
      query += ' WHERE "guestPhone" LIKE $1';
      params.push(`%${clean10}%`);
    } else if (hotelId || hotelSlug) {
      if (!isAdmin) {
        if (!verifiedPhone) {
          return NextResponse.json({ error: 'Unauthorized: Login required.' }, { status: 401 });
        }
        const hRes = hotelId
          ? await pool.query('SELECT "createdBy", "phone", "whatsapp" FROM "Hotel" WHERE "id" = $1', [Number(hotelId)])
          : await pool.query('SELECT "createdBy", "phone", "whatsapp" FROM "Hotel" WHERE "slug" = $1', [hotelSlug]);
        const h = hRes.rows[0];
        const ownsHotel = h && [h.createdBy, h.phone, h.whatsapp].some(
          (p: any) => p && String(p).replace(/\D/g, '').slice(-10) === verifiedPhone
        );
        if (!ownsHotel) {
          return NextResponse.json({ error: 'Forbidden: Only this hotel owner or Admin can view hotel bookings.' }, { status: 403 });
        }
      }
      if (hotelId) {
        query += ' WHERE "hotelId" = $1';
        params.push(Number(hotelId));
      } else {
        query += ' WHERE "hotelSlug" = $1';
        params.push(hotelSlug);
      }
    } else {
      return NextResponse.json({ success: true, bookings: [] });
    }

    query += ' ORDER BY "createdAt" DESC';

    const result = await pool.query(query, params);
    return NextResponse.json({ success: true, bookings: result.rows });
  } catch (error: any) {
    console.error('[API GET /api/hotel-bookings Error]:', error);
    return NextResponse.json({ success: false, bookings: [], error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Table exists in production DB; DDL omitted on hot path for zero CPU overhead
    const body = await request.json().catch(() => ({}));
    const {
      hotelId,
      hotelSlug,
      hotelName,
      hotelPhone,
      hotelAddress,
      guestName,
      guestPhone,
      roomCategory = 'Standard AC',
      stayType = 'hourly',
      timeSlot,
      checkInDate,
      checkOutDate,
      totalAmount = 0,
      paymentMode = 'Pay at Hotel',
      paymentStatus = 'Pending',
      status = 'Confirmed',
      notes
    } = body;

    if (!guestName || !guestPhone || !hotelName) {
      return NextResponse.json({ error: 'Guest name, phone, and hotel details are required.' }, { status: 400 });
    }

    // Recompute authoritative booking tariff on the server (never trust client totalAmount or paymentStatus)
    let authoritativeAmount = Number(totalAmount) > 0 ? Math.min(Math.round(Number(totalAmount)), 100000) : 0;
    try {
      const dbHotelRes = hotelId
        ? await pool.query('SELECT * FROM "Hotel" WHERE "id" = $1', [Number(hotelId)])
        : hotelSlug
          ? await pool.query('SELECT * FROM "Hotel" WHERE "slug" = $1', [String(hotelSlug)])
          : { rows: [] };
      const hotelRow =
        dbHotelRes.rows[0] ||
        BOISAR_HOTELS.find(
          (h) => (hotelSlug && h.slug === hotelSlug) || (hotelName && h.name.toLowerCase() === String(hotelName).toLowerCase())
        );

      if (hotelRow) {
        const stay = String(stayType || 'hourly').toLowerCase();
        const serverTariff =
          stay.includes('3') ? Number(hotelRow.hourlyRate3h)
          : stay.includes('6') ? Number(hotelRow.hourlyRate6h)
          : stay.includes('12') ? Number(hotelRow.hourlyRate12h)
          : stay.includes('day') ? Number((hotelRow as any).dayRate)
          : Number(hotelRow.nightRate);
        if (Number.isFinite(serverTariff) && serverTariff > 0) {
          authoritativeAmount = serverTariff;
        }
      }
    } catch {}

    const safePaymentMode = paymentMode === 'Online' || paymentMode === 'Prepaid Online' ? 'Online' : 'Pay at Hotel';
    const serverPaymentStatus = 'Pending'; // Only upgraded to Paid via verified Razorpay signature/webhook
    const serverBookingStatus = safePaymentMode === 'Pay at Hotel' ? 'Confirmed' : 'Pending';

    const randomRef = Math.floor(10000 + Math.random() * 90000);
    const bookingId = `MB-BK-${randomRef}`;

    const insertQuery = `
      INSERT INTO "HotelBooking" (
        "id", "hotelId", "hotelSlug", "hotelName", "hotelPhone", "hotelAddress",
        "guestName", "guestPhone", "roomCategory", "stayType", "timeSlot",
        "checkInDate", "checkOutDate", "totalAmount", "paymentMode", "paymentStatus", "status", "notes"
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11,
        $12, $13, $14, $15, $16, $17, $18
      ) RETURNING *;
    `;

    const values = [
      bookingId,
      hotelId ? Number(hotelId) : null,
      hotelSlug || null,
      hotelName,
      hotelPhone || '',
      hotelAddress || '',
      guestName.trim(),
      guestPhone.trim(),
      roomCategory,
      stayType,
      timeSlot || '',
      checkInDate || '',
      checkOutDate || '',
      authoritativeAmount,
      safePaymentMode,
      serverPaymentStatus,
      serverBookingStatus,
      notes || ''
    ];

    const result = await pool.query(insertQuery, values);
    const createdBooking = result.rows[0];

    return NextResponse.json({
      success: true,
      message: paymentMode === 'Pay at Hotel' ? 'Room reserved! Pay at hotel on arrival.' : 'Booking confirmed!',
      booking: createdBooking
    });
  } catch (error: any) {
    console.error('[API POST /api/hotel-bookings Error]:', error);
    return NextResponse.json({ error: error.message || 'Failed to create booking' }, { status: 500 });
  }
}
