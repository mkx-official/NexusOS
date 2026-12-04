import { NextResponse } from 'next/server';
import { requestPasswordReset } from '@/lib/auth/recovery';
import { appUrl, emailEnabled } from '@/lib/features';
import { clientIp, rateLimit } from '@/lib/ratelimit';

export async function POST(req: Request) {
  if (!emailEnabled()) return NextResponse.json({ code: 'email_disabled', error: 'Email is not configured on this deployment.' }, { status: 501 });
  const body = (await req.json().catch(() => null)) as { email?: string } | null;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || !rateLimit(`forgot:ip:${clientIp(req)}`, 10, 60 * 60_000).ok || !rateLimit(`forgot:${email}`, 3, 60 * 60_000).ok) {
    return NextResponse.json({ ok: true }); // same answer either way
  }
  try {
    await requestPasswordReset(email, appUrl(req));
  } catch {
    /* provider failure: stay silent to the caller */
  }
  return NextResponse.json({ ok: true });
}
