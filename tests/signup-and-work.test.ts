import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import { createAccount, deleteAccount, validateSignup, slugify } from '@/lib/auth/signup';
import { rateLimit, resetRateLimits } from '@/lib/ratelimit';
import { resolveTenant } from '@/lib/tenant/context';
import { getDashboard, getInvoiceForTenant, listWorkspaces } from '@/lib/tenant/queries';
import { addMember, createInvoice, createProject, InputError, parseAmountCents, removeMember } from '@/lib/tenant/work';
import { mintKey, revokeKey } from '@/lib/tenant/keys';
import { ForbiddenError, can } from '@/lib/tenant/rbac';
import { pdfSafe, renderInvoicePdf } from '@/lib/billing/invoice-pdf';
import { resetAndSeed } from './helpers';

const good = { name: 'Sam', email: '  Sam@Example.com ', password: 'correct horse 42', orgName: 'Sam Studio' };

describe('signup validation', () => {
  it('normalizes and accepts good input', () => {
    const v = validateSignup(good);
    expect(v).toMatchObject({ ok: true, email: 'sam@example.com', orgName: 'Sam Studio' });
  });
  it('trims the password', () => {
    const v = validateSignup({ ...good, password: '  correct horse 42 \n' });
    expect(v.ok && v.password).toBe('correct horse 42');
  });
  it('rejects bad email, weak or oversized password, bad names', () => {
    expect(validateSignup({ ...good, email: 'nope' })).toEqual({ ok: false, error: 'invalid_email' });
    expect(validateSignup({ ...good, password: 'short1' })).toEqual({ ok: false, error: 'weak_password' });
    expect(validateSignup({ ...good, password: 'onlyletterspassword' })).toEqual({ ok: false, error: 'weak_password' });
    expect(validateSignup({ ...good, password: '1234567890123' })).toEqual({ ok: false, error: 'weak_password' });
    expect(validateSignup({ ...good, password: 'a1'.repeat(40) })).toEqual({ ok: false, error: 'weak_password' });
    expect(validateSignup({ ...good, name: '' })).toEqual({ ok: false, error: 'invalid_name' });
    expect(validateSignup({ ...good, orgName: 'x' })).toEqual({ ok: false, error: 'invalid_org' });
    expect(validateSignup({ ...good, email: 123 })).toEqual({ ok: false, error: 'invalid_email' });
  });
  it('slugs are url safe and unique per call', () => {
    expect(slugify('Mekha & Co!')).toMatch(/^mekha-co-[0-9a-f]{6}$/);
    expect(slugify('مؤسسة')).toMatch(/^workspace-[0-9a-f]{6}$/);
    expect(slugify('A')).not.toBe(slugify('A'));
  });
});

describe('rate limiter', () => {
  beforeEach(() => resetRateLimits());
  it('blocks after the limit and recovers after the window', () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit('k', 3, 1000, t0).ok).toBe(true);
    const blocked = rateLimit('k', 3, 1000, t0 + 10);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    expect(rateLimit('k', 3, 1000, t0 + 1001).ok).toBe(true);
    expect(rateLimit('other', 3, 1000, t0).ok).toBe(true);
  });
});

