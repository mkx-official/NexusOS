import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { getSessionUserId, SESSION_COOKIE } from '@/lib/auth/session';
import { deleteAccount, PROTECTED_EMAILS } from '@/lib/auth/signup';
import { rateLimit } from '@/lib/ratelimit';

/** Delete the signed-in account (password required). Organizations only they belong to are deleted too. */
export async function DELETE(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
  if (!rateLimit(`acct-del:${userId}`, 5, 10 * 60_000).ok) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { password?: string } | null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (PROTECTED_EMAILS.includes(user.email)) return NextResponse.json({ error: 'Demo accounts cannot be deleted.' }, { status: 403 });
  const password = typeof body?.password === 'string' ? body.password.trim() : '';
  if (!password || !(await bcrypt.compare(password, user.passwordHash))) return NextResponse.json({ error: 'Wrong password.' }, { status: 403 });
  await deleteAccount(userId);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
