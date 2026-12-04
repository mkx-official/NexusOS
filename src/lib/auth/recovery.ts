import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { secret } from '@/lib/auth/session';
import { sendEmail } from '@/lib/email';
import { validateSignup } from '@/lib/auth/signup';
import { isDemoEmail } from '@/lib/tenant/rbac';

const sign = (purpose: string, payload: string) => createHmac('sha256', `${purpose}:${secret()}`).update(payload).digest('base64url');

function makeToken(purpose: string, data: Record<string, unknown>, ttlMs: number, now: number) {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: now + ttlMs })).toString('base64url');
  return `${payload}.${sign(purpose, payload)}`;
}

function readToken<T>(purpose: string, token: unknown, now: number): (T & { exp: number }) | null {
  if (typeof token !== 'string' || token.length > 800) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(purpose, payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as T & { exp: number };
    return d.exp > now ? d : null;
  } catch {
    return null;
  }
}

/** First bytes of a hash of the current password hash: the reset token dies the moment the password changes. */
const pwTag = (passwordHash: string) => createHash('sha256').update(passwordHash).digest('hex').slice(0, 16);

export const resetToken = (userId: string, passwordHash: string, now = Date.now()) => makeToken('reset', { u: userId, p: pwTag(passwordHash) }, 60 * 60_000, now);

/** Always resolves quietly, so callers cannot learn whether an email has an account. */
export async function requestPasswordReset(email: string, baseUrl: string, now = Date.now()) {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user || isDemoEmail(user.email)) return;
  const link = `${baseUrl}/reset?t=${resetToken(user.id, user.passwordHash, now)}`;
  await sendEmail({ to: user.email, subject: 'Reset your NexusOS password', text: `Use this link within one hour to choose a new password:\n\n${link}\n\nIf you did not ask for this, ignore this email.` });
}

export async function resetPassword(token: unknown, newPassword: unknown, now = Date.now()) {
  const d = readToken<{ u: string; p: string }>('reset', token, now);
  if (!d) return { ok: false as const, error: 'invalid_token' as const };
  const check = validateSignup({ name: 'x', email: 'x@x.xx', password: newPassword, orgName: 'xx' });
  if (!check.ok) return { ok: false as const, error: 'weak_password' as const };
  const user = await prisma.user.findUnique({ where: { id: d.u } });
  if (!user || isDemoEmail(user.email) || pwTag(user.passwordHash) !== d.p) return { ok: false as const, error: 'invalid_token' as const };
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(check.password, 12) } });
  return { ok: true as const };
}

export const verifyToken = (userId: string, now = Date.now()) => makeToken('verify', { u: userId }, 3 * 86_400_000, now);

/** Mark the account unverified and email a link. Called only when email is configured. */
export async function startVerification(userId: string, email: string, baseUrl: string) {
  await prisma.pendingVerification.upsert({ where: { userId }, update: {}, create: { userId } });
  await sendEmail({ to: email, subject: 'Confirm your NexusOS email', text: `Confirm your email to finish signing up (link valid for 3 days):\n\n${baseUrl}/api/auth/verify?t=${verifyToken(userId)}` });
}

export async function confirmEmail(token: unknown, now = Date.now()) {
  const d = readToken<{ u: string }>('verify', token, now);
  if (!d) return false;
  await prisma.pendingVerification.deleteMany({ where: { userId: d.u } });
  return true;
}

export async function isUnverified(userId: string) {
  return !!(await prisma.pendingVerification.findUnique({ where: { userId } }));
}
