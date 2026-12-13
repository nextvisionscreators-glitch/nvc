import React from 'react';
import CollectionManager from '../CollectionManager';
import { StatusBadge } from '../components/Controls';
import { dateTime, relative, truncate, whatsappLink } from '../format';

const STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];

const columns = [
  {
    key: 'name',
    label: 'Lead',
    render: (r) => (
      <div className="ax-cell-stack">
        <strong>{r.name || '—'}</strong>
        <span>{r.email}</span>
      </div>
    ),
  },
  { key: 'projectType', label: 'Project' },
  { key: 'budgetRange', label: 'Budget', width: '140px' },
  { key: 'timeline', label: 'Timeline', width: '130px' },
  { key: 'status', label: 'Status', width: '120px', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'createdAt', label: 'Received', width: '130px', render: (r) => relative(r.createdAt) },
];

const fields = [
  { key: 'name', label: 'Name', required: true },
  { key: 'email', label: 'Email', type: 'email', required: true },
  { key: 'phone', label: 'Phone', type: 'tel' },
  { key: 'projectType', label: 'Project type' },
  { key: 'budgetRange', label: 'Budget range' },
  { key: 'timeline', label: 'Timeline' },
  {
    key: 'status',
    label: 'Status',
    type: 'select',
    default: 'new',
    options: STATUSES.map((s) => ({ value: s, label: s })),
  },
  { key: 'followUpAt', label: 'Follow up on', type: 'date' },
  { key: 'owner', label: 'Owner' },
  { key: 'message', label: 'Brief', type: 'textarea', rows: 4, span: 2 },
  { key: 'notes', label: 'Internal notes', type: 'textarea', rows: 4, span: 2 },
];

export default function Leads() {
  return (
    <CollectionManager
      route="leads"
      title="Estimate leads"
      subtitle="Project requests submitted through the estimate form."
      icon="fa-bullseye"
      singular="lead"
      writePermission="leads:manage"
      columns={columns}
      fields={fields}
      searchPlaceholder="Search name, email, project type or brief…"
      emptyHint="Submissions from the Estimate page arrive here."
      filters={[{ key: 'status', label: 'Status', options: STATUSES.map((s) => ({ value: s, label: s })) }]}
      stats={(rows) => [
        { label: 'On this page', value: rows.length, icon: 'fa-list' },
        { label: 'New', value: rows.filter((r) => r.status === 'new').length, icon: 'fa-star' },
        { label: 'Won', value: rows.filter((r) => r.status === 'won').length, icon: 'fa-trophy' },
      ]}
      detail={{
        title: (r) => `Lead — ${r.name}`,
        rows: (r) => [
          { label: 'Name', value: r.name },
          { label: 'Email', value: <a href={`mailto:${r.email}`}>{r.email}</a> },
          { label: 'Phone', value: r.phone },
          { label: 'Project type', value: r.projectType },
          { label: 'Budget', value: r.budgetRange },
          { label: 'Timeline', value: r.timeline },
          { label: 'Status', value: <StatusBadge status={r.status} /> },
          { label: 'Follow up on', value: r.followUpAt },
          { label: 'Owner', value: r.owner },
          { label: 'Brief', value: r.message && <p className="ax-longtext">{r.message}</p> },
          { label: 'Internal notes', value: r.notes && <p className="ax-longtext">{r.notes}</p> },
          { label: 'Received', value: dateTime(r.createdAt) },
        ],
        footer: (r) => {
          const link = whatsappLink(
            r.phone,
            `Hi ${r.name}, this is Next Vision Creators following up on your ${truncate(r.projectType, 40)} request.`
          );
          return link ? (
            <a className="ax-btn ax-btn--whatsapp" href={link} target="_blank" rel="noopener noreferrer">
              <i className="fab fa-whatsapp" aria-hidden="true" /> Follow up on WhatsApp
            </a>
          ) : null;
        },
      }}
      rowActions={(row, c) =>
        row.status === 'new' ? (
          <button
            type="button"
            className="ax-icon-btn ax-icon-btn--ok"
            title="Mark as contacted"
            aria-label={`Mark ${row.name} as contacted`}
            onClick={() => c.update(row.id, { status: 'contacted' })}
          >
            <i className="fas fa-phone" aria-hidden="true" />
          </button>
        ) : null
      }
    />
  );
}
