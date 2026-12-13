import React from 'react';

/** Skeleton rows. Fixed height so the table does not jump when data lands. */
export function LoadingState({ rows = 5, label = 'Loading…' }) {
  return (
    <div className="ax-state" role="status" aria-live="polite" aria-busy="true">
      <span className="visually-hidden">{label}</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div className="ax-skeleton" key={i} />
      ))}
    </div>
  );
}

export function EmptyState({ icon = 'fa-inbox', title, hint, action }) {
  return (
    <div className="ax-state ax-state--empty">
      <i className={`fas ${icon}`} aria-hidden="true" />
      <p className="ax-state__title">{title}</p>
      {hint && <p className="ax-state__hint">{hint}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  const forbidden = error?.status === 403;
  return (
    <div className="ax-state ax-state--error" role="alert">
      <i className={`fas ${forbidden ? 'fa-lock' : 'fa-triangle-exclamation'}`} aria-hidden="true" />
      <p className="ax-state__title">
        {forbidden ? 'You do not have permission to view this' : 'Could not load this'}
      </p>
      <p className="ax-state__hint">{error?.message || 'Something went wrong.'}</p>
      {!forbidden && onRetry && (
        <button type="button" className="ax-btn ax-btn--ghost" onClick={onRetry}>
          <i className="fas fa-rotate-right" aria-hidden="true" /> Try again
        </button>
      )}
    </div>
  );
}
