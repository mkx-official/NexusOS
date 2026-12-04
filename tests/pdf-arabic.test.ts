import { describe, expect, it } from 'vitest';
import { hasArabic, renderInvoicePdf, splitRuns } from '@/lib/billing/invoice-pdf';

describe('invoice PDF with Arabic', () => {
  it('splits mixed text into Arabic and non-Arabic runs', () => {
    const runs = splitRuns('مؤسسة Sam 2026');
    expect(runs.some((r) => r.arabic)).toBe(true);
    expect(runs.some((r) => !r.arabic && r.text.includes('Sam'))).toBe(true);
    expect(hasArabic('Sam')).toBe(false);
  });
  it('renders without throwing for Arabic, mixed and CJK text', async () => {
    for (const plan of ['تصميم موقع إلكتروني', 'Design تصميم 2026', '日本語 test']) {
      const bytes = await renderInvoicePdf({ number: 'INV-2026-001', issuedAt: new Date(), amountCents: 125050, plan, status: 'PAID', organizationName: 'مؤسسة Sam', organizationSlug: 'x' });
      expect(Buffer.from(bytes).subarray(0, 4).toString()).toBe('%PDF');
      expect(bytes.length).toBeGreaterThan(5000);
    }
  });
});
