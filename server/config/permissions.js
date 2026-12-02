export const USER_ROLES = ['super_admin', 'admin', 'staff', 'trainer', 'member'];

export const ADMIN_PANEL_ROLES = new Set(['super_admin', 'admin', 'staff']);

export const ALL_PERMISSIONS = [
  'dashboard:view',
  'cms:manage',
  'plans:manage',
  'members:manage',
  'memberships:manage',
  'payments:manage',
  'trainers:manage',
  'training:manage',
  'gallery:manage',
  'messages:manage',
  'settings:manage',
  'email:manage',
  'reports:view',
  'notifications:manage',
  'audit:view',
  'staff:manage',
  'trainer:portal',
];

export const ROLE_DEFAULT_PERMISSIONS = {
  super_admin: ['*', ...ALL_PERMISSIONS],
  admin: [
    'dashboard:view',
    'cms:manage',
    'plans:manage',
    'members:manage',
    'memberships:manage',
    'payments:manage',
    'trainers:manage',
    'training:manage',
    'gallery:manage',
    'messages:manage',
    'settings:manage',
    'email:manage',
    'reports:view',
    'notifications:manage',
    'audit:view',
  ],
  staff: [
    'dashboard:view',
    'members:manage',
    'memberships:manage',
    'training:manage',
    'messages:manage',
    'notifications:manage',
    'reports:view',
  ],
  trainer: [
    'trainer:portal',
    'notifications:manage',
  ],
  member: [],
};

export function resolveEffectivePermissions(user) {
  if (!user) return new Set();
  if (user.role === 'super_admin') {
    return new Set(['*', ...ALL_PERMISSIONS]);
  }
  const roleDefaults = ROLE_DEFAULT_PERMISSIONS[user.role] || [];
  const custom = Array.isArray(user.permissions) ? user.permissions : [];
  return new Set([...roleDefaults, ...custom]);
}

export function hasPermission(user, permission) {
  if (!user) return false;
  if (user.role === 'super_admin') return true;
  const effective = resolveEffectivePermissions(user);
  return effective.has('*') || effective.has(permission);
}
