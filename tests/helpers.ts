import { prisma } from '@/lib/db';

export async function resetAndSeed() {
  await prisma.apiKey.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.project.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.user.deleteMany();

  const admin = await prisma.user.create({ data: { email: 'a@t.dev', name: 'Admin', passwordHash: 'x' } });
  const client = await prisma.user.create({ data: { email: 'c@t.dev', name: 'Client', passwordHash: 'x' } });
  const mk = (slug: string) =>
    prisma.organization.create({
      data: { name: slug.toUpperCase(), slug, tier: 'SCALE TIER', apiLimit: 1000, mrrCents: 10000, nextBilling: new Date('2027-01-01') },
    });
  const orgA = await mk('alpha');
  const orgB = await mk('bravo');
  await prisma.membership.createMany({
    data: [
      { userId: admin.id, organizationId: orgA.id, role: 'ADMIN' },
      { userId: admin.id, organizationId: orgB.id, role: 'MANAGER' },
      { userId: client.id, organizationId: orgA.id, role: 'CLIENT' },
    ],
  });
  for (const org of [orgA, orgB]) {
    await prisma.project.create({ data: { organizationId: org.id, code: `PRJ-${org.slug}`, title: `Project of ${org.slug}`, environment: 'STAGING', progress: 10, eta: '1D' } });
    await prisma.invoice.create({ data: { organizationId: org.id, number: `INV-${org.slug}`, issuedAt: new Date('2026-12-01'), amountCents: 10000, plan: 'Monthly', status: 'PAID' } });
  }
  return { admin, client, orgA, orgB };
}
