import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { pool } from '@/lib/db';

const PLAN_PRICES_PAISE: Record<string, number> = {
  starter: 14900,
  pro: 49900,
  gold: 99900,
  enterprise: 199900,
  specialistpro: 4900,
  specialistvip: 9900,
};

export async function POST(request: NextRequest) {
  try {
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;

    if (!key_id || !key_secret) {
      return NextResponse.json(
        { error: 'Razorpay API credentials are not configured on the server.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { amount, currency = 'INR', receipt, notes } = body;

    // Validate amount as integer within safe bounds (1 INR to 1,00,000 INR)
    let amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || !Number.isInteger(Math.round(amountNum)) || amountNum < 100 || amountNum > 10000000) {
      return NextResponse.json(
        { error: 'Invalid amount. Must be between ₹1.00 and ₹1,00,000.00.' },
        { status: 400 }
      );
    }
    amountNum = Math.round(amountNum);

    // Recompute authoritative server-side price if a known plan/hotel stay is specified
    const requestedPlan = String(notes?.plan || notes?.tier || '').toLowerCase().replace(/\s+/g, '');
    if (requestedPlan && PLAN_PRICES_PAISE[requestedPlan]) {
      amountNum = PLAN_PRICES_PAISE[requestedPlan];
    } else if (notes?.hotelId || notes?.hotelSlug) {
      try {
        const hRes = notes.hotelId
          ? await pool.query('SELECT "hourlyRate3h", "hourlyRate6h", "hourlyRate12h", "dayRate", "nightRate" FROM "Hotel" WHERE "id" = $1', [Number(notes.hotelId)])
          : await pool.query('SELECT "hourlyRate3h", "hourlyRate6h", "hourlyRate12h", "dayRate", "nightRate" FROM "Hotel" WHERE "slug" = $1', [String(notes.hotelSlug)]);
        const h = hRes.rows[0];
        if (h) {
          const stay = String(notes.stayType || 'hourly').toLowerCase();
          const rupees =
            stay.includes('3') ? Number(h.hourlyRate3h)
            : stay.includes('6') ? Number(h.hourlyRate6h)
            : stay.includes('12') ? Number(h.hourlyRate12h)
            : stay.includes('day') ? Number(h.dayRate)
            : Number(h.nightRate);
          if (rupees > 0) amountNum = Math.round(rupees * 100);
        }
      } catch {}
    }

    const razorpay = new Razorpay({
      key_id,
      key_secret,
    });

    const options = {
      amount: Math.round(amountNum), // in paise
      currency: (currency || 'INR').toUpperCase(),
      receipt: receipt ? String(receipt) : `rcpt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      notes: typeof notes === 'object' && notes !== null ? notes : {},
    };

    const order = await razorpay.orders.create(options);

    return NextResponse.json(
      {
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error creating Razorpay order:', error);

    // Auth failures
    if (error?.statusCode === 401 || (error?.message && error.message.toLowerCase().includes('auth'))) {
      return NextResponse.json(
        { error: 'Razorpay authentication failed. Check API credentials.' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: error?.error?.description || error?.message || 'Failed to create order with Razorpay.' },
      { status: 500 }
    );
  }
}
