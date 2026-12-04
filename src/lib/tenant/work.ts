import { prisma } from '@/lib/db';
import { assertCan, type TenantContext } from './context';
import { isDemoEmail, isRole, type Role } from './rbac';

export const LIMITS = { projects: 50, invoices: 200, keys: 20, members: 20, maxAmountCents: 100_000_000 };

export class InputError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function createProject(ctx: TenantContext, input: { title?: unknown; environment?: unknown }) {
  assertCan(ctx, 'project:create');
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (title.length < 1 || title.length > 100) throw new InputError('title must be 1-100 characters');
  const environment = input.environment === 'PRODUCTION' ? 'PRODUCTION' : 'STAGING';
  const count = await prisma.project.count({ where: { organizationId: ctx.organizationId } });
  if (count >= LIMITS.projects) throw new InputError('project limit reached', 409);
  return prisma.project.create({
    data: {
      organizationId: ctx.organizationId,
      code: `PRJ-${String(count + 1).padStart(3, '0')}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      title,
      environment,
      progress: 0,
      eta: 'TBD',
    },
  });
}

/** Parse "1234.50" or "1,234.5" into cents. Returns null for anything else. */
export function parseAmountCents(value: unknown): number | null {
  const raw = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim().replace(/,/g, '') : '';
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(raw)) return null;
  const cents = Math.round(parseFloat(raw) * 100);
  return cents > 0 && cents <= LIMITS.maxAmountCents ? cents : null;
}

export async function createInvoice(ctx: TenantContext, input: { description?: unknown; amount?: unknown; status?: unknown }) {
  assertCan(ctx, 'invoice:create');
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  if (description.length < 1 || description.length > 80) throw new InputError('description must be 1-80 characters');
  const amountCents = parseAmountCents(input.amount);
  if (amountCents === null) throw new InputError('amount must be a positive number with at most 2 decimals');
  const status = input.status === 'PAID' ? 'PAID' : 'PROCESSING';
  const count = await prisma.invoice.count({ where: { organizationId: ctx.organizationId } });
  if (count >= LIMITS.invoices) throw new InputError('invoice limit reached', 409);
  const year = new Date().getUTCFullYear();
  for (let n = count + 1; n < count + 6; n++) {
    try {
      return await prisma.invoice.create({
        data: {
          organizationId: ctx.organizationId,
          number: `INV-${year}-${String(n).padStart(3, '0')}`,
          issuedAt: new Date(),
          amountCents,
          plan: description,
          status,
        },
      });
    } catch {
      /* number already taken in this organization, try the next one */
    }
  }
  throw new InputError('could not allocate invoice number', 409);
}

export interface MemberRow {
  userId: string;
  name: string;
  email: string;
  role: Role;
}

export async function listMembers(ctx: TenantContext): Promise<MemberRow[]> {
  assertCan(ctx, 'member:read');
  const rows = await prisma.membership.findMany({
    where: { organizationId: ctx.organizationId },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { user: { createdAt: 'asc' } },
  });
  return rows.filter((m) => isRole(m.role)).map((m) => ({ userId: m.user.id, name: m.user.name, email: m.user.email, role: m.role as Role }));
}

/** Add an already registered user to this organization. There is no email sending, so there are no pending invites. */
export async function addMember(ctx: TenantContext, input: { email?: unknown; role?: unknown }) {
  assertCan(ctx, 'member:manage');
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const role = typeof input.role === 'string' && isRole(input.role) ? input.role : null;
  if (!email || !role) throw new InputError('email and role required');
  if (isDemoEmail(email)) throw new InputError('shared demo accounts cannot be added to workspaces', 403);
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) throw new InputError('no account with that email: ask them to sign up first', 404);
  const count = await prisma.membership.count({ where: { organizationId: ctx.organizationId } });
  if (count >= LIMITS.members) throw new InputError('member limit reached', 409);
  const exists = await prisma.membership.findUnique({ where: { userId_organizationId: { userId: user.id, organizationId: ctx.organizationId } } });
  if (exists) throw new InputError('already a member', 409);
  await prisma.membership.create({ data: { userId: user.id, organizationId: ctx.organizationId, role } });
}

/** Remove a member. The last ADMIN cannot be removed. Scoped to the caller's organization. */
export async function removeMember(ctx: TenantContext, userId: string): Promise<boolean> {
  assertCan(ctx, 'member:manage');
  const target = await prisma.membership.findUnique({ where: { userId_organizationId: { userId, organizationId: ctx.organizationId } } });
  if (!target) return false;
  if (target.role === 'ADMIN') {
    const admins = await prisma.membership.count({ where: { organizationId: ctx.organizationId, role: 'ADMIN' } });
    if (admins <= 1) throw new InputError('cannot remove the last admin', 409);
  }
  await prisma.membership.delete({ where: { id: target.id } });
  return true;
}
