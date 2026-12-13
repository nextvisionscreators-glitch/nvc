import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSqliteStore } from './store-sqlite.js';

/**
 * The store rewrites the entire dataset on every write: it DELETEs each table
 * and re-inserts from an in-memory cache. That design makes one bad cache
 * catastrophic — a collection that hydrates empty is erased from disk by the
 * next unrelated write.
 *
 * This happened once during development: three bookings vanished and were only
 * recoverable because data.json still held them. These tests pin the guard
 * that now refuses such a write.
 */

const withStore = (fn) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nvc-store-'));
  const file = path.join(dir, 'test.db');
  const store = createSqliteStore({ dbFile: file });
  try {
    return fn(store);
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* windows lock */ }
  }
};

const booking = (n) => ({
  id: `BK-${n}`, name: `Customer ${n}`, service: 'Video Editing',
  status: 'requested', createdAt: new Date().toISOString(),
});

test('bulk-delete guard', async (t) => {
  await t.test('ordinary writes are unaffected', async () => {
    await withStore(async (store) => {
      await store.update((d) => { d.bookings = [booking(1), booking(2), booking(3), booking(4)]; });
      assert.equal(store.read().bookings.length, 4);

      // Adding one, the common case.
      await store.update((d) => { d.bookings = [...d.bookings, booking(5)]; });
      assert.equal(store.read().bookings.length, 5);

      // Deleting one, which every delete route does.
      await store.update((d) => { d.bookings = d.bookings.slice(1); });
      assert.equal(store.read().bookings.length, 4);

      // Deleting two at once is still under the limit.
      await store.update((d) => { d.bookings = d.bookings.slice(2); });
      assert.equal(store.read().bookings.length, 2);
    });
  });

  await t.test('a write that would wipe a populated collection is refused', async () => {
    await withStore(async (store) => {
      await store.update((d) => { d.bookings = [booking(1), booking(2), booking(3), booking(4)]; });

      await assert.rejects(
        () => store.update((d) => { d.bookings = []; }),
        /Refusing to write/,
        'emptying a populated collection must throw'
      );

      // The point of the guard: the rows are still on disk.
      assert.equal(store.read().bookings.length, 4, 'data must survive the refused write');
    });
  });

  await t.test('the refusal names the collection and the damage', async () => {
    await withStore(async (store) => {
      await store.update((d) => { d.bookings = [booking(1), booking(2), booking(3)]; });
      await assert.rejects(
        () => store.update((d) => { d.bookings = []; }),
        (err) => {
          assert.match(err.message, /bookings/, 'names the table');
          assert.match(err.message, /3 of 3/, 'states how many rows would go');
          assert.match(err.message, /NVC_ALLOW_BULK_DELETE/, 'explains the escape hatch');
          return true;
        }
      );
    });
  });

  await t.test('an unrelated write cannot erase a collection as a side effect', async () => {
    await withStore(async (store) => {
      await store.update((d) => {
        d.bookings = [booking(1), booking(2), booking(3), booking(4)];
        d.products = [{ id: 'P-1', name: 'Thing', price: 10 }];
      });

      // Simulate the exact failure: something drops bookings from the cache,
      // then a write touching only products flushes that view back to disk.
      await assert.rejects(
        () => store.update((d) => {
          delete d.bookings;
          d.products = [...d.products, { id: 'P-2', name: 'Other', price: 20 }];
        }),
        /Refusing to write/
      );

      assert.equal(store.read().bookings.length, 4, 'bookings survive');
      assert.equal(store.read().products.length, 1, 'the products write rolled back too');
    });
  });

  await t.test('the escape hatch permits a deliberate purge', async () => {
    await withStore(async (store) => {
      await store.update((d) => { d.bookings = [booking(1), booking(2), booking(3), booking(4)]; });
      process.env.NVC_ALLOW_BULK_DELETE = '1';
      try {
        await store.update((d) => { d.bookings = []; });
        assert.equal(store.read().bookings.length, 0);
      } finally {
        delete process.env.NVC_ALLOW_BULK_DELETE;
      }
    });
  });
});
