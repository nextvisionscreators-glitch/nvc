import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { initialCmsData } from './cmsData';
import { api, getUser } from '../lib/api';

/**
 * Site content.
 *
 * Single source of truth: THE API. localStorage is a render cache only — it
 * lets a returning visitor see something instantly, and it is replaced by the
 * server response as soon as one arrives. It is never authoritative, and it is
 * never merged over fresher server data.
 *
 * Saves are optimistic but honest: the UI updates immediately, and if the API
 * rejects the write the change is rolled back and the error is surfaced. The
 * previous version silently dropped failed saves.
 */

const CmsContext = createContext(null);
// Version the key so an older cached copy is ignored rather than shown
// after a content correction. Bump on every approved content change.
const CACHE_KEY = 'nvc_cms_cache_v11';

const readCache = () => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.content) return null;
    return parsed;
  } catch {
    return null;
  }
};

const writeCache = (content) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ content, cachedAt: Date.now() }));
  } catch { /* quota or private mode — the cache is optional */ }
};

/** Seed defaults fill only keys the source omits; they never override it. */
const withDefaults = (content) => ({ ...initialCmsData, ...content });

export const CmsProvider = ({ children }) => {
  const cached = readCache();
  const [data, setData] = useState(() => withDefaults(cached?.content));
  const [source, setSource] = useState(cached ? 'cache' : 'seed');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const latest = useRef(data);
  latest.current = data;

  // Load authoritative content once on mount.
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    api.get('/api/v1/content')
      .then((content) => {
        if (!active || !content) return;
        const merged = withDefaults(content);
        setData(merged);
        writeCache(content);
        setSource('server');
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        // A static deployment has no content API. Its bundled content is the
        // source of truth, so an older browser cache must not hide a new build.
        if (err?.code === 'INVALID_RESPONSE' || err?.status === 404) {
          try { localStorage.removeItem(CACHE_KEY); } catch { /* optional cache */ }
          setData(withDefaults(null));
          setSource('seed');
        }
        setError(err);
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  const refresh = useCallback(async () => {
    const content = await api.get('/api/v1/content');
    const merged = withDefaults(content);
    setData(merged);
    writeCache(content);
    setSource('server');
    return merged;
  }, []);

  /**
   * Persist one content collection.
   * Throws on failure so callers can show a real message — nothing is swallowed.
   */
  const saveSection = useCallback(async (key, value) => {
    if (!getUser()) {
      throw new Error('You are signed out. Sign in again to save changes.');
    }
    const previous = latest.current;
    const optimistic = { ...previous, [key]: value };
    setData(optimistic);
    setSaving(true);
    try {
      const saved = await api.put(`/api/v1/admin/content/${key}`, { data: value });
      const confirmed = { ...latest.current, [key]: saved ?? value };
      setData(confirmed);
      writeCache(confirmed);
      setError(null);
      return confirmed;
    } catch (err) {
      setData(previous); // roll back — the server did not accept this
      setError(err);
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  /**
   * Persist several collections at once, sending only what actually changed.
   * Resolves to { saved: [...], failed: [{key, error}] } — the caller decides
   * how to report a partial failure.
   */
  const saveChanged = useCallback(async (next, keys) => {
    if (!getUser()) {
      throw new Error('You are signed out. Sign in again to save changes.');
    }
    const previous = latest.current;
    const changed = keys.filter(
      (k) => next[k] !== undefined && JSON.stringify(next[k]) !== JSON.stringify(previous[k])
    );
    if (changed.length === 0) return { saved: [], failed: [], unchanged: true };

    setData(next);
    setSaving(true);
    const saved = [];
    const failed = [];
    for (const key of changed) {
      try {
        await api.put(`/api/v1/admin/content/${key}`, { data: next[key] });
        saved.push(key);
      } catch (err) {
        failed.push({ key, error: err });
      }
    }
    if (failed.length) {
      // Roll back only the sections that did not persist.
      const reverted = { ...next };
      for (const f of failed) reverted[f.key] = previous[f.key];
      setData(reverted);
      writeCache(reverted);
      setError(failed[0].error);
    } else {
      writeCache(next);
      setError(null);
    }
    setSaving(false);
    return { saved, failed, unchanged: false };
  }, []);

  const resetCache = useCallback(() => {
    try { localStorage.removeItem(CACHE_KEY); } catch { /* ignore */ }
    setData(withDefaults(null));
    setSource('seed');
  }, []);

  return (
    <CmsContext.Provider
      value={{ data, setData, source, isLoading, saving, error, saveSection, saveChanged, refresh, resetCache }}
    >
      {children}
    </CmsContext.Provider>
  );
};

export const useCms = () => {
  const ctx = useContext(CmsContext);
  if (!ctx) throw new Error('useCms must be used inside <CmsProvider>.');
  return ctx;
};
