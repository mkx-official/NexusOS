import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth/session';
import { startInvoiceCheckout } from '@/lib/billing/pay';
import { appUrl, stripeEnabled } from '@/lib/features';
import { resolveTenant } from '@/lib/tenant/context';
import { handleError } from '@/lib/tenant/http';
import { rateLimit } from '@/lib/ratelimit';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!stripeEnabled()) return NextResponse.json({ error: 'Online payments are not configured on this deployment.' }, { status: 501 });
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  if (!rateLimit(`checkout:${userId}`, 20, 60 * 60_000).ok) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  const owner = await prisma.invoice.findUnique({ where: { id }, select: { organizationId: true } });
  const ctx = owner ? await resolveTenant(userId, owner.organizationId) : null;
  if (!ctx) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try {
    const session = await startInvoiceCheckout(ctx, id, appUrl(req));
    return NextResponse.json({ url: session.url });
  } catch (e) {
    return handleError(e);
  }
}
