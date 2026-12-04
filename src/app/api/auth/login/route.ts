import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { normalizeCredentials } from '@/lib/auth/credentials';
import { clientIp, rateLimit } from '@/lib/ratelimit';
import { createSessionToken, SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from '@/lib/auth/session';

// Constant-time-ish: always run a bcrypt compare, even for unknown emails.
const DUMMY_HASH = bcrypt.hashSync('nexus-dummy-password', 12);

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { email?: string; password?: string } | null;
  const creds = normalizeCredentials(body);
  if (!creds) return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  const { email, password } = creds;
  const ip = clientIp(req);
  if (!rateLimit(`login:ip:${ip}`, 30, 10 * 60_000).ok || !rateLimit(`login:acct:${email}`, 8, 10 * 60_000).ok) {
    return NextResponse.json({ error: 'Too many attempts. Try again in a few minutes.' }, { status: 429 });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, createSessionToken(user.id), SESSION_COOKIE_OPTIONS);
  return res;
}
