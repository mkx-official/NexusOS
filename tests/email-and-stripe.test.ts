import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { prisma } from '@/lib/db';
import { setSmtpTransport, sendEmail } from '@/lib/email';
import { confirmEmail, isUnverified, requestPasswordReset, resetPassword, resetToken, startVerification, verifyToken } from '@/lib/auth/recovery';
import { applyStripeEvent, startInvoiceCheckout } from '@/lib/billing/pay';
import { verifyStripeSignature } from '@/lib/stripe';
import { resolveTenant } from '@/lib/tenant/context';
import { resetAndSeed } from './helpers';

// These tests use mocked providers (fetch / SMTP transport). Nothing here talks to Resend, an SMTP server or Stripe.
let s: Awaited<ReturnType<typeof resetAndSeed>>;
const sent: { to: string; subject: string; text: string }[] = [];
beforeAll(async () => {
  s = await resetAndSeed();
  await prisma.invoice.create({ data: { organizationId: s.orgA.id, number: 'INV-TEST-1', issuedAt: new Date(), amountCents: 12345, plan: 'Test plan', status: 'PROCESSING' } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  setSmtpTransport(null);
  sent.length = 0;
});
const useSmtp = () => {
  vi.stubEnv('SMTP_URL', 'smtp://mock');
  vi.stubEnv('EMAIL_FROM', 'NexusOS <no-reply@example.com>');
  setSmtpTransport(async (m) => void sent.push(m));
};

describe('email (mocked)', () => {
  it('refuses to send when not configured', async () => {
    await expect(sendEmail({ to: 'a@b.co', subject: 's', text: 't' })).rejects.toThrow();
  });
  it('Resend path posts the right request', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('EMAIL_FROM', 'x@example.com');
    const f = vi.fn(async () => new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', f);
    await sendEmail({ to: 'a@b.co', subject: 'Hi', text: 'Body' });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer re_test');
    expect(JSON.parse(init.body as string)).toMatchObject({ to: ['a@b.co'], subject: 'Hi' });
  });
  it('Resend errors surface', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('EMAIL_FROM', 'x@example.com');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 403 })));
    await expect(sendEmail({ to: 'a@b.co', subject: 'Hi', text: 'B' })).rejects.toThrow(/403/);
  });
  it('reset link works once, expires, and unknown emails are silent', async () => {
    useSmtp();
    await requestPasswordReset('nobody@example.com', 'https://x.test');
    expect(sent).toHaveLength(0);
    await requestPasswordReset(s.admin.email, 'https://x.test');
    expect(sent).toHaveLength(1);
    const token = /reset\?t=([\w.-]+)/.exec(sent[0].text)![1];
    expect((await resetPassword(token, 'short')).ok).toBe(false);
    expect((await resetPassword(token, 'a brand new pass 123')).ok).toBe(true);
    expect((await resetPassword(token, 'another new pass 456')).ok).toBe(false); // single use
    const u = await prisma.user.findUniqueOrThrow({ where: { id: s.admin.id } });
    expect(resetToken(u.id, u.passwordHash, 0)).toBeTruthy();
    const old = resetToken(u.id, u.passwordHash, 1000);
    expect((await resetPassword(old, 'yet another pass 789', 1000 + 3_600_001)).ok).toBe(false); // expired
  });
  it('verification blocks until the link is confirmed', async () => {
    useSmtp();
    await startVerification(s.admin.id, s.admin.email, 'https://x.test');
    expect(await isUnverified(s.admin.id)).toBe(true);
    expect(sent[0].text).toContain('https://x.test/api/auth/verify?t=');
    expect(await confirmEmail('garbage')).toBe(false);
    expect(await confirmEmail(verifyToken(s.admin.id, 0), 1 + 3 * 86_400_000 + 1)).toBe(false);
    expect(await isUnverified(s.admin.id)).toBe(true);
    expect(await confirmEmail(verifyToken(s.admin.id))).toBe(true);
    expect(await isUnverified(s.admin.id)).toBe(false);
  });
});

const SECRET = 'whsec_test';
const sign = (payload: string, t: number) => `t=${t},v1=${createHmac('sha256', SECRET).update(`${t}.${payload}`).digest('hex')}`;

describe('stripe (mocked)', () => {
  it('verifies signatures and rejects forgeries and stale timestamps', () => {
    const now = 1_700_000_000_000;
    const t = Math.floor(now / 1000);
    expect(verifyStripeSignature('{}', sign('{}', t), SECRET, now)).toBe(true);
    expect(verifyStripeSignature('{"a":1}', sign('{}', t), SECRET, now)).toBe(false);
    expect(verifyStripeSignature('{}', sign('{}', t - 301), SECRET, now)).toBe(false);
    expect(verifyStripeSignature('{}', null, SECRET, now)).toBe(false);
    expect(verifyStripeSignature('{}', `t=${t},v1=deadbeef`, SECRET, now)).toBe(false);
  });

  it('checkout is scoped to the caller org and sends the exact amount', async () => {
    vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x');
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', SECRET);
    const f = vi.fn(async () => new Response(JSON.stringify({ id: 'cs_1', url: 'https://checkout.stripe.test/c' }), { status: 200 }));
    vi.stubGlobal('fetch', f);
    const inv = await prisma.invoice.findFirstOrThrow({ where: { organizationId: s.orgA.id, status: { not: 'PAID' } } });
    const ctx = (await resolveTenant(s.admin.id, s.orgA.id))!;
    const r = await startInvoiceCheckout(ctx, inv.id, 'https://x.test');
    expect(r.url).toContain('checkout.stripe.test');
    const body = new URLSearchParams((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.get('line_items[0][price_data][unit_amount]')).toBe(String(inv.amountCents));
    expect(body.get('metadata[organizationId]')).toBe(s.orgA.id);
    const other = await prisma.invoice.findFirstOrThrow({ where: { organizationId: { not: s.orgA.id } } });
    await expect(startInvoiceCheckout(ctx, other.id, 'https://x.test')).rejects.toThrow();
  });

  it('webhook marks paid only on exact match, once', async () => {
    const inv = await prisma.invoice.findFirstOrThrow({ where: { organizationId: s.orgA.id, status: { not: 'PAID' } } });
    const ev = (over: object = {}, orgId = s.orgA.id, amount = inv.amountCents) => ({
      type: 'checkout.session.completed',
      data: { object: { payment_status: 'paid', currency: 'usd', amount_total: amount, metadata: { invoiceId: inv.id, organizationId: orgId }, ...over } },
    });
    expect(await applyStripeEvent(ev({ payment_status: 'unpaid' }))).toBe('ignored');
    expect(await applyStripeEvent(ev({}, s.orgA.id, inv.amountCents + 1))).toBe('ignored');
    const foreign = await prisma.organization.findFirstOrThrow({ where: { id: { not: s.orgA.id } } });
    expect(await applyStripeEvent(ev({}, foreign.id))).toBe('ignored');
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: inv.id } })).status).not.toBe('PAID');
    expect(await applyStripeEvent(ev())).toBe('paid');
    expect(await applyStripeEvent(ev())).toBe('ignored'); // idempotent
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: inv.id } })).status).toBe('PAID');
  });
});
