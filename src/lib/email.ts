import { emailEnabled } from './features';

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

type SmtpSend = (m: Mail & { from: string }) => Promise<void>;
let smtpOverride: SmtpSend | null = null;
/** Test hook: replace the SMTP transport. */
export function setSmtpTransport(fn: SmtpSend | null) {
  smtpOverride = fn;
}

/**
 * Send a plain-text email through Resend (RESEND_API_KEY) or SMTP (SMTP_URL, e.g. smtps://user:pass@host:465).
 * EMAIL_FROM is required. Throws if email is not configured or the provider refuses.
 */
export async function sendEmail(mail: Mail): Promise<void> {
  if (!emailEnabled()) throw new Error('Email is not configured');
  const from = process.env.EMAIL_FROM as string;
  if (process.env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text }),
    });
    if (!res.ok) throw new Error(`Resend rejected the email (${res.status})`);
    return;
  }
  if (smtpOverride) return smtpOverride({ ...mail, from });
  const nodemailer = await import('nodemailer');
  await nodemailer.createTransport(process.env.SMTP_URL as string).sendMail({ from, to: mail.to, subject: mail.subject, text: mail.text });
}
