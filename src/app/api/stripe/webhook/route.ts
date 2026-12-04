import { NextResponse } from 'next/server';
import { applyStripeEvent } from '@/lib/billing/pay';
import { stripeEnabled } from '@/lib/features';
import { verifyStripeSignature, type CheckoutCompleted } from '@/lib/stripe';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!stripeEnabled()) return NextResponse.json({ error: 'Not configured' }, { status: 501 });
  const payload = await req.text();
  if (!verifyStripeSignature(payload, req.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET as string)) {
    return NextResponse.json({ error: 'Bad signature' }, { status: 400 });
  }
  const result = await applyStripeEvent(JSON.parse(payload) as CheckoutCompleted);
  return NextResponse.json({ received: true, result });
}
