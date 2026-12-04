import { redirect } from 'next/navigation';
import { getSessionUserId } from '@/lib/auth/session';
import { prisma } from '@/lib/db';
import { resolveTenant } from '@/lib/tenant/context';
import { getDashboard, listWorkspaces } from '@/lib/tenant/queries';
import Dashboard from '@/components/Dashboard';
import { emailEnabled, stripeEnabled } from '@/lib/features';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }: { searchParams: Promise<{ org?: string }> }) {
  const userId = await getSessionUserId();
  if (!userId) redirect('/login');

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
  if (!user) redirect('/login');

  const workspaces = await listWorkspaces(userId);
  if (workspaces.length === 0) redirect('/login');

  // ?org= only selects among organizations the user already belongs to.
  const { org } = await searchParams;
  const active = workspaces.find((w) => w.slug === org) ?? workspaces[0];
  const ctx = await resolveTenant(userId, active.id);
  if (!ctx) redirect('/login');

  const data = await getDashboard(ctx);
  return <Dashboard userName={user.name} workspaces={workspaces} data={data} features={{ email: emailEnabled(), stripe: stripeEnabled() }} />;
}
