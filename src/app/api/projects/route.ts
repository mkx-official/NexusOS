import { NextResponse } from 'next/server';
import { handleError, tenantFor } from '@/lib/tenant/http';
import { createProject } from '@/lib/tenant/work';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { organizationId?: string; title?: string; environment?: string } | null;
  const { ctx, error } = await tenantFor(body?.organizationId);
  if (error) return error;
  try {
    const p = await createProject(ctx, body ?? {});
    return NextResponse.json({ id: p.id, code: p.code }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
