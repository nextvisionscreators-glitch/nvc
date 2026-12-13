import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../../lib/api';

/**
 * Everything a collection screen needs: rows, paging, search, filters and the
 * three writes. Eight screens share this instead of eight copies of fetch().
 *
 * The server is authoritative. Writes go out first and the list is re-read
 * afterwards, so a rejected write never leaves a phantom row on screen.
 */
export function useCollection(route, { perPage = 25, initialFilters = {} } = {}) {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, perPage });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const reqId = useRef(0);

  const base = `/api/v1/admin/${route}`;

  const load = useCallback(async () => {
    const mine = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const { data, meta: m } = await api.list(base, { q, page, perPage, ...filters });
      if (mine !== reqId.current) return;           // a newer request won
      setRows(Array.isArray(data) ? data : []);
      setMeta(m || { total: data?.length || 0, page, perPage });
    } catch (err) {
      if (mine !== reqId.current) return;
      setError(err);
      setRows([]);
    } finally {
      if (mine === reqId.current) setLoading(false);
    }
  }, [base, q, page, perPage, filters]);

  useEffect(() => { load(); }, [load]);

  const create = useCallback(async (body) => {
    const created = await api.post(base, body);
    setPage(1);
    await load();
    return created;
  }, [base, load]);

  const update = useCallback(async (id, patch) => {
    const saved = await api.put(`${base}/${encodeURIComponent(id)}`, patch);
    await load();
    return saved;
  }, [base, load]);

  const remove = useCallback(async (id) => {
    await api.del(`${base}/${encodeURIComponent(id)}`);
    await load();
  }, [base, load]);

  const setFilter = useCallback((key, value) => {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  }, []);

  const search = useCallback((value) => { setPage(1); setQ(value); }, []);

  return useMemo(() => ({
    rows, meta, page, setPage, q, search, filters, setFilter,
    loading, error, reload: load, create, update, remove,
  }), [rows, meta, page, q, search, filters, setFilter, loading, error, load, create, update, remove]);
}

/**
 * A one-shot read of a collection, for the places that need a lookup list
 * (the customer picker on an invoice, the brand picker on a product) rather
 * than a paginated screen. Failures resolve to [] — a missing dropdown must
 * never take a whole screen down.
 */
export function useLookup(route, { enabled = true, perPage = 200 } = {}) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    api.list(`/api/v1/admin/${route}`, { perPage })
      .then(({ data }) => { if (alive) setItems(Array.isArray(data) ? data : []); })
      .catch(() => { if (alive) setItems([]); });
    return () => { alive = false; };
  }, [route, enabled, perPage]);
  return items;
}
