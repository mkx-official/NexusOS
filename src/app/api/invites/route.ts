import { NextResponse } from 'next/server';
import { createInviteToken, INVITE_DAYS, INVITE_ROLES, type InviteRole } from '@/lib/auth/invite';
import { sendEmail } from '@/lib/email';
import { appUrl, emailEnabled } from '@/lib/features';
import { prisma } from '@/lib/db';
import { rateLimit } from '@/lib/ratelimit';
import { assertCan } from '@/lib/tenant/context';
import { handleError, tenantFor } from '@/lib/tenant/http';

/** Create a shareable invite token (admin only). Nothing is stored and nothing is emailed. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { organizationId?: string; role?: string; days?: number; email?: string } | null;
  const { ctx, error } = await tenantFor(body?.organizationId);
  if (error) return error;
  try {
    assertCan(ctx, 'member:manage');
    const role = INVITE_ROLES.find((r) => r === body?.role) as InviteRole | undefined;
    const days = INVITE_DAYS.find((d) => d === body?.days);
    if (!role || !days) return NextResponse.json({ error: 'role (MANAGER or CLIENT) and days (1, 3 or 7) required' }, { status: 400 });
    if (!rateLimit(`invite:${ctx.userId}`, 30, 60 * 60_000).ok) return NextResponse.json({ error: 'Too many invites' }, { status: 429 });
    const token = createInviteToken(ctx.organizationId, role, ctx.userId, days);
    const to = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    let emailed = false;
    if (to) {
      if (!emailEnabled()) return NextResponse.json({ error: 'Email is not configured on this deployment. Copy the link instead.' }, { status: 501 });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) return NextResponse.json({ error: 'invalid email' }, { status: 400 });
      const org = await prisma.organization.findUnique({ where: { id: ctx.organizationId }, select: { name: true } });
      await sendEmail({ to, subject: `You are invited to ${org?.name ?? 'a NexusOS workspace'}`, text: `You were invited to join ${org?.name ?? 'a workspace'} on NexusOS as ${role}. The link works for ${days} day(s):\n\n${appUrl(req)}/join?t=${token}\n` });
      emailed = true;
    }
    return NextResponse.json({ token, expiresInDays: days, emailed }, { status: 201 });
  } catch (e) {
    return handleError(e);
  }
}
