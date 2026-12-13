import React, { useState } from 'react';
import MerchandiseArtwork from '../../../components/MerchandiseArtwork';
import CollectionManager from '../CollectionManager';
import { StatusBadge } from '../components/Controls';
import { money, date } from '../format';
import { api } from '../../../lib/api';

const STATUS_PIPELINE = [
  'new',
  'contacted',
  'requirements_confirmed',
  'supplier_quote_pending',
  'quotation_sent',
  'approved',
  'deposit_received',
  'artwork_approved',
  'in_production',
  'quality_check',
  'dispatched',
  'delivered',
  'closed',
];

const columns = [
  {
    key: 'reference',
    label: 'Reference',
    width: '140px',
    render: (r) => (
      <span className="ax-cell-stack">
        <strong style={{ color: 'var(--brand-cyan)' }}>{r.reference || r.id}</strong>
        <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{date(r.createdAt)}</span>
      </span>
    ),
  },
  {
    key: 'company',
    label: 'Company & Contact',
    render: (r) => (
      <div className="ax-cell-stack">
        <strong>{r.company || '—'}</strong>
        <span>
          {r.fullName} &bull; <a href={`mailto:${r.email}`} style={{ color: 'var(--muted)' }}>{r.email}</a>
        </span>
      </div>
    ),
  },
  {
    key: 'packageTier',
    label: 'Package',
    width: '130px',
    render: (r) => <span className="ax-badge ax-badge--info">{r.packageTier || 'Custom'}</span>,
  },
  {
    key: 'recipients',
    label: 'Recipients',
    width: '100px',
    render: (r) => <span>{r.recipients} people</span>,
  },
  {
    key: 'estimatedTotal',
    label: 'Est. Total',
    width: '130px',
    render: (r) => (
      <span className="ax-num">
        {r.currency || 'EUR'} {Number(r.estimatedTotal || 0).toLocaleString()}
      </span>
    ),
  },
  {
    key: 'status',
    label: 'Status',
    width: '150px',
    render: (r) => <StatusBadge status={r.status || 'new'} />,
  },
];

