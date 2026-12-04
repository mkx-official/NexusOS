import { createHmac, timingSafeEqual } from 'node:crypto';

/** Minimal Stripe client over the REST API (no SDK). Only used when STRIPE_SECRET_KEY is set. */
export async function createCheckoutSession(o: {
  invoiceId: string;
  organizationId: string;
  number: string;
  description: string;
  amountCents: number;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ id: string; url: string }> {
  const form = new URLSearchParams({
    mode: 'payment',
    success_url: o.successUrl,
    cancel_url: o.cancelUrl,
    client_reference_id: o.invoiceId,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(o.amountCents),
    'line_items[0][price_data][product_data][name]': `${o.number}: ${o.description}`.slice(0, 200),
    'metadata[invoiceId]': o.invoiceId,
    'metadata[organizationId]': o.organizationId,
    'payment_intent_data[metadata][invoiceId]': o.invoiceId,
  });
  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  if (!res.ok) throw new Error(`Stripe rejected the checkout session (${res.status})`);
  const j = (await res.json()) as { id: string; url: string };
  return { id: j.id, url: j.url };
}

/** Verify a Stripe-Signature header (v1 HMAC-SHA256 over `${t}.${payload}`) with a 5 minute tolerance. */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, now = Date.now()): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=') as [string, string]));
  const t = Number(parts.t);
  const sigs = header.split(',').filter((p) => p.startsWith('v1=')).map((p) => p.slice(3));
  if (!t || sigs.length === 0 || Math.abs(now / 1000 - t) > 300) return false;
  const expected = createHmac('sha256', secret).update(`${t}.${payload}`).digest('hex');
  return sigs.some((s) => s.length === expected.length && timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}

export interface CheckoutCompleted {
  type: string;
  data: { object: { payment_status?: string; amount_total?: number; currency?: string; metadata?: { invoiceId?: string; organizationId?: string } } };
}
