import React, { useState } from 'react';
import { hasPermission } from '../../lib/api';
import { useCollection } from './hooks/useCollection';
import DataTable from './components/DataTable';
import { SearchBar, FilterBar, Pagination, PageHeader, StatsSummary } from './components/Controls';
import { FormModal, DetailList } from './components/Form';
import { Modal, ConfirmDialog } from './components/Modal';
import { EmptyState } from './components/States';

/**
 * The generic collection screen.
 *
 * A screen supplies a schema — route, columns, form fields, permissions — and
 * gets list, search, filter, paginate, create, edit, delete, view, and the
 * loading/empty/error states. Screens that need something specific to their
 * domain (a WhatsApp button on a booking, read/unread on a message) pass it
 * in via `rowActions` or `toolbar` rather than forking the whole screen.
 */
export default function CollectionManager({
  route,
  title,
  subtitle,
  icon,
  columns,
  fields,
  filters,
  searchPlaceholder,
  writePermission,
  singular = 'record',
  rowActions,
  toolbar,
  stats,
  detail,
  emptyHint,
  canCreate = true,
  perPage = 25,
}) {
  const c = useCollection(route, { perPage });
  const [editing, setEditing] = useState(null);   // record | 'new' | null
  const [viewing, setViewing] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(false);

  const mayWrite = !writePermission || hasPermission(writePermission);

  const save = async (values) => {
    if (editing === 'new') await c.create(values);
    else await c.update(editing.id, values);
  };

  const doDelete = async () => {
    setBusy(true);
    try {
      await c.remove(confirming.id);
      setConfirming(null);
    } finally {
      setBusy(false);
    }
  };

  const defaultActions = (row) => (
    <>
      {detail && (
        <button type="button" className="ax-icon-btn" onClick={() => setViewing(row)}
                aria-label={`View ${singular} ${row.id}`} title="View">
          <i className="fas fa-eye" aria-hidden="true" />
        </button>
      )}
      {mayWrite && fields && (
        <button type="button" className="ax-icon-btn" onClick={() => setEditing(row)}
                aria-label={`Edit ${singular} ${row.id}`} title="Edit">
          <i className="fas fa-pen" aria-hidden="true" />
        </button>
      )}
      {rowActions?.(row, c)}
      {mayWrite && (
        <button type="button" className="ax-icon-btn ax-icon-btn--danger" onClick={() => setConfirming(row)}
                aria-label={`Delete ${singular} ${row.id}`} title="Delete">
          <i className="fas fa-trash" aria-hidden="true" />
        </button>
      )}
    </>
  );

  return (
    <section className="ax-screen">
      <PageHeader title={title} subtitle={subtitle} count={c.error ? undefined : c.meta.total}>
        {toolbar?.(c)}
        {mayWrite && canCreate && fields && (
          <button type="button" className="ax-btn ax-btn--primary" onClick={() => setEditing('new')}>
            <i className="fas fa-plus" aria-hidden="true" /> New {singular}
          </button>
        )}
      </PageHeader>

      {stats && <StatsSummary items={stats(c.rows, c.meta)} />}

      <div className="ax-toolbar">
        <SearchBar value={c.q} onChange={c.search} placeholder={searchPlaceholder || `Search ${title.toLowerCase()}…`} />
        {filters && <FilterBar filters={filters} values={c.filters} onChange={c.setFilter} />}
      </div>

      <DataTable
        columns={columns}
        rows={c.rows}
        loading={c.loading}
        error={c.error}
        onRetry={c.reload}
        actions={defaultActions}
        onRowClick={detail ? (row) => setViewing(row) : undefined}
        empty={
          <EmptyState
            icon={icon}
            title={c.q || Object.values(c.filters).some(Boolean)
              ? `No ${title.toLowerCase()} match that search`
              : `No ${title.toLowerCase()} yet`}
            hint={c.q ? 'Try a different term or clear the filters.' : emptyHint}
            action={mayWrite && canCreate && fields && !c.q
              ? <button type="button" className="ax-btn ax-btn--primary" onClick={() => setEditing('new')}>
                  <i className="fas fa-plus" aria-hidden="true" /> New {singular}
                </button>
              : null}
          />
        }
      />

      <Pagination page={c.meta.page || c.page} perPage={c.meta.perPage || perPage}
                  total={c.meta.total} onPage={c.setPage} />

      {fields && (
        <FormModal
          open={Boolean(editing)}
          title={editing === 'new' ? `New ${singular}` : `Edit ${singular}`}
          fields={typeof fields === 'function' ? fields(editing) : fields}
          initial={editing === 'new' ? null : editing}
          submitLabel={editing === 'new' ? `Create ${singular}` : 'Save changes'}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}

      {detail && (
        <Modal open={Boolean(viewing)} onClose={() => setViewing(null)}
               title={viewing ? (detail.title?.(viewing) || `${singular} ${viewing.id}`) : ''}
               size="md"
               footer={
                 <>
                   {mayWrite && fields && viewing && (
                     <button type="button" className="ax-btn ax-btn--ghost"
                             onClick={() => { const r = viewing; setViewing(null); setEditing(r); }}>
                       <i className="fas fa-pen" aria-hidden="true" /> Edit
                     </button>
                   )}
                   <button type="button" className="ax-btn ax-btn--primary" onClick={() => setViewing(null)}>Close</button>
                 </>
               }>
          {viewing && (
            <>
              <DetailList items={detail.rows(viewing)} />
              {detail.footer?.(viewing, c, () => setViewing(null))}
            </>
          )}
        </Modal>
      )}

      <ConfirmDialog
        open={Boolean(confirming)}
        title={`Delete this ${singular}?`}
        message={`${confirming?.name || confirming?.title || confirming?.id || 'This record'} will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete"
        tone="danger"
        busy={busy}
        onConfirm={doDelete}
        onCancel={() => setConfirming(null)}
      />
    </section>
  );
}
