import { NextResponse } from 'next/server';
import { confirmEmail } from '@/lib/auth/recovery';
import { appUrl, emailEnabled } from '@/lib/features';

export async function GET(req: Request) {
  const base = appUrl(req);
  if (!emailEnabled()) return NextResponse.redirect(`${base}/login`);
  const ok = await confirmEmail(new URL(req.url).searchParams.get('t'));
  return NextResponse.redirect(`${base}/login?verified=${ok ? '1' : '0'}`);
}
