import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUserId } from '@/lib/auth/session';
import { resolveTenant } from '@/lib/tenant/context';
import { getInvoiceForTenant } from '@/lib/tenant/queries';
import { ForbiddenError } from '@/lib/tenant/rbac';
import { renderInvoicePdf } from '@/lib/billing/invoice-pdf';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  // The invoice id only tells us which organization to check. Access still needs a membership there.
  const owner = await prisma.invoice.findUnique({ where: { id }, select: { organizationId: true } });
  const ctx = owner ? await resolveTenant(userId, owner.organizationId) : null;
  if (!ctx) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  try {
    const invoice = await getInvoiceForTenant(ctx, id);
    if (!invoice) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const bytes = await renderInvoicePdf({
      number: invoice.number,
      issuedAt: invoice.issuedAt,
      amountCents: invoice.amountCents,
      plan: invoice.plan,
      status: invoice.status,
      organizationName: invoice.organization.name,
      organizationSlug: invoice.organization.slug,
    });
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${invoice.number}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (e) {
    if (e instanceof ForbiddenError) return NextResponse.json({ error: e.message }, { status: 403 });
    throw e;
  }
}
