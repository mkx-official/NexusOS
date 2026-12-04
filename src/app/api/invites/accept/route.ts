import { NextResponse } from 'next/server';
import { acceptInvite } from '@/lib/auth/invite';
import { getSessionUserId } from '@/lib/auth/session';
import { clientIp, rateLimit } from '@/lib/ratelimit';

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  if (!rateLimit(`invite-accept:${clientIp(req)}`, 20, 10 * 60_000).ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { token?: string } | null;
  const res = await acceptInvite(userId, body?.token);
  if (!res.ok) return NextResponse.json({ code: res.error, error: res.error }, { status: res.error === 'org_full' ? 409 : 404 });
  return NextResponse.json({ ok: true, organizationName: res.organizationName });
}