export default function MerchandiseInquiries() {
  const [pipelineModal, setPipelineModal] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const handleUpdateStatus = async () => {
    if (!pipelineModal || !newStatus) return;
    setIsUpdating(true);
    try {
      await api.post(`/api/v1/admin/merchandise-inquiries/${pipelineModal.id}/status`, {
        status: newStatus,
        note: statusNote,
      });
      setPipelineModal(null);
      window.location.reload();
    } catch (err) {
      alert(err.message || 'Status update failed.');
    } finally {
      setIsUpdating(false);
    }
  };

  const fields = [
    { key: 'company', label: 'Company name', required: true },
    { key: 'fullName', label: 'Contact name', required: true },
    { key: 'email', label: 'Email', type: 'email', required: true },
    { key: 'country', label: 'Country', required: true },
    { key: 'city', label: 'Delivery city', required: true },
    { key: 'recipients', label: 'Recipients', type: 'number', min: '1', default: 1 },
    { key: 'packageTier', label: 'Package tier', default: 'Standard' },
    {
      key: 'currency',
      label: 'Currency',
      type: 'select',
      default: 'EUR',
      options: [
        { value: 'EUR', label: 'EUR (€)' },
        { value: 'USD', label: 'USD ($)' },
        { value: 'PKR', label: 'PKR (Rs)' },
      ],
    },
    {
      key: 'status',
      label: 'Pipeline status',
      type: 'select',
      default: 'new',
      options: STATUS_PIPELINE.map((s) => ({ value: s, label: s.replace(/_/g, ' ').toUpperCase() })),
    },
    { key: 'supplierCost', label: 'Private Supplier Cost (Authoritative)', type: 'number', step: '0.01' },
    { key: 'profitMargin', label: 'Projected Profit Margin', type: 'number', step: '0.01' },
    { key: 'assignedTo', label: 'Assigned Account Lead' },
    { key: 'supplierQuoteNotes', label: 'Internal Supplier Cost Notes', type: 'textarea', span: 2 },
    { key: 'notes', label: 'Customer Requirements', type: 'textarea', span: 2 },
    { key: 'internalNotes', label: 'Internal Staff Notes', type: 'textarea', span: 2 },
  ];

  return (
    <>
      <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
        <a
          href="/api/v1/admin/merchandise-inquiries-export"
          className="btn-secondary-custom"
          style={{
            fontSize: '0.85rem',
            padding: '6px 16px',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
          download
        >
          <i className="fas fa-file-csv" aria-hidden="true" /> Export Inquiries to CSV
        </a>
      </div>

      <CollectionManager
        route="merchandise-inquiries"
        title="Merchandise Quotations & Inquiries"
        subtitle="Manage B2B merchandise package requests, supplier quotes, production status, and artwork approvals."
        icon="fa-boxes-packing"
        singular="inquiry"
        writePermission="leads:manage"
        columns={columns}
        fields={fields}
        searchPlaceholder="Search by reference, company, contact name, or email..."
        emptyHint="No merchandise inquiries yet. They will appear here when submitted from the website."
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: STATUS_PIPELINE.map((s) => ({ value: s, label: s.replace(/_/g, ' ') })),
          },
        ]}
        stats={(rows) => [
          { label: 'Total Inquiries', value: rows.length, icon: 'fa-envelope-open-text' },
          { label: 'New / Uncontacted', value: rows.filter((r) => r.status === 'new').length, icon: 'fa-bell' },
          {
            label: 'In Production',
            value: rows.filter((r) => ['in_production', 'approved', 'deposit_received'].includes(r.status)).length,
            icon: 'fa-gear',
          },
          {
            label: 'Completed / Delivered',
            value: rows.filter((r) => ['delivered', 'closed'].includes(r.status)).length,
            icon: 'fa-truck-ramp-box',
          },
        ]}
        detail={{
          title: (r) => `${r.company || 'Company'} — ${r.reference || r.id}`,
          rows: (r) => [
            { label: 'Inquiry Reference', value: <strong style={{ color: 'var(--brand-cyan)' }}>{r.reference}</strong> },
            { label: 'Company', value: r.company },
            { label: 'Contact Person', value: `${r.fullName} (${r.email})` },
            { label: 'Destination', value: `${r.city}, ${r.country}` },
            { label: 'Package Tier', value: <span className="ax-badge ax-badge--info">{r.packageTier}</span> },
            { label: 'Recipients Count', value: `${r.recipients} people` },
            { label: 'Currency', value: r.currency },
            { label: 'Estimated Total', value: `${r.currency || 'EUR'} ${Number(r.estimatedTotal || 0).toLocaleString()}` },
            {
              label: 'Private Supplier Cost',
              value: (
                <span style={{ color: 'var(--brand-gold, #E3B15C)', fontWeight: 600 }}>
                  {r.currency || 'EUR'} {Number(r.supplierCost || 0).toLocaleString()} (Confidential)
                </span>
              ),
            },
            {
              label: 'Artwork / Logo',
              value: r.logoUrl ? (
                <MerchandiseArtwork key={r.id} inquiryId={r.id} name={r.logoName || r.logoUrl.split('/').at(-1)} />
              ) : (
                'No file attached'
              ),
            },
            { label: 'Current Pipeline Status', value: <StatusBadge status={r.status || 'new'} /> },
            {
              label: 'Status Action',
              value: (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-info"
                  onClick={() => {
                    setPipelineModal(r);
                    setNewStatus(r.status || 'new');
                  }}
                >
                  <i className="fas fa-arrows-split-up-and-left me-1" /> Advance Pipeline Stage
                </button>
              ),
            },
            { label: 'Customer Requirements', value: r.notes && <p className="ax-longtext">{r.notes}</p> },
            { label: 'Internal Staff Notes', value: r.internalNotes && <p className="ax-longtext">{r.internalNotes}</p> },
            { label: 'Submitted Date', value: date(r.createdAt) },
          ],
        }}
      />

      {/* Advance Pipeline Modal */}
      {pipelineModal && (
        <div className="merch-modal-overlay" onClick={() => setPipelineModal(null)}>
          <div className="merch-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <h4 style={{ color: 'var(--text)', fontWeight: 700, marginBottom: '1rem' }}>
              Advance Inquiry Pipeline: {pipelineModal.company} ({pipelineModal.reference})
            </h4>

            <div className="mb-3">
              <label htmlFor="pipeline-stage-select" className="form-label" style={{ color: 'var(--text-soft)' }}>
                New Pipeline Stage:
              </label>
              <select
                id="pipeline-stage-select"
                className="form-select merch-select"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                {STATUS_PIPELINE.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ').toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-3">
              <label htmlFor="pipeline-note-input" className="form-label" style={{ color: 'var(--text-soft)' }}>
                Audit Note / Reason for Update:
              </label>
              <textarea
                id="pipeline-note-input"
                rows="3"
                className="form-control merch-textarea"
                placeholder="e.g. Deposit received, supplier quote confirmed at €620..."
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
              />
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => setPipelineModal(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isUpdating}
                onClick={handleUpdateStatus}
              >
                {isUpdating ? 'Updating...' : 'Save Pipeline Stage'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
