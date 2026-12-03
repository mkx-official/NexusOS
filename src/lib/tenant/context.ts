import { prisma } from '@/lib/db';
import { can, ForbiddenError, isRole, type Permission, type Role } from './rbac';

/**
 * A TenantContext is the only way data-access code learns which organization it
 * may touch. It is built from a membership row, never from client input alone.
 */
export interface TenantContext {
  userId: string;
  organizationId: string;
  role: Role;
}

/** Resolve the caller's membership in one organization, or null when they are not a member. */
export async function resolveTenant(userId: string, organizationId: string): Promise<TenantContext | null> {
  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
  });
  if (!membership || !isRole(membership.role)) return null;
  return { userId, organizationId: membership.organizationId, role: membership.role };
}

export function assertCan(ctx: TenantContext, permission: Permission): void {
  if (!can(ctx.role, permission)) throw new ForbiddenError(`Role ${ctx.role} lacks ${permission}`);
}
