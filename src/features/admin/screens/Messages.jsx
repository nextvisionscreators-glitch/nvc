import React from 'react';
import CollectionManager from '../CollectionManager';
import { StatusBadge } from '../components/Controls';
import { dateTime, relative, truncate, whatsappLink } from '../format';

const STATUSES = ['new', 'read', 'replied', 'archived'];

const columns = [
  {
    key: 'name',
    label: 'From',
    render: (r) => (
      <div className={`ax-cell-stack${r.status === 'new' ? ' is-unread' : ''}`}>
        <strong>{r.name || '—'}</strong>
        <span>{r.email}</span>
      </div>
    ),
  },
  { key: 'service', label: 'Subject', render: (r) => r.service || 'General enquiry' },
  {
    key: 'message',
    label: 'Message',
    render: (r) => <span className="ax-preview">{truncate(r.message, 90)}</span>,
  },
  { key: 'status', label: 'Status', width: '120px', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'createdAt', label: 'Received', width: '130px', render: (r) => relative(r.createdAt) },
];

const fields = [
  { key: 'name', label: 'Name', required: true },
  { key: 'email', label: 'Email', type: 'email', required: true },
  { key: 'phone', label: 'Phone', type: 'tel' },
  { key: 'service', label: 'Subject' },
  {
    key: 'status',
    label: 'Status',
    type: 'select',
    default: 'new',
    options: STATUSES.map((s) => ({ value: s, label: s })),
  },
  { key: 'internalNote', label: 'Internal note' },
  { key: 'message', label: 'Message', type: 'textarea', rows: 6, span: 2, required: true },
];

export default function Messages() {
  return (
    <CollectionManager
      route="contact-messages"
      title="Messages"
      subtitle="Enquiries from the contact form."
      icon="fa-envelope"
      singular="message"
      writePermission="messages:manage"
      columns={columns}
      fields={fields}
      canCreate={false}
      searchPlaceholder="Search sender, subject or message text…"
      emptyHint="Messages sent through the contact form arrive here."
      filters={[{ key: 'status', label: 'Status', options: STATUSES.map((s) => ({ value: s, label: s })) }]}
      stats={(rows) => [
        { label: 'On this page', value: rows.length, icon: 'fa-inbox' },
        { label: 'Unread', value: rows.filter((r) => r.status === 'new').length, icon: 'fa-envelope' },
        { label: 'Archived', value: rows.filter((r) => r.status === 'archived').length, icon: 'fa-box-archive' },
      ]}
      detail={{
        title: (r) => `Message from ${r.name}`,
        rows: (r) => [
          { label: 'Name', value: r.name },
          { label: 'Email', value: <a href={`mailto:${r.email}`}>{r.email}</a> },
          { label: 'Phone', value: r.phone },
          { label: 'Subject', value: r.service || 'General enquiry' },
          { label: 'Status', value: <StatusBadge status={r.status} /> },
          { label: 'Received', value: dateTime(r.createdAt) },
          { label: 'Internal note', value: r.internalNote },
          { label: 'Message', value: <p className="ax-longtext">{r.message}</p> },
        ],
        footer: (r, c, close) => {
          const subject = encodeURIComponent(`Re: ${r.service || 'Your enquiry'}`);
          const wa = whatsappLink(r.phone, `Hi ${r.name}, this is Next Vision Creators replying to your enquiry.`);
          return (
            <div className="ax-detail-actions">
              <a className="ax-btn ax-btn--ghost" href={`mailto:${r.email}?subject=${subject}`}>
                <i className="fas fa-reply" aria-hidden="true" /> Reply by email
              </a>
              {wa && (
                <a className="ax-btn ax-btn--whatsapp" href={wa} target="_blank" rel="noopener noreferrer">
                  <i className="fab fa-whatsapp" aria-hidden="true" /> WhatsApp
                </a>
              )}
              {r.status !== 'archived' && (
                <button
                  type="button"
                  className="ax-btn ax-btn--ghost"
                  onClick={async () => { await c.update(r.id, { status: 'archived' }); close(); }}
                >
                  <i className="fas fa-box-archive" aria-hidden="true" /> Archive
                </button>
              )}
            </div>
          );
        },
      }}
      rowActions={(row, c) =>
        row.status === 'new' ? (
          <button
            type="button"
            className="ax-icon-btn ax-icon-btn--ok"
            title="Mark as read"
            aria-label={`Mark message from ${row.name} as read`}
            onClick={() => c.update(row.id, { status: 'read', readAt: new Date().toISOString() })}
          >
            <i className="fas fa-envelope-open" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            className="ax-icon-btn"
            title="Mark as unread"
            aria-label={`Mark message from ${row.name} as unread`}
            onClick={() => c.update(row.id, { status: 'new', readAt: null })}
          >
            <i className="fas fa-envelope" aria-hidden="true" />
          </button>
        )
      }
    />
  );
}
