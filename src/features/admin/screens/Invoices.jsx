import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, hasPermission } from '../../../lib/api';
import { PageHeader, SearchBar, FilterBar, Pagination, StatsSummary } from '../components/Controls';
import DataTable from '../components/DataTable';
import { LoadingState, EmptyState, ErrorState } from '../components/States';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useLookup } from '../hooks/useCollection';
import { money, toNumber, date } from '../format';
import InvoiceEditor from '../invoices/InvoiceEditor';
import InvoiceStatus from '../invoices/InvoiceStatus';
import InvoiceDocument from '../invoices/InvoiceDocument';
import { useInvoiceOutput } from '../invoices/useInvoiceOutput';

const STATUSES = [
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partial', label: 'Partially paid' },
  { value: 'paid', label: 'Paid' },
];

const METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank transfer' },
  { value: 'jazzcash', label: 'JazzCash' },
  { value: 'easypaisa', label: 'EasyPaisa' },
  { value: 'card', label: 'Card' },
  { value: 'other', label: 'Other' },
];

/* ------------------------------------------------------------ row menu */

function MoreMenu({ invoice, onEdit, onDuplicate, onRecordPayment, onDelete, onPrint, onDownload, canManage }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <span className="ax-more" ref={box}>
      <button
        type="button"
        className="ax-icon-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More actions for invoice ${invoice.number}`}
        title="More"
        onClick={() => setOpen((v) => !v)}
      >
        <i className="fas fa-ellipsis-vertical" aria-hidden="true" />
      </button>
      {open && (
        <div className="ax-more__menu" role="menu">
          {canManage && (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); onRecordPayment(); }}>
              <i className="fas fa-hand-holding-dollar" aria-hidden="true" /> Record payment
            </button>
          )}
          {canManage && (
            <button type="button" role="menuitem" onClick={() => { setOpen(false); onEdit(); }}>
              <i className="fas fa-pen" aria-hidden="true" /> Edit invoice
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onDuplicate(); }}>
            <i className="fas fa-copy" aria-hidden="true" /> Duplicate
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onDownload(); }}>
            <i className="fas fa-download" aria-hidden="true" /> Download invoice
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onPrint(); }}>
            <i className="fas fa-file-pdf" aria-hidden="true" /> Print / Save as PDF
          </button>
          {canManage && (
            <button type="button" role="menuitem" className="is-danger" onClick={() => { setOpen(false); onDelete(); }}>
              <i className="fas fa-trash" aria-hidden="true" /> Delete invoice
            </button>
          )}
        </div>
      )}
    </span>
  );
}

/* ------------------------------------------------------- payment dialog */

