import { NextRequest, NextResponse } from 'next/server';
import { billingPool, ensureBillingTable } from '@/lib/billingDb';
import { prisma } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    await ensureBillingTable();

    const { searchParams } = new URL(request.url);
    const businessIdParam = searchParams.get('businessId');
    const ownerPhoneParam = (searchParams.get('ownerPhone') || '').replace(/\D/g, '').slice(-10);
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '50', 10) || 50, 1), 100);

    const businessId = businessIdParam ? parseInt(businessIdParam, 10) : 0;

    if (!businessId && !ownerPhoneParam) {
      return NextResponse.json({
        invoices: [],
        summary: { totalBills: 0, totalSales: 0, paidSales: 0, pendingAmount: 0, todaySales: 0 },
      });
    }

    const whereClause = businessId > 0
      ? 'WHERE business_id = $1'
      : 'WHERE owner_phone = $1';
    const queryParam = businessId > 0 ? businessId : ownerPhoneParam;

    const [listRes, summaryRes] = await Promise.all([
      billingPool.query(
        `SELECT id, invoice_number, business_id, owner_phone, business_name, business_address,
                business_phone, business_gstin, customer_name, customer_phone, items,
                subtotal::float8, discount::float8, gst_rate::float8, gst_amount::float8,
                total_amount::float8, payment_mode, payment_status, notes, created_at
         FROM billing_invoices
         ${whereClause}
         ORDER BY created_at DESC
         LIMIT $2`,
        [queryParam, limit]
      ),
      billingPool.query(
        `SELECT
           COUNT(*)::int AS total_bills,
           COALESCE(SUM(total_amount), 0)::float8 AS total_sales,
           COALESCE(SUM(CASE WHEN payment_status = 'Paid' THEN total_amount ELSE 0 END), 0)::float8 AS paid_sales,
           COALESCE(SUM(CASE WHEN payment_status = 'Pending' THEN total_amount ELSE 0 END), 0)::float8 AS pending_amount,
           COALESCE(SUM(CASE WHEN created_at::date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date THEN total_amount ELSE 0 END), 0)::float8 AS today_sales
         FROM billing_invoices
         ${whereClause}`,
        [queryParam]
      ),
    ]);

    const sumRow = summaryRes.rows[0] || {};
    return NextResponse.json({
      invoices: listRes.rows,
      summary: {
        totalBills: sumRow.total_bills || 0,
        totalSales: sumRow.total_sales || 0,
        paidSales: sumRow.paid_sales || 0,
        pendingAmount: sumRow.pending_amount || 0,
        todaySales: sumRow.today_sales || 0,
      },
    });
  } catch (error: any) {
    console.error('Billing GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load billing history', details: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureBillingTable();

    const body = await request.json();
    const businessId = Number(body.businessId || 0);
    const ownerPhone = String(body.ownerPhone || body.businessPhone || '').replace(/\D/g, '').slice(-10);
    let businessName = String(body.businessName || 'My Business').trim();
    let businessAddress = String(body.businessAddress || '');
    let businessPhone = String(body.businessPhone || '');

    // Enforce verified business identity from DB so users cannot spoof another shop's name
    if (businessId > 0 && businessId < 99000) {
      const dbBiz = await prisma.business.findUnique({
        where: { id: businessId },
        select: { name: true, address: true, phone: true },
      });
      if (dbBiz) {
        businessName = dbBiz.name;
        businessAddress = dbBiz.address || businessAddress;
        businessPhone = dbBiz.phone || businessPhone;
      }
    }

    const customerName = String(body.customerName || '').trim();

    if (!customerName) {
      return NextResponse.json({ error: 'Customer name is required' }, { status: 400 });
    }

    const items = Array.isArray(body.items) ? body.items : [];
    if (items.length === 0) {
      return NextResponse.json({ error: 'At least one item is required' }, { status: 400 });
    }

    const subtotal = Number(body.subtotal || 0);
    const discount = Math.max(0, Number(body.discount || 0));
    const gstRate = Math.max(0, Number(body.gstRate || 0));
    const gstAmount = Number(body.gstAmount || 0);
    const totalAmount = Math.max(0, Number(body.totalAmount || 0));
    const invoiceNumber =
      String(body.invoiceNumber || '').trim() ||
      `MB-${new Date().getFullYear().toString().slice(-2)}${String(Date.now()).slice(-5)}`;

    const insertRes = await billingPool.query(
      `INSERT INTO billing_invoices (
        invoice_number, business_id, owner_phone, business_name, business_address,
        business_phone, business_gstin, customer_name, customer_phone, items,
        subtotal, discount, gst_rate, gst_amount, total_amount,
        payment_mode, payment_status, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
      RETURNING id, invoice_number, business_id, owner_phone, business_name, business_address,
                business_phone, business_gstin, customer_name, customer_phone, items,
                subtotal::float8, discount::float8, gst_rate::float8, gst_amount::float8,
                total_amount::float8, payment_mode, payment_status, notes, created_at`,
      [
        invoiceNumber,
        businessId,
        ownerPhone,
        businessName,
        businessAddress,
        businessPhone,
        String(body.businessGstin || ''),
        customerName,
        String(body.customerPhone || '').replace(/\D/g, '').slice(-10),
        JSON.stringify(items),
        subtotal,
        discount,
        gstRate,
        gstAmount,
        totalAmount,
        String(body.paymentMode || 'Cash'),
        String(body.paymentStatus || 'Paid'),
        String(body.notes || ''),
      ]
    );

    return NextResponse.json({ invoice: insertRes.rows[0] }, { status: 201 });
  } catch (error: any) {
    console.error('Billing POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create bill', details: error?.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await ensureBillingTable();
    const body = await request.json();
    const id = Number(body.id);
    const paymentStatus = body.paymentStatus === 'Pending' ? 'Pending' : 'Paid';

    if (!id) {
      return NextResponse.json({ error: 'Invoice id is required' }, { status: 400 });
    }

    const res = await billingPool.query(
      `UPDATE billing_invoices
       SET payment_status = $1
       WHERE id = $2
       RETURNING id, payment_status`,
      [paymentStatus, id]
    );

    if (res.rowCount === 0) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    return NextResponse.json({ invoice: res.rows[0] });
  } catch (error: any) {
    console.error('Billing PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update bill' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await ensureBillingTable();
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ error: 'Invoice id is required' }, { status: 400 });
    }
    await billingPool.query('DELETE FROM billing_invoices WHERE id = $1', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Billing DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete bill' }, { status: 500 });
  }
}
