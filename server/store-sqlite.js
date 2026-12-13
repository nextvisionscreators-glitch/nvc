import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { openDb, getDb, tx, columnsOf, apiToRow, rowToApi } from './db.js';

/**
 * The data store, backed by SQLite.
 *
 * It keeps the interface the 43 existing call sites already use — `read()`
 * returns the whole dataset, `update(fn)` mutates it — so migrating the
 * database did not mean rewriting every route. What changed is underneath:
 * SQLite is now the single source of truth, every write lands in one
 * transaction, and `data.json` is a backup rather than the live database.
 *
 * `read()` is served from a cache that is invalidated on write, so the common
 * path does not re-query. For endpoints that filter, search, sort or paginate
 * a large collection, use `query()` instead — that runs real SQL and does not
 * touch the cache at all.
 */

/* Which JSON key maps to which table, and which of its columns are JSON or
   boolean. Anything not listed here lives in the `content` table as a
   document, which is the right shape for CMS sections. */
const COLLECTIONS = {
  users:                { table: 'users' },
  customers:            { table: 'customers' },
  bookings:             { table: 'bookings' },
  appointments:         { table: 'appointments' },
  leads:                { table: 'leads' },
  contactMessages:      { table: 'contact_messages' },
  brands:               { table: 'brands' },
  products:             { table: 'products', bool: ['featured', 'isNew'] },
  expenses:             { table: 'expenses' },
  clients:              { table: 'clients', json: ['milestones'] },
  students:             { table: 'students' },
  payments:             { table: 'payments' },
  auditLogs:            { table: 'audit_logs' },
  merchandiseInquiries: {
    table: 'merchandise_inquiries',
    json: ['items', 'brandingMethods', 'statusHistory'],
    bool: ['hasLogo'],
  },
};

const CONTENT_KEYS = [
  'general', 'hero', 'about', 'services', 'courses', 'pricing', 'counters',
  'portfolio', 'shorts', 'testimonials', 'team', 'socials', 'posts',
  'caseStudies', 'availability', 'integrations', 'notifications', 'seo',
  'merchandisePage', 'merchandisePackages', 'merchandiseCategories', 'merchandiseProducts',
];

/**
 * Columns the schema constrains with a CHECK, and what to fall back to.
 *
 * The database constraint is the last line of defence, not the first: if a
 * value ever reaches it that it does not allow, SQLite throws and — because a
 * write is one transaction over the whole dataset — that one bad field would
 * block writes to every other collection. So values are normalised here, on
 * the way in. A caller sending nonsense gets it coerced, never a 500.
 */
const ENUMS = {
  users: {
    role:   { allowed: ['admin', 'manager', 'cashier', 'appointment_staff'], fallback: 'manager',
              alias: { editor: 'manager' } },
    status: { allowed: ['active', 'suspended'], fallback: 'active' },
  },
  customers: {
    status: { allowed: ['active', 'prospect', 'inactive'], fallback: 'active' },
  },
  bookings: {
    status: { allowed: ['requested', 'confirmed', 'rescheduled', 'completed', 'cancelled', 'no-show'],
              fallback: 'requested' },
  },
  brands: {
    status: { allowed: ['published', 'draft', 'archived'], fallback: 'published' },
  },
  products: {
    status:       { allowed: ['published', 'draft', 'archived'], fallback: 'published' },
    availability: { allowed: ['in-stock', 'made-to-order', 'out-of-stock'], fallback: 'in-stock' },
  },
  merchandiseInquiries: {
    status: {
      allowed: [
        'new', 'contacted', 'requirements_confirmed', 'supplier_quote_pending',
        'quotation_sent', 'approved', 'deposit_received', 'artwork_approved',
        'in_production', 'quality_check', 'dispatched', 'delivered', 'closed',
      ],
      fallback: 'new',
    },
  },
};

