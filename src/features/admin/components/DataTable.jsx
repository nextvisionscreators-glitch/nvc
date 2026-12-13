import React from 'react';
import { LoadingState, EmptyState, ErrorState } from './States';

/**
 * The one table in the admin.
 *
 * Columns declare their own rendering, so a screen never writes <td> markup.
 * Below 860px the same rows re-flow into stacked cards using the column label
 * as the field name — no horizontal scrolling on a phone.
 */
export default function DataTable({
  columns,
  rows,
  rowKey = (r) => r.id,
  loading,
  error,
  onRetry,
  empty,
  actions,
  onRowClick,
}) {
  if (loading) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (!rows.length) return empty || <EmptyState title="Nothing here yet" />;

  return (
    <div className="ax-table-wrap">
      <table className="ax-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" style={c.width ? { width: c.width } : undefined}>
                {c.label}
              </th>
            ))}
            {actions && <th scope="col" className="ax-table__actions-head">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className={onRowClick ? 'is-clickable' : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onKeyDown={onRowClick ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onRowClick(row); }
              } : undefined}
            >
              {columns.map((c) => (
                <td key={c.key} data-label={c.label}>
                  {c.render ? c.render(row) : (row[c.key] ?? '—')}
                </td>
              ))}
              {actions && (
                <td className="ax-table__actions" data-label="Actions" onClick={(e) => e.stopPropagation()}>
                  {actions(row)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
