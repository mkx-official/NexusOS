import { NextResponse } from 'next/server';
import { resolveInvite } from '@/lib/auth/invite';
import { clientIp, rateLimit } from '@/lib/ratelimit';

/** Public: tells the holder of a valid token which workspace and role it is for. */
export async function GET(req: Request) {
  if (!rateLimit(`invite-info:${clientIp(req)}`, 60, 10 * 60_000).ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  const inv = await resolveInvite(new URL(req.url).searchParams.get('t'));
  if (!inv) return NextResponse.json({ error: 'invalid' }, { status: 404 });
  return NextResponse.json({ organizationName: inv.organizationName, role: inv.role });
}
