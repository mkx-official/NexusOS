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

/** Sample organizations that every visitor shares through the public demo logins. They are read-only. */
export const DEMO_ORG_SLUGS = ['orbital-ai', 'kinetix-ops'] as const;
export const DEMO_EMAILS = ['admin@nexus.demo', 'client@orbital.demo'] as const;
export const isDemoOrgSlug = (slug: string) => (DEMO_ORG_SLUGS as readonly string[]).includes(slug);
export const isDemoEmail = (email: string) => (DEMO_EMAILS as readonly string[]).includes(email.trim().toLowerCase());

const READ_ONLY_PERMISSIONS: readonly Permission[] = ['project:read', 'invoice:read', 'key:read', 'member:read'];
export const isWritePermission = (p: Permission) => !READ_ONLY_PERMISSIONS.includes(p);

export class ForbiddenError extends Error {
  status = 403;
  constructor(message = 'Forbidden') {
    super(message);
  }
}

export class DemoReadOnlyError extends ForbiddenError {
  code = 'demo_readonly';
  constructor() {
    super('This is a shared sample workspace and it is read-only. Create your own workspace at /signup to add and edit data.');
  }
}
