import { prisma } from '@/lib/db';
import { can, DemoReadOnlyError, ForbiddenError, isDemoOrgSlug, isRole, isWritePermission, type Permission, type Role } from './rbac';

/**
 * A TenantContext is the only way data-access code learns which organization it
 * may touch. It is built from a membership row, never from client input alone.
 */
export interface TenantContext {
  userId: string;
  organizationId: string;
  role: Role;
  /** True for the shared sample organizations: every write is refused server-side. */
  readOnly?: boolean;
}

/** Resolve the caller's membership in one organization, or null when they are not a member. */
export async function resolveTenant(userId: string, organizationId: string): Promise<TenantContext | null> {
  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
    include: { organization: { select: { slug: true } } },
  });
  if (!membership || !isRole(membership.role)) return null;
  return { userId, organizationId: membership.organizationId, role: membership.role, readOnly: isDemoOrgSlug(membership.organization.slug) };
}

export function assertCan(ctx: TenantContext, permission: Permission): void {
  if (ctx.readOnly && isWritePermission(permission)) throw new DemoReadOnlyError();
  if (!can(ctx.role, permission)) throw new ForbiddenError(`Role ${ctx.role} lacks ${permission}`);
}
