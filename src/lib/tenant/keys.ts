import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '@/lib/db';
import { assertCan, type TenantContext } from './context';
import { InputError } from './work';

export const KEY_PREFIX = 'nx_live_';

export function hashKey(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}

export function maskKey(secret: string): string {
  const body = secret.slice(KEY_PREFIX.length);
  return `${KEY_PREFIX}${body.slice(0, 4)}...${body.slice(-4)}`;
}

/** Mint a key for the caller's organization. The raw secret is returned once and never stored. */
export async function mintKey(ctx: TenantContext, name: string) {
  assertCan(ctx, 'key:create');
  if ((await prisma.apiKey.count({ where: { organizationId: ctx.organizationId, status: 'ACTIVE' } })) >= 20) {
    throw new InputError('active key limit reached (20)', 409);
  }
  const secret = KEY_PREFIX + randomBytes(24).toString('hex');
  const key = await prisma.apiKey.create({
    data: {
      organizationId: ctx.organizationId,
      createdById: ctx.userId,
      name,
      prefix: maskKey(secret),
      keyHash: hashKey(secret),
    },
  });
  return { secret, key };
}

/** Revoke a key. The id is matched together with organizationId, so other tenants' keys are unreachable. */
export async function revokeKey(ctx: TenantContext, keyId: string): Promise<boolean> {
  assertCan(ctx, 'key:revoke');
  const res = await prisma.apiKey.updateMany({
    where: { id: keyId, organizationId: ctx.organizationId, status: 'ACTIVE' },
    data: { status: 'REVOKED', revokedAt: new Date() },
  });
  return res.count === 1;
}

/** Authenticate a bearer secret: hash it, look it up, and require an ACTIVE key. */
export async function authenticateKey(secret: string) {
  if (!secret.startsWith(KEY_PREFIX)) return null;
  const key = await prisma.apiKey.findUnique({ where: { keyHash: hashKey(secret) } });
  if (!key || key.status !== 'ACTIVE') return null;
  const [, org] = await prisma.$transaction([
    prisma.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } }),
    prisma.organization.update({
      where: { id: key.organizationId },
      data: { apiUsage: { increment: 1 } },
      select: { id: true, name: true, slug: true, apiUsage: true, apiLimit: true },
    }),
  ]);
  return { keyId: key.id, organization: org };
}
