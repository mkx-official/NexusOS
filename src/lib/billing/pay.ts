import { prisma } from '@/lib/db';
import { assertCan, type TenantContext } from '@/lib/tenant/context';
import { InputError } from '@/lib/tenant/work';
import { createCheckoutSession, type CheckoutCompleted } from '@/lib/stripe';

/** Start a Stripe Checkout for an unpaid invoice of the caller's organization. */
export async function startInvoiceCheckout(ctx: TenantContext, invoiceId: string, baseUrl: string) {
  assertCan(ctx, 'invoice:read');
  const inv = await prisma.invoice.findFirst({ where: { id: invoiceId, organizationId: ctx.organizationId } });
  if (!inv) throw new InputError('Not found', 404);
  if (inv.status === 'PAID') throw new InputError('Invoice is already paid', 409);
  return createCheckoutSession({
    invoiceId: inv.id,
    organizationId: inv.organizationId,
    number: inv.number,
    description: inv.plan,
    amountCents: inv.amountCents,
    successUrl: `${baseUrl}/?paid=${encodeURIComponent(inv.number)}`,
    cancelUrl: `${baseUrl}/`,
  });
}

/**
 * Apply a verified Stripe event. Marks the invoice PAID only when the session is paid, the ids match
 * an existing invoice of that organization, and the amount equals the invoice amount in USD.
 */
export async function applyStripeEvent(event: CheckoutCompleted): Promise<'paid' | 'ignored'> {
  if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.async_payment_succeeded') return 'ignored';
  const o = event.data.object;
  if (o.payment_status !== 'paid' || o.currency !== 'usd') return 'ignored';
  const invoiceId = o.metadata?.invoiceId;
  const organizationId = o.metadata?.organizationId;
  if (!invoiceId || !organizationId) return 'ignored';
  const res = await prisma.invoice.updateMany({
    where: { id: invoiceId, organizationId, amountCents: o.amount_total ?? -1, status: { not: 'PAID' } },
    data: { status: 'PAID' },
  });
  return res.count === 1 ? 'paid' : 'ignored';
}
