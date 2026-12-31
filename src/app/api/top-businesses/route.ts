import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { isAdminRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const SETTING_KEY = 'top_businesses_ids';

export async function GET() {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: SETTING_KEY },
    });

    if (!setting?.value) {
      return NextResponse.json({ ids: [] });
    }

    const parsed = JSON.parse(setting.value);
    const ids = Array.isArray(parsed)
      ? parsed.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0)
      : [];

    return NextResponse.json(
      { ids },
      { headers: { 'Cache-Control': 'no-store, must-revalidate' } }
    );
  } catch (err) {
    console.error('Error fetching top businesses setting:', err);
    return NextResponse.json({ ids: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminRequest(request))) {
      return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const rawIds = Array.isArray(body?.ids) ? body.ids : [];
    const ids = Array.from(
      new Set(
        rawIds
          .map((id: any) => Number(id))
          .filter((id: number) => Number.isInteger(id) && id > 0)
      )
    );

    await prisma.systemSetting.upsert({
      where: { key: SETTING_KEY },
      update: { value: JSON.stringify(ids) },
      create: { key: SETTING_KEY, value: JSON.stringify(ids) },
    });

    return NextResponse.json({ success: true, ids });
  } catch (err) {
    console.error('Error saving top businesses setting:', err);
    return NextResponse.json({ error: 'Failed to save top businesses selection' }, { status: 500 });
  }
}
