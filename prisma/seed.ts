import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const DEMO_PASSWORD = 'NexusDemo#2026';

/** Deterministic demo secret (never a real credential): only its hash is stored. */
function demoSecret(first4: string, last4: string, seed: string): string {
  const mid = createHash('sha256').update(seed).digest('hex').slice(0, 16);
  return `nx_live_${first4}${mid}${last4}`;
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
const d = (iso: string) => new Date(`${iso}T09:00:00Z`);

async function main() {
  // Idempotent, and safe on a database that has real sign-ups: only the demo
  // organizations and demo users are removed (organization delete cascades to
  // their projects, keys, invoices and memberships).
  await prisma.organization.deleteMany({ where: { slug: { in: ['orbital-ai', 'kinetix-ops'] } } });
  await prisma.user.deleteMany({ where: { email: { in: ['admin@nexus.demo', 'client@orbital.demo'] } } });

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const admin = await prisma.user.create({ data: { email: 'admin@nexus.demo', name: 'Maya Chen', passwordHash } });
  const client = await prisma.user.create({ data: { email: 'client@orbital.demo', name: 'Jonas Weber', passwordHash } });

  const orbital = await prisma.organization.create({
    data: {
      name: 'Orbital Dynamics AI',
      slug: 'orbital-ai',
      tier: 'ENTERPRISE PRO',
      apiLimit: 1_000_000,
      apiUsage: 842_500,
      mrrCents: 249_000,
      nextBilling: d('2027-01-01'),
    },
  });
  const kinetix = await prisma.organization.create({
    data: {
      name: 'Kinetix Robotics Corp',
      slug: 'kinetix-ops',
      tier: 'SCALE TIER',
      apiLimit: 500_000,
      apiUsage: 310_200,
      mrrCents: 89_000,
      nextBilling: d('2026-12-18'),
    },
  });

  // Same person, different role per tenant. Plus a CLIENT who only belongs to Orbital.
  await prisma.membership.createMany({
    data: [
      { userId: admin.id, organizationId: orbital.id, role: 'ADMIN' },
      { userId: admin.id, organizationId: kinetix.id, role: 'MANAGER' },
      { userId: client.id, organizationId: orbital.id, role: 'CLIENT' },
    ],
  });

  await prisma.project.createMany({
    data: [
      { organizationId: orbital.id, code: 'PRJ-901', title: 'Zero-Trust Auth Mesh Integration', environment: 'PRODUCTION', progress: 92, eta: '2D' },
      { organizationId: orbital.id, code: 'PRJ-904', title: 'Multi-Region Edge Telemetry Pipeline', environment: 'STAGING', progress: 68, eta: '6D' },
      { organizationId: orbital.id, code: 'PRJ-909', title: 'Automated SOC2 Compliance Exporter', environment: 'STAGING', progress: 45, eta: '12D' },
      { organizationId: kinetix.id, code: 'PRJ-412', title: 'Fleet Firmware OTA Signing Service', environment: 'PRODUCTION', progress: 100, eta: 'LIVE' },
      { organizationId: kinetix.id, code: 'PRJ-419', title: 'Real-Time LiDAR Stream Ingestion', environment: 'STAGING', progress: 54, eta: '9D' },
    ],
  });

  const now = Date.now();
  const keys: { org: string; name: string; first: string; last: string; created: string; lastUsedMins: number }[] = [
    { org: orbital.id, name: 'Production Edge Gateway', first: '89f4', last: 'c92a', created: '2026-11-12', lastUsedMins: 2 },
    { org: orbital.id, name: 'CI/CD Automated Runner', first: '31b0', last: '77e1', created: '2026-10-28', lastUsedMins: 240 },
    { org: kinetix.id, name: 'Fleet Telemetry Broker', first: '55d2', last: '10fa', created: '2026-11-20', lastUsedMins: 0 },
  ];
  for (const k of keys) {
    const secret = demoSecret(k.first, k.last, k.name);
    await prisma.apiKey.create({
      data: {
        organizationId: k.org,
        createdById: admin.id,
        name: k.name,
        prefix: `nx_live_${k.first}...${k.last}`,
        keyHash: sha256(secret),
        createdAt: d(k.created),
        lastUsedAt: new Date(now - k.lastUsedMins * 60_000),
      },
    });
  }

  await prisma.invoice.createMany({
    data: [
      { organizationId: orbital.id, number: 'INV-2026-011', issuedAt: d('2026-12-01'), amountCents: 249_000, plan: 'Enterprise Pro Monthly', status: 'PAID' },
      { organizationId: orbital.id, number: 'INV-2026-010', issuedAt: d('2026-11-01'), amountCents: 249_000, plan: 'Enterprise Pro Monthly', status: 'PAID' },
      { organizationId: kinetix.id, number: 'INV-2026-089', issuedAt: d('2026-11-18'), amountCents: 89_000, plan: 'Scale Tier Monthly', status: 'PAID' },
    ],
  });

  console.log('Seeded 2 organizations, 2 users, 3 memberships, 5 projects, 3 API keys, 3 invoices.');
  console.log(`Demo logins (password: ${DEMO_PASSWORD})`);
  console.log('  admin@nexus.demo   ADMIN @ Orbital Dynamics AI, MANAGER @ Kinetix Robotics Corp');
  console.log('  client@orbital.demo CLIENT @ Orbital Dynamics AI only');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
