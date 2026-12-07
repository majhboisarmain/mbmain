import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const appId = process.env.CASHFREE_APP_ID;
    const secretKey = process.env.CASHFREE_SECRET_KEY;

    if (!appId || !secretKey) {
      return NextResponse.json(
        { success: false, error: 'Cashfree credentials are not configured on the server.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { order_id, bookingId } = body;

    if (!order_id) {
      return NextResponse.json(
        { success: false, error: 'Missing required field: order_id.' },
        { status: 400 }
      );
    }

    const baseUrl =
      process.env.CASHFREE_ENV === 'sandbox'
        ? `https://sandbox.cashfree.com/pg/orders/${encodeURIComponent(order_id)}`
        : `https://api.cashfree.com/pg/orders/${encodeURIComponent(order_id)}`;

    const cfRes = await fetch(baseUrl, {
      method: 'GET',
      headers: {
        'x-client-id': appId,
        'x-client-secret': secretKey,
        'x-api-version': '2023-08-01',
      },
    });

    const data = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok || data?.order_status !== 'PAID') {
      return NextResponse.json(
        {
          success: false,
          error: `Payment not completed (status: ${data?.order_status || 'UNKNOWN'}).`,
        },
        { status: 400 }
      );
    }

    if (bookingId) {
      await pool.query(
        'UPDATE "HotelBooking" SET "paymentStatus" = $1, "status" = $2 WHERE "id" = $3',
        ['Paid', 'Confirmed', String(bookingId)]
      ).catch(() => {});
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Cashfree payment verified successfully.',
        order_id: data.order_id,
        payment_id: String(data.cf_order_id || data.order_id),
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error verifying Cashfree payment:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Payment verification error.' },
      { status: 500 }
    );
  }
}
