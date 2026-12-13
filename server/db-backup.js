/**
 * Database backup and restore.
 *
 *   npm run db:backup              take a snapshot into server/backups/
 *   npm run db:backup -- --list    list the snapshots that exist
 *   npm run db:restore -- <file>   replace the live database with a snapshot
 *
 * Backups use SQLite's VACUUM INTO, which produces a consistent copy even
 * while the server is running — no need to stop the API first. A restore does
 * stop mattering: take the API down before restoring, or it will keep serving
 * from the file handle it already has open.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const here = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = process.env.DB_FILE || path.join(here, 'nvc.db');
const BACKUP_DIR = path.join(here, 'backups');
const KEEP = 20;

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);

const human = (bytes) =>
  bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;

const snapshots = () =>
  (fs.existsSync(BACKUP_DIR) ? fs.readdirSync(BACKUP_DIR) : [])
    .filter((f) => f.endsWith('.db'))
    .map((f) => {
      const full = path.join(BACKUP_DIR, f);
      // Stat fields are prototype getters, so spreading a Stats object loses
      // them — copy the two that matter explicitly.
      const stat = fs.statSync(full);
      return { name: f, full, size: stat.size, mtime: stat.mtime, mtimeMs: stat.mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

function list() {
  const all = snapshots();
  if (!all.length) return console.log('No database snapshots yet.');
  console.log(`\n${all.length} snapshot(s) in ${BACKUP_DIR}:\n`);
  for (const s of all) {
    console.log(`  ${s.name}  ${human(s.size).padStart(9)}  ${s.mtime.toISOString()}`);
  }
  console.log();
}

function backup() {
  if (!fs.existsSync(DB_FILE)) {
    console.error(`No database at ${DB_FILE}. Run "npm run db:migrate" first.`);
    process.exit(1);
  }
  fs.mkdirSync(BACKUP_DIR, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const target = path.join(BACKUP_DIR, `nvc-${stamp}.db`);

  const db = new DatabaseSync(DB_FILE, { readOnly: true });
  try {
    db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
  } finally {
    db.close();
  }

  // Verify the copy actually opens and holds the tables before trusting it.
  const check = new DatabaseSync(target, { readOnly: true });
  const tables = check.prepare(
    "SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table'"
  ).get().n;
  const invoices = check.prepare('SELECT COUNT(*) AS n FROM invoices').get().n;
  check.close();

  const size = fs.statSync(target).size;
  console.log(`\nSnapshot written: ${path.basename(target)}`);
  console.log(`  ${human(size)}, ${tables} tables, ${invoices} invoice(s)\n`);

  // Keep the most recent few; a backup directory that grows forever is its
  // own kind of failure.
  const old = snapshots().slice(KEEP);
  for (const s of old) {
    fs.unlinkSync(s.full);
    console.log(`  pruned ${s.name}`);
  }
}

function restore() {
  const named = args.find((a) => !a.startsWith('--'));
  const all = snapshots();
  const chosen = named
    ? all.find((s) => s.name === named || s.full === path.resolve(named))
    : all[0];

  if (!chosen) {
    console.error(named ? `No snapshot named ${named}.` : 'No snapshots to restore from.');
    list();
    process.exit(1);
  }

  // The database being replaced is itself backed up first — a restore should
  // never be the thing that loses data.
  if (fs.existsSync(DB_FILE)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const aside = path.join(BACKUP_DIR, `pre-restore-${stamp}.db`);
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    fs.copyFileSync(DB_FILE, aside);
    console.log(`\nCurrent database set aside as ${path.basename(aside)}`);
  }

  fs.copyFileSync(chosen.full, DB_FILE);
  // WAL/SHM from the old database would contradict the restored file.
  for (const suffix of ['-wal', '-shm']) {
    if (fs.existsSync(DB_FILE + suffix)) fs.unlinkSync(DB_FILE + suffix);
  }

  const db = new DatabaseSync(DB_FILE, { readOnly: true });
  const invoices = db.prepare('SELECT COUNT(*) AS n FROM invoices').get().n;
  const users = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  db.close();

  console.log(`Restored ${chosen.name}`);
  console.log(`  ${users} user(s), ${invoices} invoice(s)`);
  console.log('  Restart the API so it picks up the restored file.\n');
}

if (has('--list')) list();
else if (has('--restore')) restore();
else backup();
