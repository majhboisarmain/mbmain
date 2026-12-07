import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';

const PLAN_PRICES_PAISE: Record<string, number> = {
  starter: 49900,
  pro: 250000,
  gold: 250000,
  enterprise: 500000,
  starterpass_1499: 149900,
  ownerpass: 149900,
  proagent_2999: 299900,
  proagent: 299900,
  buildervip_4999: 499900,
  builderpass: 499900,
  specialistpro: 4900,
  specialistvip: 9900,
};

export async function POST(request: NextRequest) {
  try {
    const appId = process.env.CASHFREE_APP_ID;
    const secretKey = process.env.CASHFREE_SECRET_KEY;

    if (!appId || !secretKey) {
      return NextResponse.json(
        { error: 'Cashfree API credentials are not configured on the server.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { amount, currency = 'INR', receipt, notes, customer } = body;

    let amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || !Number.isInteger(Math.round(amountNum)) || amountNum < 100 || amountNum > 10000000) {
      return NextResponse.json(
        { error: 'Invalid amount. Must be between ₹1.00 and ₹1,00,000.00.' },
        { status: 400 }
      );
    }
    amountNum = Math.round(amountNum);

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

    const baseUrl =
      process.env.CASHFREE_ENV === 'sandbox'
        ? 'https://sandbox.cashfree.com/pg/orders'
        : 'https://api.cashfree.com/pg/orders';

    const orderId = receipt ? String(receipt).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 45) : `mb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const cleanPhone = String(customer?.phone || '9999999999').replace(/\D/g, '').slice(-10) || '9999999999';

    const cfRes = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': appId,
        'x-client-secret': secretKey,
        'x-api-version': '2023-08-01',
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: Number((amountNum / 100).toFixed(2)),
        order_currency: (currency || 'INR').toUpperCase(),
        customer_details: {
          customer_id: `cust_${cleanPhone}`,
          customer_name: String(customer?.name || 'MajhBoisar User').slice(0, 80),
          customer_email: String(customer?.email || 'support@majhboisar.in'),
          customer_phone: cleanPhone,
        },
        order_note: typeof notes === 'object' && notes !== null ? JSON.stringify(notes).slice(0, 200) : 'MajhBoisar Order',
      }),
    });

    const data = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok || !data?.payment_session_id) {
      return NextResponse.json(
        { error: data?.message || 'Failed to create Cashfree order.' },
        { status: cfRes.status || 500 }
      );
    }

    return NextResponse.json(
      {
        order_id: data.order_id,
        payment_session_id: data.payment_session_id,
        amount: amountNum,
        currency: data.order_currency || 'INR',
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error creating Cashfree order:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to create order with Cashfree.' },
      { status: 500 }
    );
  }
}
