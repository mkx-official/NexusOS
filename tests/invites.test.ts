import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/db';
import { acceptInvite, createInviteToken, parseInviteToken, resolveInvite } from '@/lib/auth/invite';
import { createAccount } from '@/lib/auth/signup';
import { resolveTenant } from '@/lib/tenant/context';
import { resetAndSeed } from './helpers';

let s: Awaited<ReturnType<typeof resetAndSeed>>;
beforeAll(async () => {
  s = await resetAndSeed();
});

describe('invite links', () => {
  it('round-trips and rejects tampering, expiry and bad roles', () => {
    const t = createInviteToken('org1', 'CLIENT', 'u1', 1, 1000);
    expect(parseInviteToken(t, 2000)).toMatchObject({ o: 'org1', r: 'CLIENT', by: 'u1' });
    expect(parseInviteToken(t, 1000 + 86_400_001)).toBeNull();
    const [payload, sig] = t.split('.');
    const forged = Buffer.from(JSON.stringify({ o: 'org2', r: 'ADMIN', by: 'u1', exp: 9e15 })).toString('base64url');
    expect(parseInviteToken(`${forged}.${sig}`, 2000)).toBeNull();
    expect(parseInviteToken(`${payload}.AAAA`, 2000)).toBeNull();
    expect(parseInviteToken('garbage')).toBeNull();
    expect(parseInviteToken(undefined)).toBeNull();
  });

  it('an invite lets an existing user join with exactly the invited role', async () => {
    const t = createInviteToken(s.orgA.id, 'MANAGER', s.admin.id, 1);
    const stranger = await createAccount({ name: 'N', email: 'n@example.com', password: 'another pass 77', orgName: 'N Org' });
    if (!stranger.ok) throw new Error('signup');
    expect((await acceptInvite(stranger.userId, t)).ok).toBe(true);
    expect((await resolveTenant(stranger.userId, s.orgA.id))!.role).toBe('MANAGER');
  });

  it('an invite never changes the role of an existing member', async () => {
    const t = createInviteToken(s.orgA.id, 'MANAGER', s.admin.id, 1);
    expect((await acceptInvite(s.client.id, t)).ok).toBe(true);
    expect((await resolveTenant(s.client.id, s.orgA.id))!.role).toBe('CLIENT');
  });

  it('is only valid while its creator is still an ADMIN of that organization', async () => {
    const asManager = createInviteToken(s.orgB.id, 'CLIENT', s.admin.id, 1); // admin is only MANAGER in orgB
    expect(await resolveInvite(asManager)).toBeNull();
    const t = createInviteToken(s.orgA.id, 'CLIENT', s.admin.id, 1);
    expect(await resolveInvite(t)).toMatchObject({ organizationId: s.orgA.id, role: 'CLIENT' });
    await prisma.membership.update({ where: { userId_organizationId: { userId: s.admin.id, organizationId: s.orgA.id } }, data: { role: 'CLIENT' } });
    expect(await resolveInvite(t)).toBeNull();
  });

  it('signing up through an invite creates the user inside the org and no new organization', async () => {
    await prisma.membership.update({ where: { userId_organizationId: { userId: s.admin.id, organizationId: s.orgA.id } }, data: { role: 'ADMIN' } });
    const before = await prisma.organization.count();
    const r = await createAccount({ name: 'J', email: 'j@example.com', password: 'another pass 77', orgName: '' }, new Date(), { joinOrganizationId: s.orgA.id, joinRole: 'CLIENT' });
    if (!r.ok) throw new Error('signup');
    expect(await prisma.organization.count()).toBe(before);
    expect((await resolveTenant(r.userId, s.orgA.id))!.role).toBe('CLIENT');
    expect(await prisma.membership.count({ where: { userId: r.userId } })).toBe(1);
  });
});
