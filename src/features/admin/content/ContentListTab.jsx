import React, { useMemo, useState } from 'react';

/**
 * One list editor for every simple CMS collection.
 *
 * Services, courses, portfolio, testimonials, team, blog posts and case
 * studies were seven near-identical blocks of JSX inside AdminDashboard.jsx —
 * same header, same rows, same reorder/edit/delete buttons, differing only in
 * which field supplies the thumbnail, title and subtitle. They are one
 * component driven by a config now, so a change to the list UI happens once.
 *
 * Search comes free with the extraction: none of the seven had it before.
 */

const valueOf = (item, field) => {
  if (typeof field === 'function') return field(item);
  return field ? item[field] : '';
};

function Thumbnail({ item, thumb }) {
  if (!thumb) return null;

  if (thumb.type === 'icon') {
    return (
      <div className="grid-item-thumbnail">
        <i className={valueOf(item, thumb.field)} aria-hidden="true" />
      </div>
    );
  }

  const src = valueOf(item, thumb.field);
  if (!src) {
    // A missing image must not render a broken-image icon in the admin.
    return (
      <div className="grid-item-thumbnail" aria-hidden="true">
        <i className="fas fa-image" />
      </div>
    );
  }

  return (
    <img
      src={src}
      className={`grid-item-thumbnail${thumb.round ? ' rounded-circle' : ''}`}
      alt=""
      loading="lazy"
      decoding="async"
      style={{ objectFit: 'cover' }}
    />
  );
}

export default function ContentListTab({
  config,
  items,
  openModal,
  deleteItem,
  reorderControls,
}) {
  const [query, setQuery] = useState('');
  const list = Array.isArray(items) ? items : [];

  // Indices are the identity here — reorder, edit and delete all address the
  // item by its position in the real array, so filtering must carry the
  // original index rather than the filtered one.
  const rows = useMemo(() => {
    const withIndex = list.map((item, index) => ({ item, index }));
    const q = query.trim().toLowerCase();
    if (!q) return withIndex;
    return withIndex.filter(({ item }) =>
      `${valueOf(item, config.title)} ${valueOf(item, config.subtitle)}`
        .toLowerCase()
        .includes(q)
    );
  }, [list, query, config]);

  return (
    <div className="tab-panel active">
      <div className="editor-card">
        <div className="editor-card-header">
          <h4 className="mb-0">{config.heading}</h4>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            {list.length > 4 && (
              <input
                type="search"
                className="form-control form-control-sm"
                style={{ maxWidth: '220px' }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${config.heading.replace(/ Manager$/i, '').toLowerCase()}…`}
                aria-label={`Search ${config.heading}`}
              />
            )}
            <button
              className="btn-custom btn-custom-primary btn-sm"
              onClick={() => openModal(config.modal)}
            >
              <i className="fas fa-plus" aria-hidden="true" /> {config.addLabel}
            </button>
          </div>
        </div>

        <div className="grid-item-list">
          {rows.map(({ item, index }) => (
            <div className="grid-item-row" key={index}>
              <div className="grid-item-info">
                <Thumbnail item={item} thumb={config.thumb} />
                <div>
                  <div className="grid-item-title">{valueOf(item, config.title) || '—'}</div>
                  <div className="grid-item-subtitle">{valueOf(item, config.subtitle)}</div>
                </div>
              </div>
              <div className="grid-item-actions">
                {/* Reordering a filtered list would be misleading, so it is
                    offered only when the whole collection is on screen. */}
                {!query && reorderControls(config.modal, index, list.length)}
                <button
                  className="btn btn-sm btn-outline-light me-1"
                  onClick={() => openModal(config.modal, index)}
                  aria-label={`Edit ${valueOf(item, config.title) || 'item'}`}
                >
                  <i className="fas fa-edit" aria-hidden="true" />
                </button>
                <button
                  className="btn btn-sm btn-custom-danger"
                  onClick={() => deleteItem(config.modal, index)}
                  aria-label={`Delete ${valueOf(item, config.title) || 'item'}`}
                >
                  <i className="fas fa-trash-alt" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}

          {rows.length === 0 && (
            <div className="text-center py-5">
              <i className={`fas ${config.emptyIcon || 'fa-folder-open'} fa-2x mb-3 d-block text-secondary`} aria-hidden="true" />
              {query ? (
                <>
                  <p className="mb-2">Nothing matches “{query}”.</p>
                  <button className="btn btn-sm btn-outline-light" onClick={() => setQuery('')}>
                    Clear search
                  </button>
                </>
              ) : (
                <>
                  <p className="mb-3">{config.emptyText || 'Nothing here yet.'}</p>
                  <button
                    className="btn-custom btn-custom-primary btn-sm"
                    onClick={() => openModal(config.modal)}
                  >
                    <i className="fas fa-plus" aria-hidden="true" /> {config.addLabel}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