/**
 * Columns the 001 schema declared NOT NULL without a DEFAULT. A record that
 * reaches the database missing one of these would abort the transaction — and
 * because a write covers every table at once, that would block writes to
 * unrelated collections too. Filled in here as a last resort.
 */
const REQUIRED = {
  appointments:         { status: 'requested', name: '', email: '', startsAt: () => new Date().toISOString(), timezone: 'Asia/Karachi' },
  leads:                { status: 'new', name: '', email: '', projectType: '', budgetRange: '', timeline: '', message: '' },
  contactMessages:      { status: 'new', name: '', email: '', message: '' },
  bookings:             { status: 'requested', name: '', service: '' },
  customers:            { status: 'active', name: '' },
  products:             { name: '', status: 'published', availability: 'in-stock' },
  brands:               { name: '', status: 'published' },
  expenses:             { category: 'Other', date: () => new Date().toISOString().split('T')[0] },
  clients:              { name: '' },
  students:             { name: '' },
  merchandiseInquiries: {
    status: 'new', reference: () => `MQ-${Date.now().toString().slice(-6)}`,
    fullName: '', email: '', company: '', country: '', city: '', currency: 'EUR', recipients: 1,
  },
};

const fillRequired = (record, rules) => {
  if (!rules) return record;
  const out = { ...record };
  for (const [field, fallback] of Object.entries(rules)) {
    if (out[field] === undefined || out[field] === null || out[field] === '') {
      const value = typeof fallback === 'function' ? fallback() : fallback;
      if (value !== '') out[field] = value;
      else if (out[field] === undefined || out[field] === null) out[field] = '';
    }
  }
  return out;
};

const INVOICE_ENUMS = {
  paymentMethod: { allowed: ['cash', 'card', 'bank', 'jazzcash', 'easypaisa', 'other'], fallback: 'other' },
  paymentStatus: { allowed: ['unpaid', 'partial', 'paid'], fallback: 'unpaid' },
};

const normaliseEnums = (record, rules) => {
  if (!rules) return record;
  const out = { ...record };
  for (const [field, rule] of Object.entries(rules)) {
    const raw = String(out[field] ?? '').trim().toLowerCase();
    const mapped = rule.alias?.[raw] || raw;
    out[field] = rule.allowed.includes(mapped) ? mapped : rule.fallback;
  }
  return out;
};

