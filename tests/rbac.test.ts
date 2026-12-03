import { describe, expect, it } from 'vitest';
import { can } from '@/lib/tenant/rbac';

describe('RBAC matrix', () => {
  it('ADMIN and MANAGER manage keys, CLIENT does not', () => {
    for (const role of ['ADMIN', 'MANAGER']) {
      expect(can(role, 'key:create')).toBe(true);
      expect(can(role, 'key:revoke')).toBe(true);
      expect(can(role, 'key:read')).toBe(true);
    }
    expect(can('CLIENT', 'key:create')).toBe(false);
    expect(can('CLIENT', 'key:read')).toBe(false);
  });

  it('every role can read projects and invoices', () => {
    for (const role of ['ADMIN', 'MANAGER', 'CLIENT']) {
      expect(can(role, 'project:read')).toBe(true);
      expect(can(role, 'invoice:read')).toBe(true);
    }
  });

  it('unknown roles get nothing', () => {
    expect(can('OWNER', 'project:read')).toBe(false);
    expect(can('', 'key:read')).toBe(false);
  });
});
