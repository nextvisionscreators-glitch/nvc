import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ROLES, PERMISSIONS, normaliseRole, permissionsForRole, roleHasPermission } from './rbac.js';

/**
 * Authorisation rules, asserted as business statements rather than as a
 * restatement of the table. Each test says something the owner cares about:
 * "a cashier cannot see profit", not "cashier.permissions has 6 entries".
 */

describe('role resolution', () => {
  test('the four real roles resolve', () => {
    for (const r of ['admin', 'manager', 'cashier', 'appointment_staff']) {
      assert.equal(normaliseRole(r), r);
    }
  });

  test('legacy "editor" tokens become managers, not admins', () => {
    assert.equal(normaliseRole('editor'), 'manager');
    assert.ok(!roleHasPermission('editor', 'users:manage'));
  });

  test('case and whitespace do not create a new role', () => {
    assert.equal(normaliseRole('  ADMIN '), 'admin');
  });

  test('an unknown role resolves to nothing and holds no permissions', () => {
    assert.equal(normaliseRole('superuser'), null);
    assert.deepEqual(permissionsForRole('superuser'), []);
    assert.equal(roleHasPermission('superuser', 'dashboard:view'), false);
  });

  test('empty, null and undefined roles hold no permissions — auth fails closed', () => {
    for (const bad of ['', null, undefined, 0, false, {}, []]) {
      assert.deepEqual(permissionsForRole(bad), [], `role ${JSON.stringify(bad)} must grant nothing`);
    }
  });
});

describe('admin', () => {
  test('holds every declared permission', () => {
    const held = permissionsForRole('admin');
    for (const p of PERMISSIONS) assert.ok(held.includes(p), `admin is missing ${p}`);
  });

  test('a new permission is granted to admin automatically', () => {
    // The wildcard means adding a permission to PERMISSIONS never silently
    // locks the owner out of their own system.
    assert.ok(ROLES.admin.permissions.includes('*'));
  });
});

describe('cashier — must never see company finance', () => {
  const denied = ['finance:view', 'expenses:manage', 'reports:view', 'reports:operational'];

  for (const p of denied) {
    test(`cannot ${p}`, () => {
      assert.equal(roleHasPermission('cashier', p), false);
    });
  }

  test('can still do the job: create, view and print invoices', () => {
    for (const p of ['invoices:create', 'invoices:view', 'invoices:print']) {
      assert.ok(roleHasPermission('cashier', p), `cashier needs ${p}`);
    }
  });

  test('cannot manage users, roles or settings', () => {
    for (const p of ['users:manage', 'roles:manage', 'settings:manage']) {
      assert.equal(roleHasPermission('cashier', p), false);
    }
  });

  test('cannot issue or reset a customer portal access code', () => {
    assert.equal(roleHasPermission('cashier', 'portal:access-codes'), false);
  });
});

describe('manager — runs the business, not the system', () => {
  test('cannot create or delete administrators', () => {
    assert.equal(roleHasPermission('manager', 'users:manage'), false);
  });

  test('cannot change roles or permissions', () => {
    assert.equal(roleHasPermission('manager', 'roles:manage'), false);
  });

  test('cannot read the audit log or change system settings', () => {
    assert.equal(roleHasPermission('manager', 'audit:view'), false);
    assert.equal(roleHasPermission('manager', 'settings:manage'), false);
  });

  test('cannot see company finance or expenses', () => {
    assert.equal(roleHasPermission('manager', 'finance:view'), false);
    assert.equal(roleHasPermission('manager', 'expenses:manage'), false);
  });

  test('can run bookings, invoices, content and customers', () => {
    for (const p of ['bookings:manage', 'invoices:manage', 'cms:manage', 'customers:manage']) {
      assert.ok(roleHasPermission('manager', p), `manager needs ${p}`);
    }
  });
});

describe('appointment staff — the narrowest role', () => {
  test('can work appointments and bookings', () => {
    assert.ok(roleHasPermission('appointment_staff', 'appointments:manage'));
    assert.ok(roleHasPermission('appointment_staff', 'bookings:manage'));
  });

  test('can look up a customer but not edit the directory', () => {
    assert.ok(roleHasPermission('appointment_staff', 'customers:view'));
    assert.equal(roleHasPermission('appointment_staff', 'customers:manage'), false);
  });

  test('cannot touch invoices, products, finance or users', () => {
    for (const p of ['invoices:view', 'invoices:create', 'products:view',
                     'finance:view', 'expenses:manage', 'users:manage', 'cms:manage']) {
      assert.equal(roleHasPermission('appointment_staff', p), false, `staff must not have ${p}`);
    }
  });
});

describe('the permission table itself', () => {
  test('every role references only declared permissions', () => {
    for (const [name, role] of Object.entries(ROLES)) {
      for (const p of role.permissions) {
        if (p === '*') continue;
        assert.ok(PERMISSIONS.includes(p), `role ${name} references unknown permission ${p}`);
      }
    }
  });

  test('no permission is listed twice within a role', () => {
    for (const [name, role] of Object.entries(ROLES)) {
      assert.equal(new Set(role.permissions).size, role.permissions.length,
        `role ${name} lists a permission twice`);
    }
  });

  test('only admin holds the wildcard', () => {
    for (const [name, role] of Object.entries(ROLES)) {
      if (name === 'admin') continue;
      assert.ok(!role.permissions.includes('*'), `${name} must not hold the wildcard`);
    }
  });

  test('every role can reach a dashboard, or it cannot sign in usefully', () => {
    for (const name of Object.keys(ROLES)) {
      assert.ok(roleHasPermission(name, 'dashboard:view'), `${name} cannot open the dashboard`);
    }
  });
});
