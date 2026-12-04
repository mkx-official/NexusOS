export const ROLES = ['ADMIN', 'MANAGER', 'CLIENT'] as const;
export type Role = (typeof ROLES)[number];

export type Permission =
  | 'project:read'
  | 'invoice:read'
  | 'key:read'
  | 'key:create'
  | 'key:revoke'
  | 'project:create'
  | 'invoice:create'
  | 'member:read'
  | 'member:manage';

const MATRIX: Record<Role, readonly Permission[]> = {
  ADMIN: ['project:read', 'invoice:read', 'key:read', 'key:create', 'key:revoke', 'project:create', 'invoice:create', 'member:read', 'member:manage'],
  MANAGER: ['project:read', 'invoice:read', 'key:read', 'key:create', 'key:revoke', 'project:create', 'invoice:create', 'member:read'],
  CLIENT: ['project:read', 'invoice:read'],
};

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function can(role: string, permission: Permission): boolean {
  return isRole(role) && MATRIX[role].includes(permission);
}

export class ForbiddenError extends Error {
  status = 403;
  constructor(message = 'Forbidden') {
    super(message);
  }
}
