import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';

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

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
export const hasArabic = (text: string) => ARABIC.test(text);

/** Keep Latin-1 and Arabic. Anything else (the PDF fonts cannot draw it) becomes "?" so rendering never throws. */
export function pdfSafe(text: string): string {
  return text.replace(/[\r\n\t]+/g, ' ').replace(/[^\x20-\x7E\xA0-\xFF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g, '?');
}

/** Split into runs: Arabic script (with the spaces and punctuation between Arabic words) versus everything else. */
export function splitRuns(text: string): { text: string; arabic: boolean }[] {
  const runs: { text: string; arabic: boolean }[] = [];
  for (const ch of text) {
    const ar = ARABIC.test(ch);
    const neutral = /[\s\u060C\u061B\u061F]/.test(ch);
    const last = runs[runs.length - 1];
    if (last && (last.arabic === ar || (neutral && last.arabic))) last.text += ch;
    else if (last && !last.arabic && neutral) last.text += ch;
    else runs.push({ text: ch, arabic: ar });
  }
  return runs;
}

let fontBytes: Promise<Buffer> | null = null;
const loadArabicFont = () => (fontBytes ??= readFile(path.join(process.cwd(), 'src/assets/fonts/NotoNaskhArabic-Regular.ttf')));

interface Fonts { latin: PDFFont; arabic: PDFFont }

/**
 * Draw one line. Latin text is drawn left to right from x. A line that contains Arabic is laid out
 * right to left: its right edge sits at `rightX`, runs go right to left, Arabic runs are shaped by
 * the embedded font, and Latin or digit runs inside it stay left to right.
 */
function drawLine(page: PDFPage, text: string, o: { x: number; rightX: number; y: number; size: number; color: RGB }, f: Fonts) {
  const clean = pdfSafe(text);
  if (!hasArabic(clean)) {
    page.drawText(clean, { x: o.x, y: o.y, size: o.size, font: f.latin, color: o.color });
    return;
  }
  let cursor = o.rightX;
  for (const run of splitRuns(clean)) {
    const font = run.arabic ? f.arabic : f.latin;
    const t = run.arabic ? run.text.trim() : run.text.replace(/\?/g, '?');
    if (!t) { cursor -= f.latin.widthOfTextAtSize(' ', o.size); continue; }
    const w = font.widthOfTextAtSize(t, o.size);
    cursor -= w;
    page.drawText(t, { x: cursor, y: o.y, size: o.size, font, color: o.color });
    if (run.text !== run.text.trim() || run.text.endsWith(' ')) cursor -= f.latin.widthOfTextAtSize(' ', o.size) * (run.arabic ? 1 : 0);
  }
}

const usd = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

export async function renderInvoicePdf(input: InvoiceDocInput): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`Invoice ${input.number}`);
  pdf.setProducer('NexusOS');
  const page = pdf.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const mono = await pdf.embedFont(StandardFonts.Courier);
  const fonts: Fonts = { latin: font, arabic: await pdf.embedFont(await loadArabicFont(), { subset: true }) };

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
  page.drawText('INVOICE', { x: width - 48 - bold.widthOfTextAtSize('INVOICE', 14), y: height - 68, size: 14, font: bold, color: white });

  page.drawRectangle({ x: 48, y: height - 240, width: width - 96, height: 130, color: card, borderColor: hair, borderWidth: 1 });
  const row = (label: string, value: string, y: number, valueFont = font) => {
    page.drawText(label, { x: 68, y, size: 9, font: mono, color: muted });
    drawLine(page, value, { x: 200, rightX: width - 68, y, size: 11, color: white }, { latin: valueFont, arabic: fonts.arabic });
  };
  row('INVOICE NO.', input.number, height - 140, bold);
  row('BILLED TO', input.organizationName, height - 162);
  row('ISSUE DATE', input.issuedAt.toISOString().slice(0, 10), height - 184);
  row('STATUS', input.status, height - 206);

  const tableTop = height - 290;
  page.drawText('DESCRIPTION', { x: 48, y: tableTop, size: 9, font: mono, color: muted });
  page.drawText('AMOUNT', { x: width - 48 - mono.widthOfTextAtSize('AMOUNT', 9), y: tableTop, size: 9, font: mono, color: muted });
  page.drawLine({ start: { x: 48, y: tableTop - 10 }, end: { x: width - 48, y: tableTop - 10 }, thickness: 0.6, color: hair });
  drawLine(page, input.plan.slice(0, 80), { x: 48, rightX: width - 48 - 150, y: tableTop - 34, size: 12, color: white }, fonts);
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
  page.drawText('Generated by NexusOS. Informational document, not a tax invoice.', { x: 48, y: 52, size: 8, font, color: muted });

  return pdf.save();
}
