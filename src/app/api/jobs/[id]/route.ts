import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { isAdminRequest, getVerifiedUserPhone } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobId = parseInt(id);

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        business: {
          select: {
            id: true,
            name: true,
            image: true,
            location: true,
            phone: true,
            whatsapp: true,
            verified: true,
            email: true,
            address: true
          }
        },
        applications: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!job) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    return NextResponse.json(job);
  } catch (error: any) {
    console.error('Error fetching job:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobId = parseInt(id, 10);
    if (isNaN(jobId)) return NextResponse.json({ error: 'Invalid job ID' }, { status: 400 });

    const existing = await prisma.job.findUnique({
      where: { id: jobId },
      include: { business: { select: { phone: true, createdBy: true } } },
    });
    if (!existing) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

    const isAdmin = isAdminRequest(request);
    if (!isAdmin) {
      const verifiedPhone = getVerifiedUserPhone(request);
      const bizPhone = (existing.business?.phone || '').replace(/\D/g, '').slice(-10);
      const bizOwner = (existing.business?.createdBy || '').replace(/\D/g, '').slice(-10);
      if (!verifiedPhone || (verifiedPhone !== bizPhone && verifiedPhone !== bizOwner)) {
        return NextResponse.json({ error: 'Unauthorized: Admin or employer session required' }, { status: 401 });
      }
    }

    await prisma.jobApplication.deleteMany({ where: { jobId } }).catch(() => {});
    await prisma.job.delete({
      where: { id: jobId }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting job:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const jobId = parseInt(id, 10);
    if (isNaN(jobId)) return NextResponse.json({ error: 'Invalid job ID' }, { status: 400 });

    const existing = await prisma.job.findUnique({
      where: { id: jobId },
      include: { business: { select: { phone: true, createdBy: true } } },
    });
    if (!existing) return NextResponse.json({ error: 'Job not found' }, { status: 404 });

    const isAdmin = isAdminRequest(request);
    if (!isAdmin) {
      const verifiedPhone = getVerifiedUserPhone(request);
      const bizPhone = (existing.business?.phone || '').replace(/\D/g, '').slice(-10);
      const bizOwner = (existing.business?.createdBy || '').replace(/\D/g, '').slice(-10);
      if (!verifiedPhone || (verifiedPhone !== bizPhone && verifiedPhone !== bizOwner)) {
        return NextResponse.json({ error: 'Unauthorized: Admin or employer session required' }, { status: 401 });
      }
    }

    const body = await request.json().catch(() => ({}));
    const allowedData: any = {};
    if (body.title !== undefined) allowedData.title = String(body.title).trim();
    if (body.salary !== undefined) allowedData.salary = String(body.salary).trim();
    if (body.jobType !== undefined) allowedData.jobType = String(body.jobType).trim();
    if (body.experience !== undefined) allowedData.experience = String(body.experience).trim();
    if (body.location !== undefined) allowedData.location = String(body.location).trim();
    if (body.description !== undefined) allowedData.description = String(body.description).trim();
    if (body.skills !== undefined) allowedData.skills = String(body.skills).trim();
    if (body.status !== undefined) {
      const ownerStatuses = ['Open', 'Closed'];
      const adminStatuses = ['Pending', 'Open', 'Closed', 'Rejected'];
      const allowed = isAdmin ? adminStatuses : ownerStatuses;
      if (allowed.includes(body.status)) {
        allowedData.status = body.status;
      }
    }

    const job = await prisma.job.update({
      where: { id: jobId },
      data: allowedData
    });

    return NextResponse.json(job);
  } catch (error: any) {
    console.error('Error updating job:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
