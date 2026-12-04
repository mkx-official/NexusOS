import { prisma } from '@/lib/db';
import { assertCan, type TenantContext } from './context';
import { can, isRole, type Role } from './rbac';
import { listMembers, type MemberRow } from './work';

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  tier: string;
  role: Role;
}

/** All organizations the user belongs to (the workspace switcher). */
export async function listWorkspaces(userId: string): Promise<WorkspaceSummary[]> {
  const rows = await prisma.membership.findMany({
    where: { userId },
    include: { organization: true },
    orderBy: { organization: { createdAt: 'asc' } },
  });
  return rows
    .filter((m) => isRole(m.role))
    .map((m) => ({
      id: m.organization.id,
      name: m.organization.name,
      slug: m.organization.slug,
      tier: m.organization.tier,
      role: m.role as Role,
    }));
}

export interface DashboardData {
  org: {
    id: string;
    name: string;
    slug: string;
    tier: string;
    role: Role;
    apiUsage: number;
    apiLimit: number;
    mrr: string;
    nextBilling: string;
  };
  projects: { id: string; code: string; title: string; environment: string; progress: number; eta: string }[];
  apiKeys: { id: string; name: string; prefix: string; status: string; createdAt: string; lastUsed: string }[];
  invoices: { id: string; number: string; date: string; amount: string; plan: string; status: string }[];
  readOnly: boolean;
  canManageKeys: boolean;
  canCreate: boolean;
  canManageMembers: boolean;
  members: MemberRow[];
  userId: string;
}

export function formatMoney(cents: number): string {
  return `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(d: Date): string {
  return d
    .toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric', timeZone: 'UTC' })
    .toUpperCase();
}

export function relativeTime(d: Date | null, now = new Date()): string {
  if (!d) return 'NEVER';
  const mins = Math.max(0, Math.round((now.getTime() - d.getTime()) / 60000));
  if (mins < 1) return 'NOW';
  if (mins < 60) return `${mins}M`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}H`;
  return `${Math.round(hours / 24)}D`;
}

/** Every query below filters by ctx.organizationId. There is no unscoped read. */
export async function getDashboard(ctx: TenantContext): Promise<DashboardData> {
  assertCan(ctx, 'project:read');
  const org = await prisma.organization.findUniqueOrThrow({ where: { id: ctx.organizationId } });
  const projects = await prisma.project.findMany({
    where: { organizationId: ctx.organizationId },
    orderBy: { code: 'asc' },
  });
  const canKeys = can(ctx.role, 'key:read');
  const keys = canKeys
    ? await prisma.apiKey.findMany({
        where: { organizationId: ctx.organizationId },
        orderBy: { createdAt: 'desc' },
      })
    : [];
  const invoices = can(ctx.role, 'invoice:read')
    ? await prisma.invoice.findMany({
        where: { organizationId: ctx.organizationId },
        orderBy: { issuedAt: 'desc' },
      })
    : [];

  return {
    org: {
      id: org.id,
      name: org.name,
      slug: org.slug,
      tier: org.tier,
      role: ctx.role,
      apiUsage: org.apiUsage,
      apiLimit: org.apiLimit,
      mrr: formatMoney(org.mrrCents),
      nextBilling: formatDate(org.nextBilling),
    },
    projects: projects.map((p) => ({
      id: p.id,
      code: p.code,
      title: p.title,
      environment: p.environment,
      progress: p.progress,
      eta: p.eta,
    })),
    apiKeys: keys.map((k) => ({
      id: k.id,
      name: k.name,
      prefix: k.prefix,
      status: k.status,
      createdAt: formatDate(k.createdAt),
      lastUsed: relativeTime(k.lastUsedAt),
    })),
    invoices: invoices.map((i) => ({
      id: i.id,
      number: i.number,
      date: formatDate(i.issuedAt),
      amount: formatMoney(i.amountCents),
      plan: i.plan,
      status: i.status,
    })),
    readOnly: !!ctx.readOnly,
    canManageKeys: can(ctx.role, 'key:create'),
    canCreate: can(ctx.role, 'project:create') && can(ctx.role, 'invoice:create'),
    canManageMembers: can(ctx.role, 'member:manage'),
    members: can(ctx.role, 'member:read') ? await listMembers(ctx) : [],
    userId: ctx.userId,
  };
}

export async function getInvoiceForTenant(ctx: TenantContext, invoiceId: string) {
  assertCan(ctx, 'invoice:read');
  return prisma.invoice.findFirst({
    where: { id: invoiceId, organizationId: ctx.organizationId },
    include: { organization: true },
  });
}
