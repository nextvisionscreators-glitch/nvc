/**
 * Role-based access control.
 *
 * Permissions are strings of the form "<resource>:<action>". Every protected
 * route names the permission it requires; roles are just named bundles of
 * permissions. Adding a role never requires touching a route.
 *
 * This is the single authority for authorisation. The admin UI hides menu
 * items using the same map, but hiding is cosmetic — the server check is what
 * actually enforces access.
 */

export const PERMISSIONS = [
  'dashboard:view',
  'users:manage',
  'roles:manage',
  'audit:view',
  'settings:manage',
  'seo:manage',
  'cms:manage',
  'services:manage',
  'services:view',
  'products:manage',
  'products:view',
  'brands:manage',
  'customers:manage',
  'customers:view',
  'portal:access-codes',
  'appointments:manage',
  'bookings:manage',
  'invoices:create',
  'invoices:view',
  'invoices:print',
  'invoices:manage',
  'payments:manage',
  'expenses:manage',
  'finance:view',
  'reports:view',
  'reports:operational',
  'media:manage',
  'leads:manage',
  'messages:manage',
  'notifications:view',
  'hr:manage',
];

/** Wildcard sentinel — only the admin role holds it. */
export const ALL = '*';

export const ROLES = {
  admin: {
    label: 'Administrator',
    description: 'Unrestricted access to every module, including users and finance.',
    permissions: [ALL],
  },

  manager: {
    label: 'Manager',
    description:
      'Operational and business modules. Cannot manage administrators, roles or system settings.',
    permissions: [
      'dashboard:view',
      'cms:manage',
      'services:manage', 'services:view',
      'products:manage', 'products:view',
      'brands:manage',
      'customers:manage', 'customers:view',
      'portal:access-codes',
      'appointments:manage',
      'bookings:manage',
      'invoices:create', 'invoices:view', 'invoices:print', 'invoices:manage',
      'reports:operational',
      'leads:manage',
      'messages:manage',
      'media:manage',
      'notifications:view',
      'seo:manage',
    ],
  },

  cashier: {
    label: 'Cashier / Invoice Maker',
    description:
      'Creates and prints invoices only. Has no visibility of company finance, expenses or profit.',
    permissions: [
      'dashboard:view',
      'customers:view', 'customers:manage',
      'services:view',
      'products:view',
      'invoices:create', 'invoices:view', 'invoices:print',
    ],
  },

  appointment_staff: {
    label: 'Appointment Staff',
    description: 'Appointments and bookings only, with the customer details needed to run them.',
    permissions: [
      'dashboard:view',
      'appointments:manage',
      'bookings:manage',
      'customers:view',
    ],
  },
};

/**
 * Legacy alias. Tokens issued before roles were introduced carry role
 * "editor"; treat those holders as managers so existing sessions keep working
 * without silently gaining admin rights.
 */
const ROLE_ALIASES = { editor: 'manager' };

export const ROLE_NAMES = Object.keys(ROLES);

export const normaliseRole = (role) => {
  const key = String(role || '').trim().toLowerCase();
  return ROLE_ALIASES[key] || (ROLES[key] ? key : null);
};

/** Every permission a role holds, expanded (admin's wildcard becomes the full list). */
export const permissionsForRole = (role) => {
  const key = normaliseRole(role);
  if (!key) return [];
  const list = ROLES[key].permissions;
  return list.includes(ALL) ? [...PERMISSIONS] : [...list];
};

export const roleHasPermission = (role, permission) => {
  const key = normaliseRole(role);
  if (!key) return false;
  const list = ROLES[key].permissions;
  return list.includes(ALL) || list.includes(permission);
};

/** Public description of the role set, for the admin UI. */
export const describeRoles = () =>
  ROLE_NAMES.map((name) => ({
    name,
    label: ROLES[name].label,
    description: ROLES[name].description,
    permissions: permissionsForRole(name),
  }));
