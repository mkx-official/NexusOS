import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/db';
import { resolveTenant } from '@/lib/tenant/context';
import { getDashboard, getInvoiceForTenant, listWorkspaces } from '@/lib/tenant/queries';
import { mintKey, revokeKey } from '@/lib/tenant/keys';
import { ForbiddenError } from '@/lib/tenant/rbac';
import { resetAndSeed } from './helpers';

let s: Awaited<ReturnType<typeof resetAndSeed>>;
beforeAll(async () => {
  s = await resetAndSeed();
});

describe('multi-tenant isolation', () => {
  it('a non-member gets no tenant context', async () => {
    expect(await resolveTenant(s.client.id, s.orgB.id)).toBeNull();
  });

  it('workspace list only contains the user\'s organizations', async () => {
    expect((await listWorkspaces(s.client.id)).map((w) => w.slug)).toEqual(['alpha']);
    expect((await listWorkspaces(s.admin.id)).map((w) => w.slug).sort()).toEqual(['alpha', 'bravo']);
  });

  it('dashboard data never includes another tenant\'s rows', async () => {
    const ctx = (await resolveTenant(s.admin.id, s.orgA.id))!;
    const data = await getDashboard(ctx);
    expect(data.org.slug).toBe('alpha');
    expect(data.projects.map((p) => p.code)).toEqual(['PRJ-alpha']);
    expect(data.invoices.map((i) => i.number)).toEqual(['INV-alpha']);
  });

  it('an invoice id from another tenant resolves to null', async () => {
    const ctxA = (await resolveTenant(s.admin.id, s.orgA.id))!;
    const invB = await prisma.invoice.findFirstOrThrow({ where: { organizationId: s.orgB.id } });
    expect(await getInvoiceForTenant(ctxA, invB.id)).toBeNull();
  });

  it('the same user has a different role per tenant', async () => {
    expect((await resolveTenant(s.admin.id, s.orgA.id))!.role).toBe('ADMIN');
    expect((await resolveTenant(s.admin.id, s.orgB.id))!.role).toBe('MANAGER');
  });

  it('CLIENT sees projects and invoices but no API keys', async () => {
    const ctx = (await resolveTenant(s.client.id, s.orgA.id))!;
    const data = await getDashboard(ctx);
    expect(data.apiKeys).toEqual([]);
    expect(data.canManageKeys).toBe(false);
    expect(data.invoices).toHaveLength(1);
    await expect(mintKey(ctx, 'nope')).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('a key from tenant A cannot be revoked through tenant B context', async () => {
    const ctxA = (await resolveTenant(s.admin.id, s.orgA.id))!;
    const ctxB = (await resolveTenant(s.admin.id, s.orgB.id))!;
    const { key } = await mintKey(ctxA, 'a-key');
    expect(await revokeKey(ctxB, key.id)).toBe(false);
    expect((await prisma.apiKey.findUniqueOrThrow({ where: { id: key.id } })).status).toBe('ACTIVE');
    expect(await revokeKey(ctxA, key.id)).toBe(true);
  });
});
