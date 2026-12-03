import { describe, expect, it } from 'vitest';
import { createSessionToken, verifySessionToken } from '@/lib/auth/session';
import { invoiceFingerprint, renderInvoicePdf, type InvoiceDocInput } from '@/lib/billing/invoice-pdf';

describe('session tokens', () => {
  it('round-trips a user id', () => {
    expect(verifySessionToken(createSessionToken('user_1'))).toBe('user_1');
  });
  it('rejects tampering, garbage and expiry', () => {
    const token = createSessionToken('user_1');
    const [payload, sig] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ uid: 'user_2', exp: Date.now() + 1e6 })).toString('base64url');
    expect(verifySessionToken(`${forged}.${sig}`)).toBeNull();
    expect(verifySessionToken(`${payload}.AAAA`)).toBeNull();
    expect(verifySessionToken('garbage')).toBeNull();
    expect(verifySessionToken(undefined)).toBeNull();
    expect(verifySessionToken(token, Date.now() + 9 * 60 * 60 * 1000)).toBeNull();
  });
});

const input: InvoiceDocInput = {
  number: 'INV-2026-011',
  issuedAt: new Date('2026-12-01T09:00:00Z'),
  amountCents: 249000,
  plan: 'Enterprise Pro Monthly',
  status: 'PAID',
  organizationName: 'Orbital Dynamics AI',
  organizationSlug: 'orbital-ai',
};

describe('invoice PDF', () => {
  it('renders a real PDF', async () => {
    const bytes = await renderInvoicePdf(input);
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(1500);
  });
  it('fingerprint is stable and changes with the amount', () => {
    expect(invoiceFingerprint(input)).toBe(invoiceFingerprint({ ...input }));
    expect(invoiceFingerprint(input)).not.toBe(invoiceFingerprint({ ...input, amountCents: 1 }));
    expect(invoiceFingerprint(input)).toMatch(/^[0-9a-f]{64}$/);
  });
});
