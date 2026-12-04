import { NextResponse } from 'next/server';
import { emailEnabled, stripeEnabled } from '@/lib/features';

export const dynamic = 'force-dynamic';

/** Public: which optional features this deployment has switched on. */
export async function GET() {
  return NextResponse.json({ email: emailEnabled(), stripe: stripeEnabled() });
}