function PaymentDialog({ invoice, open, onClose, onSaved }) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open || !invoice) return;
    setAmount(String(invoice.total ?? 0));
    setMethod(invoice.paymentMethod || 'cash');
    setError(null);
  }, [open, invoice]);

  if (!invoice) return null;

  const paid = toNumber(amount);
  const balance = Number((invoice.total - paid).toFixed(2));
  const resulting = paid <= 0 ? 'unpaid' : paid >= invoice.total ? 'paid' : 'partial';

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      // The server recomputes the status from the amount; this is only a preview.
      await api.put(`/api/v1/admin/invoices/${invoice.id}/payment`, {
        paymentStatus: resulting,
        amountPaid: paid,
        paymentMethod: method,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not record that payment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Record payment — ${invoice.number}`}
      size="sm"
      footer={
        <>
          <button type="button" className="ax-btn ax-btn--ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="ax-btn ax-btn--primary" onClick={submit} disabled={busy}>
            {busy ? 'Saving…' : 'Confirm payment'}
          </button>
        </>
      }
    >
      {error && <div className="ax-form-error" role="alert">{error}</div>}

      <div className="ax-pay-summary">
        <div><span>Invoice total</span><strong>{money(invoice.total, invoice.currency)}</strong></div>
        <div><span>Already recorded</span><strong>{money(invoice.amountPaid, invoice.currency)}</strong></div>
      </div>

      <div className="ax-form-grid">
        <div className="ax-field">
          <label htmlFor="pay-amount">Total amount paid</label>
          <input
            id="pay-amount"
            type="number"
            step="0.01"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            data-autofocus
          />
          <p className="ax-field__hint">The cumulative amount paid on this invoice, not just today&rsquo;s instalment.</p>
        </div>
        <div className="ax-field">
          <label htmlFor="pay-method">Method</label>
          <select id="pay-method" value={method} onChange={(e) => setMethod(e.target.value)}>
            {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </div>
      </div>

      <div className="ax-pay-preview">
        <div><span>Balance after this</span><strong>{money(balance, invoice.currency)}</strong></div>
        <div><span>Status becomes</span><InvoiceStatus status={resulting} /></div>
      </div>

      <div className="ax-quick-amounts">
        <button type="button" className="ax-btn ax-btn--ghost" onClick={() => setAmount(String(invoice.total))}>
          Paid in full
        </button>
        <button type="button" className="ax-btn ax-btn--ghost" onClick={() => setAmount(String((invoice.total / 2).toFixed(2)))}>
          Half
        </button>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------- screen */

export default function Invoices() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, perPage: 25 });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState({ status: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Print and download both stay in this tab, so the in-memory access token
  // is still there — see useInvoiceOutput for why that matters.
  const { printInvoice, downloadInvoice } = useInvoiceOutput();

  const [editing, setEditing] = useState(null);       // invoice | 'new' | null
  const [viewing, setViewing] = useState(null);
  const [paying, setPaying] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const canCreate = hasPermission('invoices:create');
  const canManage = hasPermission('invoices:manage');
  const customers = useLookup('customers', { enabled: hasPermission('customers:view') });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, meta: m } = await api.list('/api/v1/admin/invoices', {
        q, page, perPage: 25, ...filters,
      });
      setRows(Array.isArray(data) ? data : []);
      setMeta(m || { total: 0, page, perPage: 25 });
    } catch (err) {
      setError(err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [q, page, filters]);

  useEffect(() => { load(); }, [load]);

  const remove = async () => {
    setBusy(true);
    try {
      await api.del(`/api/v1/admin/invoices/${deleting.id}`);
      setDeleting(null);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const duplicate = (invoice) => {
    // A copy opens as a *new* invoice: no id, no number, nothing paid.
    setEditing({
      ...invoice,
      id: undefined,
      number: undefined,
      amountPaid: 0,
      paymentStatus: 'unpaid',
      issueDate: new Date().toISOString().split('T')[0],
      __duplicate: true,
    });
  };

  const columns = useMemo(() => [
    {
      key: 'number',
      label: 'Invoice',
      width: '170px',
      render: (r) => (
        <div className="ax-cell-stack">
          <strong className="ax-mono">{r.number}</strong>
          <span>{date(r.issueDate || r.createdAt)}</span>
        </div>
      ),
    },
    {
      key: 'customerName',
      label: 'Customer',
      render: (r) => (
        <div className="ax-cell-stack">
          <strong>{r.customerName}</strong>
          <span>{r.customerPhone || r.customerEmail || ''}</span>
        </div>
      ),
    },
    {
      key: 'total',
      label: 'Total',
      width: '150px',
      render: (r) => <span className="ax-num ax-num--strong">{money(r.total, r.currency)}</span>,
    },
    {
      key: 'balance',
      label: 'Balance',
      width: '150px',
      render: (r) => (
        <span className={`ax-num${toNumber(r.balance) > 0 ? ' ax-num--due' : ''}`}>
          {money(r.balance, r.currency)}
        </span>
      ),
    },
    {
      key: 'paymentStatus',
      label: 'Status',
      width: '150px',
      render: (r) => <InvoiceStatus status={r.paymentStatus} />,
    },
  ], []);

  const totals = rows.reduce(
    (acc, r) => ({
      invoiced: acc.invoiced + toNumber(r.total),
      due: acc.due + toNumber(r.balance),
    }),
    { invoiced: 0, due: 0 }
  );

  return (
    <section className="ax-screen">
      <PageHeader
        title="Invoices"
        subtitle="Totals are calculated on the server — an invoice always adds up."
        count={error ? undefined : meta.total}
      >
        {canCreate && (
          <button type="button" className="ax-btn ax-btn--primary" onClick={() => setEditing('new')}>
            <i className="fas fa-plus" aria-hidden="true" /> New invoice
          </button>
        )}
      </PageHeader>

      <StatsSummary
        items={[
          { label: 'On this page', value: rows.length, icon: 'fa-file-invoice' },
          { label: 'Invoiced (page)', value: money(totals.invoiced), icon: 'fa-coins' },
          { label: 'Outstanding (page)', value: money(totals.due), icon: 'fa-hourglass-half' },
        ]}
      />

      <div className="ax-toolbar">
        <SearchBar
          value={q}
          onChange={(v) => { setPage(1); setQ(v); }}
          placeholder="Search invoice number, customer, phone or email…"
        />
        <FilterBar
          filters={[{ key: 'status', label: 'Status', options: STATUSES }]}
          values={filters}
          onChange={(k, v) => { setPage(1); setFilters((f) => ({ ...f, [k]: v })); }}
        />
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState error={error} onRetry={load} />}

      {!loading && !error && (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            onRowClick={(r) => setViewing(r)}
            empty={
              <EmptyState
                icon="fa-file-invoice"
                title={q || filters.status ? 'No invoices match that search' : 'No invoices yet'}
                hint={q ? 'Try a different term.' : 'Create an invoice to bill a customer.'}
                action={canCreate && !q
                  ? <button type="button" className="ax-btn ax-btn--primary" onClick={() => setEditing('new')}>
                      <i className="fas fa-plus" aria-hidden="true" /> New invoice
                    </button>
                  : null}
              />
            }
            actions={(row) => (
              <>
                <button type="button" className="ax-icon-btn" onClick={() => setViewing(row)}
                        title="View" aria-label={`View invoice ${row.number}`}>
                  <i className="fas fa-eye" aria-hidden="true" />
                </button>
                {canManage && (
                  <button type="button" className="ax-icon-btn" onClick={() => setEditing(row)}
                          title="Edit" aria-label={`Edit invoice ${row.number}`}>
                    <i className="fas fa-pen" aria-hidden="true" />
                  </button>
                )}
                <button type="button" className="ax-icon-btn" onClick={() => printInvoice(row)}
                        title="Print" aria-label={`Print invoice ${row.number}`}>
                  <i className="fas fa-print" aria-hidden="true" />
                </button>
                <button type="button" className="ax-icon-btn" onClick={() => downloadInvoice(row)}
                        title="Download" aria-label={`Download invoice ${row.number}`}>
                  <i className="fas fa-download" aria-hidden="true" />
                </button>
                <MoreMenu
                  invoice={row}
                  canManage={canManage}
                  onEdit={() => setEditing(row)}
                  onDuplicate={() => duplicate(row)}
                  onRecordPayment={() => setPaying(row)}
                  onDelete={() => setDeleting(row)}
                  onPrint={() => printInvoice(row)}
                  onDownload={() => downloadInvoice(row)}
                />
              </>
            )}
          />
          <Pagination page={meta.page || page} perPage={meta.perPage || 25} total={meta.total} onPage={setPage} />
        </>
      )}

      {editing && (
        <InvoiceEditor
          invoice={editing === 'new' ? null : editing}
          customers={customers}
          onClose={() => setEditing(null)}
          onSaved={async () => { setEditing(null); await load(); }}
        />
      )}

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Invoice ${viewing.number}` : ''}
        size="xl"
        footer={
          <>
            {canManage && viewing && (
              <button type="button" className="ax-btn ax-btn--ghost"
                      onClick={() => { const v = viewing; setViewing(null); setEditing(v); }}>
                <i className="fas fa-pen" aria-hidden="true" /> Edit
              </button>
            )}
            {viewing && (
              <>
                <button type="button" className="ax-btn ax-btn--ghost" onClick={() => downloadInvoice(viewing)}>
                  <i className="fas fa-download" aria-hidden="true" /> Download
                </button>
                <button type="button" className="ax-btn ax-btn--ghost" onClick={() => printInvoice(viewing)}>
                  <i className="fas fa-print" aria-hidden="true" /> Print
                </button>
              </>
            )}
            <button type="button" className="ax-btn ax-btn--primary" onClick={() => setViewing(null)}>Close</button>
          </>
        }
      >
        {viewing && (
          <div className="ax-invoice-preview">
            <InvoiceDocument invoice={viewing} />
          </div>
        )}
      </Modal>

      <PaymentDialog
        invoice={paying}
        open={Boolean(paying)}
        onClose={() => setPaying(null)}
        onSaved={load}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this invoice?"
        message={deleting
          ? `${deleting.number} for ${deleting.customerName} (${money(deleting.total, deleting.currency)}) will be permanently removed. Deleting an issued invoice breaks the numbering trail — consider marking it cancelled instead.`
          : ''}
        confirmLabel="Delete invoice"
        tone="danger"
        busy={busy}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </section>
  );
}
