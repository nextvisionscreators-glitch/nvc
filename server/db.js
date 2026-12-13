import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * SQLite, via Node's built-in driver — no native dependency to compile.
 *
 * Migrations are plain .sql files applied in filename order and recorded in
 * `schema_migrations`, so starting the server twice is safe and a partially
 * migrated database cannot happen: each file runs inside a transaction.
 */

const here = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.join(here, 'migrations');

let db = null;

export function openDb(file = process.env.DB_FILE || path.join(here, 'nvc.db')) {
  if (db) return db;

  fs.mkdirSync(path.dirname(file), { recursive: true });
  db = new DatabaseSync(file);

  // WAL survives an unclean shutdown far better than the default journal, and
  // lets a read run while a write is in flight.
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 5000');
  db.exec('PRAGMA synchronous = NORMAL');

  migrate(db);
  return db;
}

export function getDb() {
  if (!db) throw new Error('Database not opened. Call openDb() first.');
  return db;
}

/* ------------------------------------------------------------- migrations */

function migrate(database) {
  database.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name       TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
  )`);

  const applied = new Set(
    database.prepare('SELECT name FROM schema_migrations').all().map((r) => r.name)
  );

  const files = fs.existsSync(MIGRATIONS_DIR)
    ? fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()
    : [];

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    try {
      database.exec('BEGIN');
      database.exec(sql);
      database
        .prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)')
        .run(file, new Date().toISOString());
      database.exec('COMMIT');
      console.log(`  migration applied: ${file}`);
    } catch (error) {
      try { database.exec('ROLLBACK'); } catch { /* already rolled back */ }
      throw new Error(`Migration ${file} failed: ${error.message}`);
    }
  }
}

/* ---------------------------------------------------------------- helpers */

export const all = (sql, params = []) => getDb().prepare(sql).all(...params);
export const get = (sql, params = []) => getDb().prepare(sql).get(...params);
export const run = (sql, params = []) => getDb().prepare(sql).run(...params);

/** Runs `fn` inside a transaction, rolling back if it throws. */
export function tx(fn) {
  const database = getDb();
  database.exec('BEGIN');
  try {
    const result = fn(database);
    database.exec('COMMIT');
    return result;
  } catch (error) {
    try { database.exec('ROLLBACK'); } catch { /* nothing to roll back */ }
    throw error;
  }
}

/* --------------------------------------------------------- case mapping --
 * The database is snake_case (SQL convention); the API is camelCase (the
 * shape every existing route and every client already speaks). These two
 * functions are the only place that knows about the difference.
 */

export const toCamel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
export const toSnake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** A database row as the API shape. JSON columns are parsed, 0/1 → boolean. */
export function rowToApi(row, { json = [], bool = [] } = {}) {
  if (!row) return null;
  const out = {};
  for (const [key, value] of Object.entries(row)) {
    const name = toCamel(key);
    if (json.includes(name)) {
      try { out[name] = value ? JSON.parse(value) : null; }
      catch { out[name] = null; }
    } else if (bool.includes(name)) {
      out[name] = Boolean(value);
    } else {
      out[name] = value;
    }
  }
  return out;
}

/** An API object as database columns, dropping keys the table does not have. */
export function apiToRow(obj, columns, { json = [], bool = [] } = {}) {
  const known = new Set(columns);
  const out = {};
  for (const [key, value] of Object.entries(obj)) {
    const col = toSnake(key);
    if (!known.has(col)) continue;
    if (json.includes(key)) out[col] = value === undefined ? null : JSON.stringify(value ?? null);
    else if (bool.includes(key)) out[col] = value ? 1 : 0;
    else if (value === undefined) continue;
    else if (value === null) out[col] = null;
    else if (typeof value === 'object') out[col] = JSON.stringify(value);
    else if (typeof value === 'boolean') out[col] = value ? 1 : 0;
    else out[col] = value;
  }
  return out;
}

/** The column names of a table, in declaration order. */
export function columnsOf(table) {
  return getDb().prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
}

export function closeDb() {
  if (db) { db.close(); db = null; }
}
