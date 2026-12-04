import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/ratelimit';
import { handleError, tenantFor } from '@/lib/tenant/http';
import { addMember, removeMember } from '@/lib/tenant/work';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { organizationId?: string; email?: string; role?: string } | null;
  const { ctx, error } = await tenantFor(body?.organizationId);
  if (error) return error;
  // Adding by email reveals whether an account exists, so keep it slow.
  if (!rateLimit(`member-add:${ctx.userId}`, 20, 60 * 60_000).ok) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  try {
    await addMember(ctx, body ?? {});
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}

export async function DELETE(req: Request) {
  const body = (await req.json().catch(() => null)) as { organizationId?: string; userId?: string } | null;
  const { ctx, error } = await tenantFor(body?.organizationId);
  if (error) return error;
  if (typeof body?.userId !== 'string') return NextResponse.json({ error: 'userId required' }, { status: 400 });
  try {
    if (!(await removeMember(ctx, body.userId))) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
