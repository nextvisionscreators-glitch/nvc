import React, { useEffect, useRef, useState } from 'react';

/* --------------------------------------------------------------- search */

/** Debounced so typing does not fire a request per keystroke. */
export function SearchBar({ value, onChange, placeholder = 'Search…', delay = 300 }) {
  const [local, setLocal] = useState(value);
  const first = useRef(true);

  useEffect(() => { setLocal(value); }, [value]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => { if (local !== value) onChange(local); }, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local]);

  return (
    <div className="ax-search">
      <i className="fas fa-magnifying-glass" aria-hidden="true" />
      <input
        type="search"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {local && (
        <button type="button" onClick={() => { setLocal(''); onChange(''); }} aria-label="Clear search">
          <i className="fas fa-xmark" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- filters */

export function FilterBar({ filters = [], values, onChange, children }) {
  return (
    <div className="ax-filters">
      {filters.map((f) => (
        <label className="ax-filter" key={f.key}>
          <span>{f.label}</span>
          <select
            value={values[f.key] ?? ''}
            onChange={(e) => onChange(f.key, e.target.value)}
          >
            <option value="">{f.allLabel || 'All'}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </label>
      ))}
      {children}
    </div>
  );
}

/* ------------------------------------------------------------ pagination */

export function Pagination({ page, perPage, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages <= 1) return null;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(total, page * perPage);

  return (
    <nav className="ax-pagination" aria-label="Pagination">
      <span className="ax-pagination__count">{from}–{to} of {total}</span>
      <div className="ax-pagination__buttons">
        <button type="button" className="ax-btn ax-btn--ghost" disabled={page <= 1}
                onClick={() => onPage(page - 1)}>
          <i className="fas fa-chevron-left" aria-hidden="true" /> Prev
        </button>
        <span className="ax-pagination__page">Page {page} of {pages}</span>
        <button type="button" className="ax-btn ax-btn--ghost" disabled={page >= pages}
                onClick={() => onPage(page + 1)}>
          Next <i className="fas fa-chevron-right" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

/* ---------------------------------------------------------------- badges */

const TONES = {
  new: 'info', pending: 'warn', unread: 'info', open: 'info',
  confirmed: 'ok', paid: 'ok', active: 'ok', done: 'ok', completed: 'ok',
  published: 'ok', 'in-stock': 'ok', read: 'muted', archived: 'muted',
  contacted: 'info', qualified: 'ok', 'in progress': 'warn', 'in-progress': 'warn',
  cancelled: 'bad', canceled: 'bad', lost: 'bad', unpaid: 'bad',
  'out-of-stock': 'bad', overdue: 'bad', draft: 'muted', partial: 'warn',
  rescheduled: 'warn', 'no-show': 'bad',
};

export function StatusBadge({ status }) {
  if (!status) return <span className="ax-badge ax-badge--muted">—</span>;
  const tone = TONES[String(status).toLowerCase()] || 'muted';
  return <span className={`ax-badge ax-badge--${tone}`}>{status}</span>;
}

/* ---------------------------------------------------------- page header */

export function PageHeader({ title, subtitle, count, children }) {
  return (
    <header className="ax-page-header">
      <div>
        <h1 className="ax-page-header__title">
          {title}
          {count !== undefined && <span className="ax-page-header__count">{count}</span>}
        </h1>
        {subtitle && <p className="ax-page-header__subtitle">{subtitle}</p>}
      </div>
      {children && <div className="ax-page-header__actions">{children}</div>}
    </header>
  );
}

/* --------------------------------------------------------- stat summary */

export function StatsSummary({ items }) {
  if (!items?.length) return null;
  return (
    <div className="ax-stats">
      {items.map((s) => (
        <div className="ax-stat" key={s.label}>
          {s.icon && <i className={`fas ${s.icon}`} aria-hidden="true" />}
          <div>
            <div className="ax-stat__value">{s.value}</div>
            <div className="ax-stat__label">{s.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
