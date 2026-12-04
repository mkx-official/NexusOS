import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/db';
import { acceptInvite, createInviteToken, resolveInvite } from '@/lib/auth/invite';
import { createAccount } from '@/lib/auth/signup';
import { resolveTenant } from '@/lib/tenant/context';
import { createInvoice, createProject, addMember, removeMember } from '@/lib/tenant/work';
import { mintKey, revokeKey } from '@/lib/tenant/keys';
import { DemoReadOnlyError } from '@/lib/tenant/rbac';
import { getDashboard } from '@/lib/tenant/queries';
import { resetAndSeed } from './helpers';

let s: Awaited<ReturnType<typeof resetAndSeed>>;
beforeAll(async () => {
  s = await resetAndSeed();
  // Turn the "alpha" test org into a sample org by slug, and add a normal org.
  await prisma.organization.update({ where: { id: s.orgA.id }, data: { slug: 'orbital-ai' } });
});

describe('shared demo organizations are read-only', () => {
  it('refuses every write for an ADMIN of a demo org, but still reads', async () => {
    const ctx = (await resolveTenant(s.admin.id, s.orgA.id))!;
    expect(ctx.role).toBe('ADMIN');
    expect(ctx.readOnly).toBe(true);
    await expect(createProject(ctx, { title: 'x' })).rejects.toBeInstanceOf(DemoReadOnlyError);
    await expect(createInvoice(ctx, { description: 'x', amount: '5' })).rejects.toBeInstanceOf(DemoReadOnlyError);
    await expect(mintKey(ctx, 'k')).rejects.toBeInstanceOf(DemoReadOnlyError);
    await expect(revokeKey(ctx, 'nope')).rejects.toBeInstanceOf(DemoReadOnlyError);
    await expect(addMember(ctx, { email: 'c@t.dev', role: 'MANAGER' })).rejects.toBeInstanceOf(DemoReadOnlyError);
    await expect(removeMember(ctx, s.client.id)).rejects.toBeInstanceOf(DemoReadOnlyError);
    expect((await getDashboard(ctx)).readOnly).toBe(true);
    expect(await prisma.project.count({ where: { organizationId: s.orgA.id } })).toBe(1);
  });

  it('invite links into a demo org are not honoured', async () => {
    const t = createInviteToken(s.orgA.id, 'MANAGER', s.admin.id, 7);
    expect(await resolveInvite(t)).toBeNull();
    const n = await createAccount({ name: 'N', email: 'n2@example.com', password: 'another pass 77', orgName: 'N Org' });
    if (!n.ok) throw new Error('signup');
    expect((await acceptInvite(n.userId, t)).ok).toBe(false);
    expect(await resolveTenant(n.userId, s.orgA.id)).toBeNull();
  });

  it('a normal (signup) workspace stays fully writable, even for the same user', async () => {
    const a = await createAccount({ name: 'Real', email: 'real@example.com', password: 'a real pass 99', orgName: 'Real Org' });
    if (!a.ok) throw new Error('signup');
    const org = (await prisma.membership.findFirstOrThrow({ where: { userId: a.userId } })).organizationId;
    const ctx = (await resolveTenant(a.userId, org))!;
    expect(ctx.readOnly).toBe(false);
    await createProject(ctx, { title: 'Mine' });
    await createInvoice(ctx, { description: 'Mine', amount: '12.50' });
    await mintKey(ctx, 'k');
    expect(await prisma.project.count({ where: { organizationId: org } })).toBe(1);
  });

  it('demo accounts cannot be added to a real workspace', async () => {
    await prisma.user.create({ data: { email: 'admin@nexus.demo', name: 'Demo', passwordHash: 'x' } });
    const a = await createAccount({ name: 'R2', email: 'r2@example.com', password: 'a real pass 99', orgName: 'R2 Org' });
    if (!a.ok) throw new Error('signup');
    const org = (await prisma.membership.findFirstOrThrow({ where: { userId: a.userId } })).organizationId;
    const ctx = (await resolveTenant(a.userId, org))!;
    await expect(addMember(ctx, { email: 'admin@nexus.demo', role: 'CLIENT' })).rejects.toMatchObject({ status: 403 });
  });
});
