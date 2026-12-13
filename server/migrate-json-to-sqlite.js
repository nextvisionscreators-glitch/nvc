/**
 * One-time import: server/data.json → SQLite.
 *
 * Counts every collection before the import and every table after it, then
 * prints a verification report and exits non-zero if anything does not match.
 * data.json is never modified and never deleted — it is the fallback until
 * the counts have been checked by a person.
 *
 *   node server/migrate-json-to-sqlite.js            # import
 *   node server/migrate-json-to-sqlite.js --verify   # count only, no writes
 *   node server/migrate-json-to-sqlite.js --force    # re-import over existing rows
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDb, getDb, tx, columnsOf, apiToRow } from './db.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = process.env.DATA_FILE || path.join(here, 'data.json');

const args = new Set(process.argv.slice(2));
const VERIFY_ONLY = args.has('--verify');
const FORCE = args.has('--force');

const num = (v) => Number(String(v ?? 0).replace(/[^0-9.-]/g, '')) || 0;
const nowIso = () => new Date().toISOString();
const id = (v) => (v && String(v).trim()) || crypto.randomUUID();

/* Which JSON key feeds which table, and how to shape each record. */
const PLAN = [
  { json: 'users', table: 'users', map: (r) => ({
      id: id(r.id), email: r.email, name: r.name || '', passwordHash: r.passwordHash,
      role: r.role === 'editor' ? 'manager' : (r.role || 'manager'),
      status: r.status || 'active', lastLoginAt: r.lastLoginAt || null,
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'customers', table: 'customers', map: (r) => ({
      id: id(r.id), name: r.name || '', company: r.company || null, email: r.email || null,
      phone: r.phone || null, city: r.city || null, address: r.address || null,
      notes: r.notes || null, status: ['active', 'prospect', 'inactive'].includes(r.status) ? r.status : 'active',
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'bookings', table: 'bookings', map: (r) => ({
      id: id(r.id), reference: r.reference || null, customerId: null,
      name: r.name || '', email: r.email || null, phone: r.phone || null,
      service: r.service || 'Unspecified', date: r.date || null,
      preferredTime: r.preferredTime || null, assignedTo: r.assignedTo || null,
      notes: r.notes || null,
      status: ['requested','confirmed','rescheduled','completed','cancelled','no-show'].includes(r.status)
        ? r.status : 'requested',
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'appointments', table: 'appointments', map: (r) => ({
      id: id(r.id), name: r.name || '', email: r.email || '', phone: r.phone || null,
      startsAt: r.startsAt || nowIso(), timezone: r.timezone || 'Asia/Karachi',
      notes: r.notes || null, purpose: r.purpose || r.service || null,
      location: r.location || null, durationMinutes: r.durationMinutes || null,
      customerId: null, status: r.status || 'requested',
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'leads', table: 'leads', map: (r) => ({
      id: id(r.id), name: r.name || '', email: r.email || '', phone: r.phone || null,
      projectType: r.projectType || '', budgetRange: r.budgetRange || '',
      timeline: r.timeline || '', message: r.message || '',
      status: r.status || 'new', owner: r.owner || null, notes: r.notes || null,
      followUpAt: r.followUpAt || null,
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'contactMessages', table: 'contact_messages', map: (r) => ({
      id: id(r.id), name: r.name || '', email: r.email || '', phone: r.phone || null,
      service: r.service || null, message: r.message || '', status: r.status || 'new',
      readAt: r.readAt || null, internalNote: r.internalNote || null,
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'brands', table: 'brands', map: (r) => ({
      id: id(r.id), name: r.name || 'Untitled', logo: r.logo || null,
      website: r.website || null, description: r.description || null,
      contactName: r.contactName || null, contactEmail: r.contactEmail || null,
      status: ['published', 'draft', 'archived'].includes(r.status) ? r.status : 'published',
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'products', table: 'products', map: (r) => ({
      id: id(r.id), name: r.name || 'Untitled', brandId: null, brand: r.brand || null,
      category: r.category || null, description: r.description || null,
      image: r.image || null, price: Math.max(0, num(r.price)), currency: r.currency || 'PKR',
      url: r.url || null,
      availability: ['in-stock', 'made-to-order', 'out-of-stock'].includes(r.availability)
        ? r.availability : 'in-stock',
      featured: r.featured ? 1 : 0, isNew: r.isNew ? 1 : 0,
      status: ['published', 'draft', 'archived'].includes(r.status) ? r.status : 'published',
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'expenses', table: 'expenses', map: (r) => ({
      id: id(r.id), category: r.category || 'Other', description: r.description || null,
      vendor: r.vendor || null, method: r.method || null,
      amount: Math.max(0, num(r.amount)), currency: r.currency || 'PKR',
      date: r.date || String(r.createdAt || nowIso()).split('T')[0],
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'clients', table: 'clients', map: (r) => ({
      id: id(r.id), name: r.name || '', email: r.email || null, accessCode: r.accessCode || null,
      projectTitle: r.projectTitle || null, status: r.status || null,
      milestones: JSON.stringify(r.milestones || []), deadline: r.deadline || null,
      totalFee: String(r.totalFee ?? ''), amountPaid: String(r.amountPaid ?? ''),
      paymentStatus: r.paymentStatus || null, receiptImage: r.receiptImage || null,
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'students', table: 'students', map: (r) => ({
      id: id(r.id), name: r.name || '', email: r.email || null, accessCode: r.accessCode || null,
      courseTitle: r.courseTitle || null, progress: Number(r.progress) || 0,
      startDate: r.startDate || null, endDate: r.endDate || null,
      classLink: r.classLink || null, certificateUrl: r.certificateUrl || null,
      totalFee: String(r.totalFee ?? ''), amountPaid: String(r.amountPaid ?? ''),
      feeStatus: r.feeStatus || null, receiptImage: r.receiptImage || null,
      createdAt: r.createdAt || nowIso(), updatedAt: r.updatedAt || null,
    }) },

  { json: 'payments', table: 'payments', map: (r) => ({
      id: id(r.id), invoiceId: r.invoiceId, invoiceNumber: r.invoiceNumber || null,
      amount: num(r.amount), method: r.method || null, recordedBy: r.recordedBy || null,
      createdAt: r.createdAt || nowIso(),
    }) },

  { json: 'auditLogs', table: 'audit_logs', map: (r) => ({
      id: id(r.id), actorId: r.actorId || null, actor: r.actor || r.email || null,
      action: r.action || 'unknown',
      detail: typeof r.detail === 'string' ? r.detail : JSON.stringify(r.detail ?? null),
      ip: r.ip || null, createdAt: r.createdAt || nowIso(),
    }) },
];

/* CMS content: document-shaped, so it stays JSON in the `content` table. */
const CONTENT_KEYS = [
  'general', 'hero', 'about', 'services', 'courses', 'pricing', 'counters',
  'portfolio', 'shorts', 'testimonials', 'team', 'socials', 'posts',
  'caseStudies', 'availability', 'integrations', 'notifications', 'seo',
];

function insertMany(table, rows) {
  if (!rows.length) return 0;
  const cols = columnsOf(table);
  let written = 0;
  for (const record of rows) {
    const row = apiToRow(record, cols);
    const keys = Object.keys(row);
    if (!keys.length) continue;
    const sql = `INSERT OR REPLACE INTO ${table} (${keys.join(', ')}) `
              + `VALUES (${keys.map(() => '?').join(', ')})`;
    getDb().prepare(sql).run(...keys.map((k) => row[k]));
    written += 1;
  }
  return written;
}

function main() {
  if (!fs.existsSync(DATA_FILE)) {
    console.error(`No data file at ${DATA_FILE}`);
    process.exit(1);
  }

  const json = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  openDb();

  console.log(`\nSource: ${DATA_FILE}`);
  console.log(`Target: ${process.env.DB_FILE || path.join(here, 'nvc.db')}\n`);

  /* ---- before ---- */
  const before = {};
  for (const { json: key } of PLAN) before[key] = (json[key] || []).length;
  const contentBefore = CONTENT_KEYS.filter((k) => json[k] !== undefined).length;

  if (!VERIFY_ONLY) {
    const existing = getDb().prepare('SELECT COUNT(*) AS n FROM users').get().n;
    if (existing > 0 && !FORCE) {
      console.log('The database already holds data. Re-run with --force to import over it.\n');
      process.exit(0);
    }

    tx(() => {
      for (const { json: key, table, map } of PLAN) {
        const rows = (json[key] || []).map(map);
        insertMany(table, rows);
      }

      // Link the foreign keys the JSON never had, matching on natural keys.
      getDb().exec(`
        UPDATE products SET brand_id = (
          SELECT b.id FROM brands b WHERE lower(b.name) = lower(products.brand)
        ) WHERE brand IS NOT NULL AND brand <> ''`);
      getDb().exec(`
        UPDATE bookings SET customer_id = (
          SELECT c.id FROM customers c WHERE lower(c.email) = lower(bookings.email)
        ) WHERE email IS NOT NULL AND email <> ''`);
      getDb().exec(`
        UPDATE appointments SET customer_id = (
          SELECT c.id FROM customers c WHERE lower(c.email) = lower(appointments.email)
        ) WHERE email IS NOT NULL AND email <> ''`);

      // Invoices and their items go in together, or not at all.
      const stmtInv = getDb().prepare(`INSERT OR REPLACE INTO invoices
        (id, number, customer_id, customer_name, customer_email, customer_phone, currency,
         subtotal, discount, tax, total, amount_paid, balance, payment_method, payment_status,
         issue_date, due_date, notes, issued_by_id, issued_by_name, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
      const stmtItem = getDb().prepare(`INSERT OR REPLACE INTO invoice_items
        (id, invoice_id, position, name, kind, ref_id, unit_price, quantity, discount, tax_rate, line_total)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`);

      for (const inv of json.invoices || []) {
        const invId = id(inv.id);
        stmtInv.run(
          invId, inv.number, null, inv.customerName || '', inv.customerEmail || null,
          inv.customerPhone || null, inv.currency || 'PKR',
          num(inv.subtotal), num(inv.discount), num(inv.tax), num(inv.total),
          num(inv.amountPaid), num(inv.balance),
          ['cash','card','bank','jazzcash','easypaisa','other'].includes(inv.paymentMethod)
            ? inv.paymentMethod : 'other',
          ['unpaid','partial','paid'].includes(inv.paymentStatus) ? inv.paymentStatus : 'unpaid',
          inv.issueDate || String(inv.createdAt || '').split('T')[0] || null,
          inv.dueDate || null, inv.notes || null,
          inv.issuedBy?.id || null, inv.issuedBy?.name || null,
          inv.createdAt || nowIso(), inv.updatedAt || null
        );
        (inv.items || []).forEach((it, i) => {
          stmtItem.run(
            crypto.randomUUID(), invId, i, it.name || 'Item',
            ['service', 'product', 'custom'].includes(it.kind) ? it.kind : 'custom',
            it.refId || null, num(it.unitPrice), Math.max(1, Number(it.quantity) || 1),
            num(it.discount), num(it.taxRate), num(it.lineTotal)
          );
        });
      }
      getDb().exec(`
        UPDATE invoices SET customer_id = (
          SELECT c.id FROM customers c WHERE lower(c.email) = lower(invoices.customer_email)
        ) WHERE customer_email IS NOT NULL AND customer_email <> ''`);

      // CMS documents
      const stmtContent = getDb().prepare(
        'INSERT OR REPLACE INTO content (key, value, updated_at) VALUES (?, ?, ?)'
      );
      for (const key of CONTENT_KEYS) {
        if (json[key] === undefined) continue;
        stmtContent.run(key, JSON.stringify(json[key]), nowIso());
      }
    });
  }

  /* ---- after ---- */
  const count = (t) => getDb().prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;

  console.log('COLLECTION            JSON   SQLITE   RESULT');
  console.log('-------------------------------------------');
  let failures = 0;
  const shortfalls = [];
  for (const { json: key, table } of PLAN) {
    const b = before[key];
    const a = count(table);
    const ok = a >= b;
    if (!ok) {
      failures += 1;
      // A bare "MISMATCH" is not actionable — a shortfall is either a broken
      // migration or a record deliberately deleted since (a removed test
      // account, say). Name the rows so a human can tell which it is.
      const present = new Set(
        getDb().prepare(`SELECT id FROM ${table}`).all().map((r) => String(r.id))
      );
      shortfalls.push({
        key,
        missing: (json[key] || [])
          .filter((r) => !present.has(String(r.id)))
          .map((r) => r.email || r.reference || r.name || r.id),
      });
    }
    console.log(`${key.padEnd(20)} ${String(b).padStart(5)}   ${String(a).padStart(6)}   ${ok ? 'ok' : 'MISMATCH'}`);
  }

  const invB = (json.invoices || []).length;
  const invA = count('invoices');
  const itemB = (json.invoices || []).reduce((s, i) => s + (i.items || []).length, 0);
  const itemA = count('invoice_items');
  const conA = count('content');
  if (invA < invB || itemA < itemB || conA < contentBefore) failures += 1;
  console.log(`${'invoices'.padEnd(20)} ${String(invB).padStart(5)}   ${String(invA).padStart(6)}   ${invA >= invB ? 'ok' : 'MISMATCH'}`);
  console.log(`${'invoice_items'.padEnd(20)} ${String(itemB).padStart(5)}   ${String(itemA).padStart(6)}   ${itemA >= itemB ? 'ok' : 'MISMATCH'}`);
  console.log(`${'content (CMS keys)'.padEnd(20)} ${String(contentBefore).padStart(5)}   ${String(conA).padStart(6)}   ${conA >= contentBefore ? 'ok' : 'MISMATCH'}`);

  // Money must survive the trip exactly.
  const totalJson = (json.invoices || []).reduce((s, i) => s + num(i.total), 0);
  const totalDb = getDb().prepare('SELECT COALESCE(SUM(total), 0) AS t FROM invoices').get().t;
  const moneyOk = Math.abs(totalJson - totalDb) < 0.01;
  if (!moneyOk) failures += 1;
  console.log(`\nInvoice value: JSON ${totalJson.toFixed(2)} vs SQLite ${Number(totalDb).toFixed(2)}  ${moneyOk ? 'ok' : 'MISMATCH'}`);

  const orphans = getDb().prepare(
    'SELECT COUNT(*) AS n FROM invoice_items WHERE invoice_id NOT IN (SELECT id FROM invoices)'
  ).get().n;
  if (orphans) failures += 1;
  console.log(`Orphaned invoice items: ${orphans}  ${orphans ? 'MISMATCH' : 'ok'}`);

  for (const { key, missing } of shortfalls) {
    console.log(`
In data.json but not in SQLite — ${key}:`);
    for (const label of missing) console.log(`  - ${label}`);
    console.log('  If these were removed on purpose, this shortfall is expected.');
  }

  console.log(
    failures
      ? `\n${failures} check(s) need review. data.json is untouched — inspect the rows above.\n`
      : '\nAll checks passed. data.json is untouched and remains the backup.\n'
  );
  process.exit(failures ? 1 : 0);
}

main();
