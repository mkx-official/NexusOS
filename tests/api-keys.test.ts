import { beforeAll, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { prisma } from '@/lib/db';
import { resolveTenant } from '@/lib/tenant/context';
import { authenticateKey, hashKey, maskKey, mintKey, revokeKey } from '@/lib/tenant/keys';
import { resetAndSeed } from './helpers';

let s: Awaited<ReturnType<typeof resetAndSeed>>;
beforeAll(async () => {
  s = await resetAndSeed();
});

describe('API keys', () => {
  it('hashKey is SHA-256 hex', () => {
    expect(hashKey('abc')).toBe(createHash('sha256').update('abc').digest('hex'));
  });

  it('maskKey keeps only 4 chars at each end', () => {
    expect(maskKey('nx_live_89f4aaaaaaaaaaaaaaaaaaaac92a')).toBe('nx_live_89f4...c92a');
  });

  it('stores only the hash, never the raw secret', async () => {
    const ctx = (await resolveTenant(s.admin.id, s.orgA.id))!;
    const { secret, key } = await mintKey(ctx, 'ci');
    expect(secret).toMatch(/^nx_live_[0-9a-f]{48}$/);
    const row = await prisma.apiKey.findUniqueOrThrow({ where: { id: key.id } });
    expect(row.keyHash).toBe(hashKey(secret));
    expect(JSON.stringify(row)).not.toContain(secret);
    expect(row.prefix).toBe(maskKey(secret));
  });

  it('authenticates an active key, counts usage, rejects revoked and unknown keys', async () => {
    const ctx = (await resolveTenant(s.admin.id, s.orgA.id))!;
    const { secret, key } = await mintKey(ctx, 'gateway');
    const before = (await prisma.organization.findUniqueOrThrow({ where: { id: s.orgA.id } })).apiUsage;

    const ok = await authenticateKey(secret);
    expect(ok?.organization.slug).toBe('alpha');
    expect(ok?.organization.apiUsage).toBe(before + 1);
    expect((await prisma.apiKey.findUniqueOrThrow({ where: { id: key.id } })).lastUsedAt).not.toBeNull();

    expect(await authenticateKey('nx_live_' + '0'.repeat(48))).toBeNull();
    expect(await authenticateKey('not-a-key')).toBeNull();

    await revokeKey(ctx, key.id);
    expect(await authenticateKey(secret)).toBeNull();
  });
});
