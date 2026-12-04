import { NextResponse } from 'next/server';
import { resetPassword } from '@/lib/auth/recovery';
import { emailEnabled } from '@/lib/features';
import { clientIp, rateLimit } from '@/lib/ratelimit';

export async function POST(req: Request) {
  if (!emailEnabled()) return NextResponse.json({ code: 'email_disabled', error: 'Email is not configured.' }, { status: 501 });
  if (!rateLimit(`reset:${clientIp(req)}`, 10, 60 * 60_000).ok) return NextResponse.json({ code: 'rate_limited', error: 'Too many attempts' }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { token?: string; password?: string } | null;
  const r = await resetPassword(body?.token, body?.password);
  if (!r.ok) return NextResponse.json({ code: r.error, error: r.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
