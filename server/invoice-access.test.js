import test from 'node:test';
import assert from 'node:assert/strict';

/**
 * Regression tests for the invoice download/login loop.
 *
 * The bug had two halves, and either one alone recreates the loop:
 *
 *  1. Print/download opened a NEW TAB at /invoice/:id/print. The access token
 *     is held in memory (never localStorage), so the new tab had none and had
 *     to re-authenticate before it could fetch anything.
 *  2. When that bounced to /admin/login, signing in navigated to /admin —
 *     never back to the invoice. So the user clicked download again, and went
 *     round again.
 *
 * These tests pin the logic of the fix. The DOM-level behaviour (iframe print,
 * blob download) is covered by the frontend smoke test.
 */

/* ---------------------------------------------------------------------- */
/* The post-login return path. Mirrors the resolver in AdminLogin.jsx.     */
/* ---------------------------------------------------------------------- */

const ORIGIN = 'https://nvc.example';

const resolveReturnPath = (target) => {
  if (typeof target !== 'string' || !target) return '/admin';
  let url;
  try { url = new URL(target, ORIGIN); } catch { return '/admin'; }
  if (url.origin !== ORIGIN) return '/admin';
  const path = `${url.pathname}${url.search}${url.hash}`;
  if (!path.startsWith('/') || path.startsWith('/admin/login')) return '/admin';
  return path;
};

test('post-login redirect', async (t) => {
  await t.test('returns the user to the page that turned them away', () => {
    assert.equal(resolveReturnPath('/invoice/INV-1/print'), '/invoice/INV-1/print');
    assert.equal(resolveReturnPath('/admin/invoices'), '/admin/invoices');
  });

  await t.test('falls back to the dashboard when there is no origin page', () => {
    assert.equal(resolveReturnPath(undefined), '/admin');
    assert.equal(resolveReturnPath(null), '/admin');
    assert.equal(resolveReturnPath(''), '/admin');
  });

  await t.test('never bounces back to the login page itself', () => {
    // Otherwise signing in returns to login, which is the loop by another route.
    assert.equal(resolveReturnPath('/admin/login'), '/admin');
    assert.equal(resolveReturnPath('/admin/login?next=/admin'), '/admin');
  });

  await t.test('refuses to become an open redirect', () => {
    const BS = String.fromCharCode(92);
    for (const hostile of [
      '//evil.example.com',
      'https://evil.example.com',
      'http://evil.example.com/admin',
      'javascript:alert(1)',
      'evil.example.com',
      // The backslash forms. react-router 6 carries a published open-redirect
      // advisory for these, and a startsWith('//') check does not catch them.
      '/' + BS + BS + 'evil.example.com',
      '/' + BS + 'evil.example.com',
      BS + BS + 'evil.example.com',
      'https:' + BS + BS + 'evil.example.com',
    ]) {
      const out = resolveReturnPath(hostile);
      assert.ok(
        !new URL(out, ORIGIN).host.includes('evil'),
        `${JSON.stringify(hostile)} must not resolve off-origin (got ${JSON.stringify(out)})`
      );
    }
  });

  await t.test('same-origin paths with odd encoding stay on our own site', () => {
    // These are harmless: they resolve to a path on our origin, not elsewhere.
    for (const path of ['/%5Cnot-a-host', '/%2F%2Fnot-a-host']) {
      const out = resolveReturnPath(path);
      assert.equal(new URL(out, ORIGIN).origin, ORIGIN);
    }
  });

  await t.test('rejects non-string state', () => {
    assert.equal(resolveReturnPath({ pathname: '/admin' }), '/admin');
    assert.equal(resolveReturnPath(['/admin']), '/admin');
  });
});

/* ---------------------------------------------------------------------- */
/* The download filename. Must never escape the download directory.        */
/* ---------------------------------------------------------------------- */

const fileName = (invoice) =>
  `${(invoice.number || 'invoice').replace(/[^\w.-]+/g, '-')}.html`;

test('download filename', async (t) => {
  await t.test('uses the invoice number', () => {
    assert.equal(fileName({ number: 'INV-2026-0002' }), 'INV-2026-0002.html');
  });

  await t.test('falls back when an invoice has no number', () => {
    assert.equal(fileName({}), 'invoice.html');
  });

  await t.test('strips path separators and traversal', () => {
    // Dots survive (they are legal in a filename); separators do not.
    assert.equal(fileName({ number: '../../etc/passwd' }), '..-..-etc-passwd.html');

    // Built from char codes so the test's own escaping cannot hide a bug.
    const SLASH = String.fromCharCode(47);
    const BACKSLASH = String.fromCharCode(92);
    const COLON = String.fromCharCode(58);

    assert.equal(fileName({ number: 'a' + SLASH + 'b' + BACKSLASH + 'c' }), 'a-b-c.html');

    for (const name of [
      '..' + SLASH + 'x',
      'a' + SLASH + 'b',
      'a' + BACKSLASH + 'b',
      'a' + COLON + 'b',
      SLASH + 'etc' + SLASH + 'passwd',
    ]) {
      const out = fileName({ number: name });
      assert.ok(
        !out.includes(SLASH) && !out.includes(BACKSLASH) && !out.includes(COLON),
        `${out} must contain no path separator`
      );
    }
  });
});
