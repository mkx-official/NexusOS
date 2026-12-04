import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/ratelimit';
import { createSessionToken, SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from '@/lib/auth/session';
import { createAccount, validateSignup } from '@/lib/auth/signup';
import { resolveInvite } from '@/lib/auth/invite';
import { startVerification } from '@/lib/auth/recovery';
import { appUrl, emailEnabled } from '@/lib/features';

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!rateLimit(`signup:${ip}`, 5, 60 * 60_000).ok) {
    return NextResponse.json({ code: 'rate_limited', error: 'Too many sign-ups from this address. Try again later.' }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const invite = body?.invite ? await resolveInvite(body.invite) : null;
  if (body?.invite && !invite) return NextResponse.json({ code: 'invalid_invite', error: 'invalid_invite' }, { status: 400 });
  const v = validateSignup(body ?? {}, { orgOptional: !!invite });
  if (!v.ok) return NextResponse.json({ code: v.error, error: v.error }, { status: 400 });
  // Joining through an invite creates the account inside that organization and no new organization.
  const res = await createAccount(v, new Date(), invite ? { joinOrganizationId: invite.organizationId, joinRole: invite.role } : {});
  if (!res.ok) return NextResponse.json({ code: res.error, error: res.error }, { status: res.error === 'busy' ? 503 : 409 });
  if (emailEnabled()) {
    // Verified-email mode: no session until the emailed link is opened.
    try {
      await startVerification(res.userId, v.email, appUrl(req));
    } catch {
      return NextResponse.json({ code: 'email_failed', error: 'Could not send the confirmation email.' }, { status: 502 });
    }
    return NextResponse.json({ ok: true, verify: true }, { status: 201 });
  }
  const out = NextResponse.json({ ok: true }, { status: 201 });
  out.cookies.set(SESSION_COOKIE, createSessionToken(res.userId), SESSION_COOKIE_OPTIONS);
  return out;
}
