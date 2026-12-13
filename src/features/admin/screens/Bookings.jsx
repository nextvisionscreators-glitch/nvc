import React from 'react';
import CollectionManager from '../CollectionManager';
import { StatusBadge } from '../components/Controls';
import { date, dateTime, whatsappLink, truncate } from '../format';

const STATUSES = ['requested', 'confirmed', 'rescheduled', 'completed', 'cancelled', 'no-show'];

const columns = [
  { key: 'reference', label: 'Ref', width: '110px',
    render: (r) => <span className="ax-mono">{r.reference || r.id?.slice(0, 8)}</span> },
  { key: 'name', label: 'Customer',
    render: (r) => (
      <div className="ax-cell-stack">
        <strong>{r.name || '—'}</strong>
        <span>{r.phone || r.email || ''}</span>
      </div>
    ) },
  { key: 'service', label: 'Service' },
  { key: 'date', label: 'Requested for',
    render: (r) => (
      <div className="ax-cell-stack">
        <strong>{date(r.date)}</strong>
        <span>{r.preferredTime || ''}</span>
      </div>
    ) },
  { key: 'status', label: 'Status', width: '130px', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'createdAt', label: 'Received', width: '130px', render: (r) => date(r.createdAt) },
];

const fields = [
  { key: 'name', label: 'Customer name', required: true },
  { key: 'phone', label: 'Phone', type: 'tel' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'service', label: 'Service', required: true },
  { key: 'date', label: 'Date', type: 'date', required: true },
  { key: 'preferredTime', label: 'Preferred time' },
  { key: 'status', label: 'Status', type: 'select', default: 'requested',
    options: STATUSES.map((s) => ({ value: s, label: s })) },
  { key: 'assignedTo', label: 'Assigned to' },
  { key: 'notes', label: 'Notes', type: 'textarea', span: 2 },
];

export default function Bookings() {
  return (
    <CollectionManager
      route="bookings"
      title="Bookings"
      subtitle="Booking requests from the public site. Confirm, reschedule or cancel here."
      icon="fa-calendar-check"
      singular="booking"
      writePermission="bookings:manage"
      columns={columns}
      fields={fields}
      searchPlaceholder="Search by name, phone, service or reference…"
      emptyHint="Requests submitted through the Book Now form land here."
      filters={[
        { key: 'status', label: 'Status', options: STATUSES.map((s) => ({ value: s, label: s })) },
      ]}
      stats={(rows) => [
        { label: 'On this page', value: rows.length, icon: 'fa-list' },
        { label: 'Awaiting confirmation', value: rows.filter((r) => r.status === 'requested').length, icon: 'fa-clock' },
        { label: 'Confirmed', value: rows.filter((r) => r.status === 'confirmed').length, icon: 'fa-circle-check' },
      ]}
      detail={{
        title: (r) => `Booking ${r.reference || r.id?.slice(0, 8)}`,
        rows: (r) => [
          { label: 'Customer', value: r.name },
          { label: 'Phone', value: r.phone },
          { label: 'Email', value: r.email },
          { label: 'Service', value: r.service },
          { label: 'Requested date', value: date(r.date) },
          { label: 'Preferred time', value: r.preferredTime },
          { label: 'Status', value: <StatusBadge status={r.status} /> },
          { label: 'Assigned to', value: r.assignedTo },
          { label: 'Notes', value: r.notes },
          { label: 'Received', value: dateTime(r.createdAt) },
        ],
        footer: (r) => {
          const link = whatsappLink(
            r.phone,
            `Hi ${r.name}, this is Next Vision Creators about your ${r.service} booking on ${date(r.date)}.`
          );
          return link ? (
            <a className="ax-btn ax-btn--whatsapp" href={link} target="_blank" rel="noopener noreferrer">
              <i className="fab fa-whatsapp" aria-hidden="true" /> Message on WhatsApp
            </a>
          ) : null;
        },
      }}
      rowActions={(row, c) => (
        <>
          {row.status === 'requested' && (
            <button type="button" className="ax-icon-btn ax-icon-btn--ok"
                    title="Confirm booking" aria-label={`Confirm booking ${row.reference || row.id}`}
                    onClick={() => c.update(row.id, { status: 'confirmed' })}>
              <i className="fas fa-check" aria-hidden="true" />
            </button>
          )}
          {whatsappLink(row.phone) && (
            <a className="ax-icon-btn ax-icon-btn--whatsapp"
               href={whatsappLink(row.phone, `Hi ${row.name}, this is Next Vision Creators about your ${truncate(row.service, 40)} booking.`)}
               target="_blank" rel="noopener noreferrer"
               title="WhatsApp customer" aria-label={`WhatsApp ${row.name}`}>
              <i className="fab fa-whatsapp" aria-hidden="true" />
            </a>
          )}
        </>
      )}
    />
  );
}
