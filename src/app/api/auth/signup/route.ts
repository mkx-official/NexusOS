import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/ratelimit';
import { createSessionToken, SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from '@/lib/auth/session';
import { createAccount, validateSignup } from '@/lib/auth/signup';

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!rateLimit(`signup:${ip}`, 5, 60 * 60_000).ok) {
    return NextResponse.json({ code: 'rate_limited', error: 'Too many sign-ups from this address. Try again later.' }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const v = validateSignup(body ?? {});
  if (!v.ok) return NextResponse.json({ code: v.error, error: v.error }, { status: 400 });
  const res = await createAccount(v);
  if (!res.ok) return NextResponse.json({ code: res.error, error: res.error }, { status: res.error === 'busy' ? 503 : 409 });
  const out = NextResponse.json({ ok: true }, { status: 201 });
  out.cookies.set(SESSION_COOKIE, createSessionToken(res.userId), SESSION_COOKIE_OPTIONS);
  return out;
}
