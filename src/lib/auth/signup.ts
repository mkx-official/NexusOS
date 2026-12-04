import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { prisma } from '@/lib/db';

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 72; // bcrypt only uses the first 72 bytes
export const SIGNUPS_PER_HOUR_GLOBAL = 40;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type SignupError = 'invalid_email' | 'weak_password' | 'invalid_name' | 'invalid_org' | 'email_taken' | 'busy';

export function validateSignup(input: { name?: unknown; email?: unknown; password?: unknown; orgName?: unknown }, opts: { orgOptional?: boolean } = {}):
  | { ok: true; name: string; email: string; password: string; orgName: string }
  | { ok: false; error: SignupError } {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password.trim() : '';
  const orgName = typeof input.orgName === 'string' ? input.orgName.trim() : '';
  if (name.length < 1 || name.length > 80) return { ok: false, error: 'invalid_name' };
  if (email.length > 254 || !EMAIL_RE.test(email)) return { ok: false, error: 'invalid_email' };
  if (!opts.orgOptional && (orgName.length < 2 || orgName.length > 80)) return { ok: false, error: 'invalid_org' };
  if (
    password.length < PASSWORD_MIN ||
    Buffer.byteLength(password) > PASSWORD_MAX ||
    !/[a-zA-Z\u0600-\u06FF\u00C0-\u024F]/.test(password) ||
    !/[0-9]/.test(password)
  )
    return { ok: false, error: 'weak_password' };
  return { ok: true, name, email, password, orgName };
}

export function slugify(name: string): string {
  const base = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);
  return `${base || 'workspace'}-${randomBytes(3).toString('hex')}`;
}

/** Create a user plus their own organization with the ADMIN role. Never touches other organizations. */
export async function createAccount(v: { name: string; email: string; password: string; orgName: string }, now = new Date(), opts: { joinOrganizationId?: string; joinRole?: string } = {}) {
  const since = new Date(now.getTime() - 60 * 60 * 1000);
  if ((await prisma.user.count({ where: { createdAt: { gte: since } } })) >= SIGNUPS_PER_HOUR_GLOBAL) {
    return { ok: false as const, error: 'busy' as const };
  }
  if (await prisma.user.findUnique({ where: { email: v.email }, select: { id: true } })) {
    return { ok: false as const, error: 'email_taken' as const };
  }
  const passwordHash = await bcrypt.hash(v.password, 12);
  try {
    const user = await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({ data: { email: v.email, name: v.name, passwordHash } });
      if (opts.joinOrganizationId && opts.joinRole) {
        await tx.membership.create({ data: { userId: u.id, organizationId: opts.joinOrganizationId, role: opts.joinRole } });
        return u;
      }
      const org = await tx.organization.create({
        data: {
          name: v.orgName,
          slug: slugify(v.orgName),
          tier: 'FREE',
          apiLimit: 10_000,
          mrrCents: 0,
          nextBilling: new Date(now.getTime() + 30 * 24 * 3600 * 1000),
        },
      });
      await tx.membership.create({ data: { userId: u.id, organizationId: org.id, role: 'ADMIN' } });
      return u;
    });
    return { ok: true as const, userId: user.id };
  } catch {
    // Unique violation on email from a concurrent signup.
    return { ok: false as const, error: 'email_taken' as const };
  }
}

/** Delete an account. Organizations where this user is the only member are deleted with all their data. */
export async function deleteAccount(userId: string) {
  const memberships = await prisma.membership.findMany({ where: { userId }, select: { organizationId: true } });
  await prisma.$transaction(async (tx) => {
    for (const m of memberships) {
      const others = await tx.membership.count({ where: { organizationId: m.organizationId, userId: { not: userId } } });
      if (others === 0) await tx.organization.delete({ where: { id: m.organizationId } });
    }
    await tx.user.delete({ where: { id: userId } });
  });
}

export const PROTECTED_EMAILS: string[] = ['admin@nexus.demo', 'client@orbital.demo'];
