import { NextResponse } from 'next/server';
import { handleError, tenantFor } from '@/lib/tenant/http';
import { createInvoice } from '@/lib/tenant/work';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { organizationId?: string; description?: string; amount?: string | number; status?: string } | null;
  const { ctx, error } = await tenantFor(body?.organizationId);
  if (error) return error;
  try {
    const i = await createInvoice(ctx, body ?? {});
    return NextResponse.json({ id: i.id, number: i.number }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