describe('self-signup, workspace features and isolation', () => {
  let s: Awaited<ReturnType<typeof resetAndSeed>>;
  let u1: string;
  let u2: string;
  beforeAll(async () => {
    s = await resetAndSeed();
    const a = validateSignup(good);
    if (!a.ok) throw new Error('bad fixture');
    const r1 = await createAccount(a);
    const r2 = await createAccount({ name: 'Eve', email: 'eve@example.com', password: 'another pass 77', orgName: 'Eve Ltd' });
    if (!r1.ok || !r2.ok) throw new Error('signup failed');
    u1 = r1.userId;
    u2 = r2.userId;
  });

  it('creates a user with a hashed password and their own empty ADMIN organization', async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: u1 } });
    expect(user.passwordHash).not.toContain('correct horse');
    expect(await bcrypt.compare('correct horse 42', user.passwordHash)).toBe(true);
    const ws = await listWorkspaces(u1);
    expect(ws).toHaveLength(1);
    expect(ws[0]).toMatchObject({ name: 'Sam Studio', role: 'ADMIN', tier: 'FREE' });
    const ctx = (await resolveTenant(u1, ws[0].id))!;
    const d = await getDashboard(ctx);
    expect(d.projects).toEqual([]);
    expect(d.invoices).toEqual([]);
    expect(d.apiKeys).toEqual([]);
    expect(d.members.map((m) => m.email)).toEqual(['sam@example.com']);
  });

  it('rejects a duplicate email', async () => {
    const r = await createAccount({ name: 'X', email: 'sam@example.com', password: 'correct horse 42', orgName: 'Dup Org' });
    expect(r).toEqual({ ok: false, error: 'email_taken' });
  });

  it('new users cannot see or reach demo/seeded organizations', async () => {
    expect(await resolveTenant(u1, s.orgA.id)).toBeNull();
    expect((await listWorkspaces(u1)).map((w) => w.id)).not.toContain(s.orgA.id);
    const mine = (await resolveTenant(u1, (await listWorkspaces(u1))[0].id))!;
    const invA = await prisma.invoice.findFirstOrThrow({ where: { organizationId: s.orgA.id } });
    expect(await getInvoiceForTenant(mine, invA.id)).toBeNull();
    expect(await revokeKey(mine, 'whatever')).toBe(false);
  });

  it('creates projects and invoices only in the caller organization', async () => {
    const ws1 = (await listWorkspaces(u1))[0];
    const ws2 = (await listWorkspaces(u2))[0];
    const c1 = (await resolveTenant(u1, ws1.id))!;
    const c2 = (await resolveTenant(u2, ws2.id))!;
    await createProject(c1, { title: ' Acme redesign ', environment: 'PRODUCTION' });
    const inv = await createInvoice(c1, { description: 'Design work', amount: '1,250.50', status: 'PAID' });
    expect(inv.amountCents).toBe(125050);
    expect(inv.number).toMatch(/^INV-\d{4}-001$/);
    const d1 = await getDashboard(c1);
    expect(d1.projects.map((p) => p.title)).toEqual(['Acme redesign']);
    expect(d1.invoices).toHaveLength(1);
    const d2 = await getDashboard(c2);
    expect(d2.projects).toEqual([]);
    expect(d2.invoices).toEqual([]);
    expect(await getInvoiceForTenant(c2, inv.id)).toBeNull();
    const second = await createInvoice(c1, { description: 'More', amount: 10 });
    expect(second.number).toMatch(/-002$/);
    expect(second.status).toBe('PROCESSING');
  });

  it('validates input', async () => {
    const c1 = (await resolveTenant(u1, (await listWorkspaces(u1))[0].id))!;
    await expect(createProject(c1, { title: '  ' })).rejects.toBeInstanceOf(InputError);
    await expect(createInvoice(c1, { description: 'x', amount: '-5' })).rejects.toBeInstanceOf(InputError);
    await expect(createInvoice(c1, { description: 'x', amount: '0' })).rejects.toBeInstanceOf(InputError);
    await expect(createInvoice(c1, { description: '', amount: '5' })).rejects.toBeInstanceOf(InputError);
    expect(parseAmountCents('12.345')).toBeNull();
    expect(parseAmountCents('abc')).toBeNull();
    expect(parseAmountCents('0.10')).toBe(10);
  });

  it('CLIENT cannot create projects, invoices, keys or manage members; MANAGER cannot manage members', async () => {
    expect(can('CLIENT', 'project:create')).toBe(false);
    expect(can('CLIENT', 'invoice:create')).toBe(false);
    expect(can('MANAGER', 'member:manage')).toBe(false);
    expect(can('ADMIN', 'member:manage')).toBe(true);
    const clientCtx = (await resolveTenant(s.client.id, s.orgA.id))!;
    await expect(createProject(clientCtx, { title: 'x' })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(createInvoice(clientCtx, { description: 'x', amount: '1' })).rejects.toBeInstanceOf(ForbiddenError);
    await expect(mintKey(clientCtx, 'k')).rejects.toBeInstanceOf(ForbiddenError);
    await expect(addMember(clientCtx, { email: 'a@t.dev', role: 'CLIENT' })).rejects.toBeInstanceOf(ForbiddenError);
    const managerCtx = (await resolveTenant(s.admin.id, s.orgB.id))!;
    await expect(addMember(managerCtx, { email: 'c@t.dev', role: 'CLIENT' })).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('admin adds and removes members; last admin is protected; other tenants stay untouched', async () => {
    const ws1 = (await listWorkspaces(u1))[0];
    const c1 = (await resolveTenant(u1, ws1.id))!;
    await expect(addMember(c1, { email: 'ghost@example.com', role: 'CLIENT' })).rejects.toMatchObject({ status: 404 });
    await addMember(c1, { email: 'eve@example.com', role: 'CLIENT' });
    await expect(addMember(c1, { email: 'eve@example.com', role: 'CLIENT' })).rejects.toMatchObject({ status: 409 });
    expect((await resolveTenant(u2, ws1.id))!.role).toBe('CLIENT');
    // CLIENT member sees invoices but cannot create.
    const eveCtx = (await resolveTenant(u2, ws1.id))!;
    expect((await getDashboard(eveCtx)).invoices.length).toBeGreaterThan(0);
    await expect(createInvoice(eveCtx, { description: 'x', amount: '1' })).rejects.toBeInstanceOf(ForbiddenError);
    expect(await removeMember(c1, u2)).toBe(true);
    expect(await resolveTenant(u2, ws1.id)).toBeNull();
    await expect(removeMember(c1, u1)).rejects.toMatchObject({ status: 409 });
    // removing a user id that is only a member of another org returns false
    expect(await removeMember(c1, s.client.id)).toBe(false);
    expect(await prisma.membership.count({ where: { organizationId: s.orgA.id } })).toBe(2);
  });

  it('keys minted by a new user are scoped to their organization', async () => {
    const ws1 = (await listWorkspaces(u1))[0];
    const c1 = (await resolveTenant(u1, ws1.id))!;
    const { key } = await mintKey(c1, 'my key');
    expect(key.organizationId).toBe(ws1.id);
    const other = (await resolveTenant(s.admin.id, s.orgA.id))!;
    expect(await revokeKey(other, key.id)).toBe(false);
    expect(await revokeKey(c1, key.id)).toBe(true);
  });

  it('PDF renders for new invoices, including non-Latin text', async () => {
    expect(pdfSafe('Café مرحبا\nline 日本')).toBe('Café مرحبا line ??');
    const bytes = await renderInvoicePdf({
      number: 'INV-2026-001',
      issuedAt: new Date(),
      amountCents: 5000,
      plan: 'تصميم موقع',
      status: 'PAID',
      organizationName: 'مؤسسة Sam',
      organizationSlug: 'x',
    });
    expect(Buffer.from(bytes).subarray(0, 4).toString()).toBe('%PDF');
  });

  it('deleting an account removes its solo organization and data, and nothing else', async () => {
    const ws1 = (await listWorkspaces(u1))[0];
    const before = await prisma.organization.count();
    await deleteAccount(u1);
    expect(await prisma.user.findUnique({ where: { id: u1 } })).toBeNull();
    expect(await prisma.organization.findUnique({ where: { id: ws1.id } })).toBeNull();
    expect(await prisma.project.count({ where: { organizationId: ws1.id } })).toBe(0);
    expect(await prisma.invoice.count({ where: { organizationId: ws1.id } })).toBe(0);
    expect(await prisma.organization.count()).toBe(before - 1);
    expect(await prisma.invoice.count({ where: { organizationId: s.orgA.id } })).toBe(1);
    expect(await prisma.user.findUnique({ where: { id: u2 } })).not.toBeNull();
  });
});
