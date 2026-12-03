import { createHash } from 'node:crypto';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface InvoiceDocInput {
  number: string;
  issuedAt: Date;
  amountCents: number;
  plan: string;
  status: string;
  organizationName: string;
  organizationSlug: string;
}

/** SHA-256 over the invoice fields. Lets a reader check the PDF matches the ledger row. */
export function invoiceFingerprint(i: InvoiceDocInput): string {
  const canonical = [i.organizationSlug, i.number, i.issuedAt.toISOString(), i.amountCents, i.plan, i.status].join('|');
  return createHash('sha256').update(canonical).digest('hex');
}

const usd = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

export async function renderInvoicePdf(input: InvoiceDocInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Invoice ${input.number}`);
  pdf.setProducer('NexusOS');
  const page = pdf.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const mono = await pdf.embedFont(StandardFonts.Courier);

  const obsidian = rgb(0.024, 0.027, 0.043);
  const card = rgb(0.043, 0.051, 0.078);
  const blue = rgb(0.145, 0.388, 0.922);
  const violet = rgb(0.486, 0.227, 0.929);
  const white = rgb(0.96, 0.96, 0.98);
  const muted = rgb(0.6, 0.62, 0.68);
  const hair = rgb(0.16, 0.18, 0.24);

  page.drawRectangle({ x: 0, y: 0, width, height, color: obsidian });
  page.drawRectangle({ x: 0, y: height - 6, width: width / 2, height: 6, color: blue });
  page.drawRectangle({ x: width / 2, y: height - 6, width: width / 2, height: 6, color: violet });

  page.drawText('NEXUS', { x: 48, y: height - 70, size: 22, font: bold, color: white });
  page.drawText('//OS', { x: 48 + bold.widthOfTextAtSize('NEXUS', 22), y: height - 70, size: 22, font, color: blue });
  page.drawText('TAX INVOICE', { x: width - 48 - bold.widthOfTextAtSize('TAX INVOICE', 14), y: height - 68, size: 14, font: bold, color: white });

  page.drawRectangle({ x: 48, y: height - 240, width: width - 96, height: 130, color: card, borderColor: hair, borderWidth: 1 });
  const row = (label: string, value: string, y: number, valueFont = font) => {
    page.drawText(label, { x: 68, y, size: 9, font: mono, color: muted });
    page.drawText(value, { x: 200, y, size: 11, font: valueFont, color: white });
  };
  row('INVOICE NO.', input.number, height - 140, bold);
  row('BILLED TO', input.organizationName, height - 162);
  row('ISSUE DATE', input.issuedAt.toISOString().slice(0, 10), height - 184);
  row('STATUS', input.status, height - 206);

  const tableTop = height - 290;
  page.drawText('DESCRIPTION', { x: 48, y: tableTop, size: 9, font: mono, color: muted });
  page.drawText('AMOUNT', { x: width - 48 - mono.widthOfTextAtSize('AMOUNT', 9), y: tableTop, size: 9, font: mono, color: muted });
  page.drawLine({ start: { x: 48, y: tableTop - 10 }, end: { x: width - 48, y: tableTop - 10 }, thickness: 0.6, color: hair });
  page.drawText(input.plan, { x: 48, y: tableTop - 34, size: 12, font, color: white });
  const amount = usd(input.amountCents);
  page.drawText(amount, { x: width - 48 - font.widthOfTextAtSize(amount, 12), y: tableTop - 34, size: 12, font, color: white });
  page.drawLine({ start: { x: 48, y: tableTop - 56 }, end: { x: width - 48, y: tableTop - 56 }, thickness: 0.6, color: hair });

  const totalLabel = 'TOTAL (USD)';
  page.drawText(totalLabel, { x: width - 48 - 190, y: tableTop - 90, size: 10, font: mono, color: muted });
  const totalText = amount;
  page.drawText(totalText, { x: width - 48 - bold.widthOfTextAtSize(totalText, 20), y: tableTop - 96, size: 20, font: bold, color: white });

  const fp = invoiceFingerprint(input);
  page.drawText('DOCUMENT FINGERPRINT (SHA-256)', { x: 48, y: 110, size: 8, font: mono, color: muted });
  page.drawText(fp.slice(0, 32), { x: 48, y: 96, size: 8, font: mono, color: blue });
  page.drawText(fp.slice(32), { x: 48, y: 84, size: 8, font: mono, color: blue });
  page.drawText('Generated server-side by NexusOS. Demo data, not a real tax document.', { x: 48, y: 52, size: 8, font, color: muted });

  return pdf.save();
}
