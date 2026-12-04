import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth/session';
import { resolveTenant } from './context';
import { DemoReadOnlyError, ForbiddenError } from './rbac';
import { InputError } from './work';

/** Resolve the caller's tenant from the session and a body-supplied organizationId. */
export async function tenantFor(organizationId: unknown) {
  const userId = await getSessionUserId();
  if (!userId) return { error: NextResponse.json({ error: 'Unauthenticated' }, { status: 401 }) };
  if (typeof organizationId !== 'string') return { error: NextResponse.json({ error: 'organizationId required' }, { status: 400 }) };
  const ctx = await resolveTenant(userId, organizationId);
  // Not a member: answer 404 so tenant ids cannot be probed.
  if (!ctx) return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  return { ctx };
}

export function handleError(err: unknown) {
  if (err instanceof DemoReadOnlyError) return NextResponse.json({ error: err.message, code: err.code }, { status: 403 });
  if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
  if (err instanceof InputError) return NextResponse.json({ error: err.message, status: err.status }, { status: err.status });
  throw err;
}
