import { describe, expect, it } from 'vitest';
import { normalizeCredentials } from '@/lib/auth/credentials';

describe('normalizeCredentials', () => {
  it('trims whitespace from email and password and lowercases the email', () => {
    expect(normalizeCredentials({ email: '  Admin@Nexus.Demo ', password: ' NexusDemo#2026\n' })).toEqual({
      email: 'admin@nexus.demo',
      password: 'NexusDemo#2026',
    });
  });
  it('keeps inner spaces and password case', () => {
    expect(normalizeCredentials({ email: 'a@b.c', password: 'Ab c' })?.password).toBe('Ab c');
  });
  it('rejects empty, whitespace-only and non-string values', () => {
    expect(normalizeCredentials({ email: '  ', password: 'x' })).toBeNull();
    expect(normalizeCredentials({ email: 'a@b.c', password: '   ' })).toBeNull();
    expect(normalizeCredentials({ email: 1, password: {} })).toBeNull();
    expect(normalizeCredentials(null)).toBeNull();
  });
});
