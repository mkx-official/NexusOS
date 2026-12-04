import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth/session';
import { resolveTenant } from '@/lib/tenant/context';
import { DemoReadOnlyError, ForbiddenError } from '@/lib/tenant/rbac';
import { InputError } from '@/lib/tenant/work';
import { mintKey, revokeKey } from '@/lib/tenant/keys';

async function tenantFor(organizationId: unknown) {
  const userId = await getSessionUserId();
  if (!userId) return { error: NextResponse.json({ error: 'Unauthenticated' }, { status: 401 }) };
  if (typeof organizationId !== 'string') return { error: NextResponse.json({ error: 'organizationId required' }, { status: 400 }) };
  const ctx = await resolveTenant(userId, organizationId);
  // Not a member: answer 404 so tenant ids cannot be probed.
  if (!ctx) return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  return { ctx };
}

function handle(err: unknown) {
  if (err instanceof DemoReadOnlyError) return NextResponse.json({ error: err.message, code: err.code }, { status: 403 });
  if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
  if (err instanceof InputError) return NextResponse.json({ error: err.message }, { status: err.status });
  throw err;
}

/** Mint a key. Returns the raw secret exactly once. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { organizationId?: string; name?: string } | null;
  const { ctx, error } = await tenantFor(body?.organizationId);
  if (error) return error;
  const name = body?.name?.trim();
  if (!name || name.length > 80) return NextResponse.json({ error: 'name must be 1-80 characters' }, { status: 400 });
  try {
    const { secret, key } = await mintKey(ctx, name);
    return NextResponse.json({ secret, key: { id: key.id, name: key.name, prefix: key.prefix, status: key.status } }, { status: 201 });
  } catch (e) {
    return handle(e);
  }
}

/** Revoke a key in the caller's organization. */
export async function DELETE(req: Request) {
  const body = (await req.json().catch(() => null)) as { organizationId?: string; keyId?: string } | null;
  const { ctx, error } = await tenantFor(body?.organizationId);
  if (error) return error;
  if (!body?.keyId) return NextResponse.json({ error: 'keyId required' }, { status: 400 });
  try {
    const revoked = await revokeKey(ctx, body.keyId);
    if (!revoked) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handle(e);
  }
}