/** Non-negative number, whatever shape the caller sent it in. */
const money = (v) => {
  const n = Number(String(v ?? 0).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
};

/** Newest first, matching what every list endpoint and the old store did. */
const ORDER = {
  users: 'created_at ASC',
  auditLogs: 'created_at DESC',
  expenses: 'date DESC, created_at DESC',
  appointments: 'starts_at ASC',
};

export function createSqliteStore({ dbFile } = {}) {
  openDb(dbFile);

  let cache = null;
  let writeQueue = Promise.resolve();

  /* ------------------------------------------------------------- reading */

  const hydrate = () => {
    const data = {};

    for (const [key, spec] of Object.entries(COLLECTIONS)) {
      const order = ORDER[key] || 'created_at DESC';
      const rows = getDb().prepare(`SELECT * FROM ${spec.table} ORDER BY ${order}`).all();
      data[key] = rows.map((r) => rowToApi(r, spec));
    }

    for (const row of getDb().prepare('SELECT key, value FROM content').all()) {
      try { data[row.key] = JSON.parse(row.value); }
      catch { data[row.key] = null; }
    }
    for (const key of CONTENT_KEYS) if (data[key] === undefined) data[key] = [];

    // Invoices carry their items, exactly as the JSON shape did.
    const items = getDb()
      .prepare('SELECT * FROM invoice_items ORDER BY invoice_id, position')
      .all();
    const byInvoice = new Map();
    for (const it of items) {
      const list = byInvoice.get(it.invoice_id) || [];
      list.push({
        name: it.name, kind: it.kind, refId: it.ref_id || '',
        unitPrice: it.unit_price, quantity: it.quantity,
        discount: it.discount, taxRate: it.tax_rate, lineTotal: it.line_total,
      });
      byInvoice.set(it.invoice_id, list);
    }
    data.invoices = getDb()
      .prepare('SELECT * FROM invoices ORDER BY created_at DESC')
      .all()
      .map((r) => {
        const inv = rowToApi(r);
        inv.items = byInvoice.get(r.id) || [];
        inv.issuedBy = r.issued_by_name ? { id: r.issued_by_id, name: r.issued_by_name } : null;
        delete inv.issuedById; delete inv.issuedByName;
        return inv;
      });

    return data;
  };

  const read = () => {
    if (!cache) cache = hydrate();
    return cache;
  };

  /* ------------------------------------------------------------- writing */

  /**
   * How many rows may vanish in one write before we assume something is wrong.
   *
   * persist() rewrites the whole dataset: it DELETEs every table and re-inserts
   * from the in-memory cache. That makes a single bad cache catastrophic — if
   * a collection ever hydrates empty, the next unrelated write erases it from
   * disk, silently and permanently.
   *
   * Nothing in this application deletes several records at once: every delete
   * route removes exactly one row. So a write that would drop three or more
   * rows from a collection is far more likely to be a stale cache than a real
   * intention, and is refused. Set NVC_ALLOW_BULK_DELETE=1 for the rare
   * legitimate bulk operation (an import, a deliberate purge).
   */
  const BULK_DELETE_LIMIT = 3;
  const allowBulkDelete = () => process.env.NVC_ALLOW_BULK_DELETE === '1';

  const guardBulkDelete = (table, incoming) => {
    if (allowBulkDelete()) return;
    const current = getDb().prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
    const lost = current - incoming;
    if (current >= BULK_DELETE_LIMIT && lost >= BULK_DELETE_LIMIT) {
      throw new Error(
        `Refusing to write: this would delete ${lost} of ${current} rows from "${table}". ` +
        'That looks like a stale cache rather than an intentional change, so nothing was ' +
        'written and your data is untouched. Restart the API to rebuild the cache. ' +
        'If the deletion really is intended, set NVC_ALLOW_BULK_DELETE=1 for that run.'
      );
    }
  };

  const persist = (data) => {
    tx(() => {
      for (const [key, spec] of Object.entries(COLLECTIONS)) {
        const rows = Array.isArray(data[key]) ? data[key] : [];
        const cols = columnsOf(spec.table);
        guardBulkDelete(spec.table, rows.length);
        getDb().exec(`DELETE FROM ${spec.table}`);
        if (!rows.length) continue;
        for (const raw of rows) {
          const record = normaliseEnums(fillRequired(raw, REQUIRED[key]), ENUMS[key]);
          if (key === 'products') record.price = money(record.price);
          if (key === 'expenses') record.amount = money(record.amount);
          const row = apiToRow(record, cols, spec);
          if (!row.id) row.id = crypto.randomUUID();
          if (!row.created_at) row.created_at = new Date().toISOString();
          const keys = Object.keys(row);
          getDb()
            .prepare(`INSERT OR REPLACE INTO ${spec.table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`)
            .run(...keys.map((k) => row[k]));
        }
      }

      // Invoices and their items are replaced together — an invoice can never
      // be half-written, and an item can never outlive its invoice.
      guardBulkDelete('invoices', (data.invoices || []).length);
      getDb().exec('DELETE FROM invoice_items');
      getDb().exec('DELETE FROM invoices');
      const invCols = columnsOf('invoices');
      const stmtItem = getDb().prepare(`INSERT INTO invoice_items
        (id, invoice_id, position, name, kind, ref_id, unit_price, quantity, discount, tax_rate, line_total)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`);

      for (const rawInv of data.invoices || []) {
        const inv = normaliseEnums(rawInv, INVOICE_ENUMS);
        const flat = {
          ...inv,
          issuedById: inv.issuedBy?.id ?? null,
          issuedByName: inv.issuedBy?.name ?? null,
        };
        delete flat.items;
        delete flat.issuedBy;
        const row = apiToRow(flat, invCols);
        if (!row.id) row.id = crypto.randomUUID();
        if (!row.created_at) row.created_at = new Date().toISOString();
        const keys = Object.keys(row);
        getDb()
          .prepare(`INSERT INTO invoices (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`)
          .run(...keys.map((k) => row[k]));

        (inv.items || []).forEach((it, i) => {
          stmtItem.run(
            crypto.randomUUID(), row.id, i, String(it.name ?? 'Item'),
            ['service', 'product', 'custom'].includes(it.kind) ? it.kind : 'custom',
            it.refId || null, money(it.unitPrice), Math.max(1, Number(it.quantity) || 1),
            money(it.discount), Math.min(100, money(it.taxRate)), Number(it.lineTotal) || 0
          );
        });
      }

      const stmtContent = getDb().prepare(
        'INSERT OR REPLACE INTO content (key, value, updated_at) VALUES (?, ?, ?)'
      );
      const stamp = new Date().toISOString();
      for (const key of CONTENT_KEYS) {
        if (data[key] === undefined) continue;
        stmtContent.run(key, JSON.stringify(data[key]), stamp);
      }
    });
  };

  /**
   * Serialised so two concurrent requests cannot interleave a read-modify-write.
   * The mutation runs against the live cache; if it throws, the cache is
   * dropped and rebuilt from the database so a partial mutation is never seen.
   */
  const update = (mutator) => {
    writeQueue = writeQueue.then(() => {
      const data = read();
      let result;
      try {
        result = mutator(data);
        persist(data);
      } catch (error) {
        cache = null;
        throw error;
      }
      cache = null;   // next read reflects what the database actually stored
      return result;
    });
    return writeQueue;
  };

  /* -------------------------------------------------------- SQL querying */

  /**
   * A filtered, searched, sorted, paginated read that runs in SQL rather than
   * pulling the collection into memory. Returns `{ rows, total }`.
   */
  const query = (key, {
    q = '', filters = {}, page = 1, perPage = 25, orderBy,
    searchColumns = [],
  } = {}) => {
    const spec = COLLECTIONS[key];
    if (!spec) throw new Error(`Unknown collection: ${key}`);
    const cols = new Set(columnsOf(spec.table));

    const where = [];
    const params = [];

    if (q && searchColumns.length) {
      const usable = searchColumns.map((c) => c.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`))
        .filter((c) => cols.has(c));
      if (usable.length) {
        where.push(`(${usable.map((c) => `${c} LIKE ? COLLATE NOCASE`).join(' OR ')})`);
        for (const _ of usable) params.push(`%${q}%`);
      }
    }

    for (const [field, value] of Object.entries(filters)) {
      if (value === '' || value === undefined || value === null) continue;
      const col = field.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
      if (!cols.has(col)) continue;
      where.push(`${col} = ?`);
      params.push(value);
    }

    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const order = orderBy || ORDER[key] || 'created_at DESC';
    const limit = Math.min(200, Math.max(1, perPage));
    const offset = (Math.max(1, page) - 1) * limit;

    const total = getDb()
      .prepare(`SELECT COUNT(*) AS n FROM ${spec.table} ${clause}`)
      .get(...params).n;
    const rows = getDb()
      .prepare(`SELECT * FROM ${spec.table} ${clause} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .all(...params, limit, offset)
      .map((r) => rowToApi(r, spec));

    return { rows, total };
  };

  /** A timestamped copy of the database file, for the backup command. */
  const snapshot = (dir) => {
    fs.mkdirSync(dir, { recursive: true });
    const target = path.join(dir, `nvc-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
    getDb().exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
    return target;
  };

  return { read, update, query, snapshot, invalidate: () => { cache = null; } };
}
