import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Persistence layer.
 *
 * Still JSON-file backed, but no longer unsafe:
 *  - writes are atomic (temp file + rename) so a crash cannot truncate the store
 *  - writes are serialised through a promise queue so two concurrent admin
 *    saves cannot interleave and lose each other
 *  - the previous version is kept as a rolling backup
 *  - a corrupt store is detected at boot and quarantined rather than throwing
 *    on every request
 *
 * The exported surface is deliberately small and synchronous-looking so the
 * upcoming SQLite migration can replace the internals without touching routes.
 */

export function createStore({ dataPath, backupDir, seed }) {
  fs.mkdirSync(path.dirname(dataPath), { recursive: true });
  fs.mkdirSync(backupDir, { recursive: true });

  let cache = null;
  let writeChain = Promise.resolve();

  const load = () => {
    if (cache) return cache;
    if (!fs.existsSync(dataPath)) {
      cache = structuredClone(seed);
      return cache;
    }
    try {
      cache = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    } catch (error) {
      // Quarantine rather than crash on every subsequent request.
      const quarantine = path.join(backupDir, `corrupt-${Date.now()}.json`);
      try { fs.copyFileSync(dataPath, quarantine); } catch { /* best effort */ }
      console.error(
        `[store] ${dataPath} is not valid JSON (${error.message}).\n` +
        `        A copy was saved to ${quarantine}. Falling back to seed content.`
      );
      cache = structuredClone(seed);
    }
    return cache;
  };

  const persist = (data) => {
    const tmp = `${dataPath}.${process.pid}.tmp`;
    const serialised = JSON.stringify(data, null, 2);
    // Keep the previous good copy before overwriting.
    if (fs.existsSync(dataPath)) {
      try {
        fs.copyFileSync(dataPath, path.join(backupDir, 'previous.json'));
      } catch { /* best effort */ }
    }
    fs.writeFileSync(tmp, serialised, 'utf8');
    fs.renameSync(tmp, dataPath); // atomic on the same filesystem
  };

  /** Read the whole store. Callers must not mutate the result in place. */
  const read = () => load();

  /**
   * Apply a mutation under a queue so concurrent requests cannot interleave.
   * `mutate` receives the live object and may modify it; whatever it returns
   * is passed back to the caller.
   */
  const update = (mutate) => {
    const run = () => {
      const data = load();
      const result = mutate(data);
      persist(data);
      return result;
    };
    // Serialise writes; each caller awaits the previous one.
    const next = writeChain.then(run, run);
    writeChain = next.then(() => undefined, () => undefined);
    return next;
  };

  /** Timestamped snapshot, for the backup endpoint / cron. */
  const snapshot = () => {
    const file = path.join(backupDir, `backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    fs.writeFileSync(file, JSON.stringify(load(), null, 2), 'utf8');
    return file;
  };

  const id = () => crypto.randomUUID();

  return { read, update, snapshot, id };
}
