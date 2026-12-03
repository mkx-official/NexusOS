import { NextResponse } from 'next/server';
import { authenticateKey } from '@/lib/tenant/keys';

/** Example gateway endpoint: authenticates with `Authorization: Bearer nx_live_...`. */
export async function GET(req: Request) {
  const header = req.headers.get('authorization') ?? '';
  const secret = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const auth = secret ? await authenticateKey(secret) : null;
  if (!auth) return NextResponse.json({ error: 'Invalid or revoked API key' }, { status: 401 });
  return NextResponse.json({ ok: true, organization: auth.organization.slug, usage: auth.organization.apiUsage, limit: auth.organization.apiLimit });
}
