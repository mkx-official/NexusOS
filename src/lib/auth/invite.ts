import { createHmac, timingSafeEqual } from 'node:crypto';
import { prisma } from '@/lib/db';
import { secret } from '@/lib/auth/session';
import { isDemoEmail, isDemoOrgSlug } from '@/lib/tenant/rbac';

export const INVITE_ROLES = ['MANAGER', 'CLIENT'] as const;
export type InviteRole = (typeof INVITE_ROLES)[number];
export const INVITE_DAYS = [1, 3, 7] as const;

interface Payload {
  o: string; // organization id
  r: InviteRole;
  by: string; // admin who created it
  exp: number;
}

const sign = (payload: string) => createHmac('sha256', `invite:${secret()}`).update(payload).digest('base64url');

/** Stateless, signed, expiring, role-bound invite token. No database row, no email. */
export function createInviteToken(orgId: string, role: InviteRole, byUserId: string, days: number, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ o: orgId, r: role, by: byUserId, exp: now + days * 86_400_000 } satisfies Payload)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function parseInviteToken(token: unknown, now = Date.now()): Payload | null {
  if (typeof token !== 'string' || token.length > 600) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Payload;
    if (!d.o || !d.by || !d.exp || d.exp < now) return null;
    if (!(INVITE_ROLES as readonly string[]).includes(d.r)) return null;
    return d;
  } catch {
    return null;
  }
}

/** A token is only honoured while the admin who made it is still an ADMIN of that organization. */
export async function resolveInvite(token: unknown, now = Date.now()) {
  const d = parseInviteToken(token, now);
  if (!d) return null;
  const creator = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: d.by, organizationId: d.o } },
    include: { organization: { select: { name: true, slug: true } } },
  });
  if (!creator || creator.role !== 'ADMIN') return null;
  // Nobody can be invited into the shared sample organizations, including with links made before this rule existed.
  if (isDemoOrgSlug(creator.organization.slug)) return null;
  return { organizationId: d.o, organizationName: creator.organization.name, role: d.r };
}

export async function acceptInvite(userId: string, token: unknown, now = Date.now()) {
  const inv = await resolveInvite(token, now);
  if (!inv) return { ok: false as const, error: 'invalid_invite' as const };
  const me = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!me || isDemoEmail(me.email)) return { ok: false as const, error: 'invalid_invite' as const };
  const count = await prisma.membership.count({ where: { organizationId: inv.organizationId } });
  if (count >= 20) return { ok: false as const, error: 'org_full' as const };
  const existing = await prisma.membership.findUnique({ where: { userId_organizationId: { userId, organizationId: inv.organizationId } } });
  // Never change the role of someone who is already a member (no escalation through an invite link).
  if (!existing) await prisma.membership.create({ data: { userId, organizationId: inv.organizationId, role: inv.role } });
  return { ok: true as const, organizationName: inv.organizationName };
}
