/** Optional features switch on from environment variables. With none set, the app is the plain free demo. */
export const emailEnabled = () => !!(process.env.RESEND_API_KEY || process.env.SMTP_URL) && !!process.env.EMAIL_FROM;
export const stripeEnabled = () => !!process.env.STRIPE_SECRET_KEY && !!process.env.STRIPE_WEBHOOK_SECRET;
/** Public base URL used in emailed links and Stripe redirects. Set APP_URL in production. */
export function appUrl(req?: Request): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  return req ? new URL(req.url).origin : 'http://localhost:3000';
}
