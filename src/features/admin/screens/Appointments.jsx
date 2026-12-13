import React from 'react';
import CollectionManager from '../CollectionManager';
import { StatusBadge } from '../components/Controls';
import { dateTime, whatsappLink } from '../format';

/**
 * Appointments are calendar slots — a meeting or consultation at a precise
 * instant, which is why they carry `startsAt` and a timezone.
 *
 * Bookings are the other thing: a request for a *service* on a requested day,
 * submitted through the public Book Now form. A booking often becomes an
 * appointment once someone agrees a time; they are deliberately not merged,
 * because a booking can be fulfilled without ever occupying a calendar slot.
 */

const STATUSES = ['requested', 'confirmed', 'rescheduled', 'completed', 'cancelled', 'no-show'];

/** <input type="datetime-local"> wants "YYYY-MM-DDTHH:mm" with no zone. */
const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const columns = [
  {
    key: 'startsAt',
    label: 'When',
    width: '190px',
    render: (r) => (
      <div className="ax-cell-stack">
        <strong>{dateTime(r.startsAt)}</strong>
        <span>{r.timezone || ''}</span>
      </div>
    ),
  },
  {
    key: 'name',
    label: 'With',
    render: (r) => (
      <div className="ax-cell-stack">
        <strong>{r.name || '—'}</strong>
        <span>{r.email || r.phone || ''}</span>
      </div>
    ),
  },
  { key: 'purpose', label: 'Purpose', render: (r) => r.purpose || r.service || 'Consultation' },
  { key: 'status', label: 'Status', width: '130px', render: (r) => <StatusBadge status={r.status} /> },
];

export default function Appointments() {
  const fields = (editing) => [
    { key: 'name', label: 'Name', required: true },
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'phone', label: 'Phone', type: 'tel' },
    { key: 'purpose', label: 'Purpose', placeholder: 'Consultation, review call…' },
    {
      key: 'startsAt',
      label: 'Starts at',
      type: 'datetime-local',
      required: true,
      default: editing && editing !== 'new' ? toLocalInput(editing.startsAt) : '',
    },
    {
      key: 'timezone',
      label: 'Timezone',
      default: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Karachi',
    },
    { key: 'durationMinutes', label: 'Duration (minutes)', type: 'number', min: '5', default: 30 },
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      default: 'requested',
      options: STATUSES.map((s) => ({ value: s, label: s })),
    },
    { key: 'location', label: 'Location / link', span: 2, placeholder: 'Office, Google Meet link…' },
    { key: 'notes', label: 'Notes', type: 'textarea', rows: 4, span: 2 },
  ];

  return (
    <CollectionManager
      route="appointments"
      title="Appointments"
      subtitle="Scheduled calls and meetings. Bookings are service requests — they live on their own screen."
      icon="fa-calendar-day"
      singular="appointment"
      writePermission="appointments:manage"
      columns={columns}
      fields={fields}
      searchPlaceholder="Search name, email or purpose…"
      emptyHint="Schedule a meeting, or confirm a booking to turn it into one."
      filters={[{ key: 'status', label: 'Status', options: STATUSES.map((s) => ({ value: s, label: s })) }]}
      stats={(rows) => {
        const now = Date.now();
        return [
          { label: 'On this page', value: rows.length, icon: 'fa-calendar' },
          {
            label: 'Upcoming',
            value: rows.filter((r) => new Date(r.startsAt).getTime() > now && r.status !== 'cancelled').length,
            icon: 'fa-forward',
          },
          {
            label: 'Awaiting confirmation',
            value: rows.filter((r) => r.status === 'requested').length,
            icon: 'fa-clock',
          },
        ];
      }}
      detail={{
        title: (r) => `Appointment with ${r.name}`,
        rows: (r) => [
          { label: 'Starts at', value: dateTime(r.startsAt) },
          { label: 'Timezone', value: r.timezone },
          { label: 'Duration', value: r.durationMinutes ? `${r.durationMinutes} minutes` : null },
          { label: 'Name', value: r.name },
          { label: 'Email', value: r.email && <a href={`mailto:${r.email}`}>{r.email}</a> },
          { label: 'Phone', value: r.phone },
          { label: 'Purpose', value: r.purpose || r.service },
          { label: 'Location', value: r.location },
          { label: 'Status', value: <StatusBadge status={r.status} /> },
          { label: 'Notes', value: r.notes && <p className="ax-longtext">{r.notes}</p> },
          { label: 'Requested', value: dateTime(r.createdAt) },
        ],
        footer: (r) => {
          const link = whatsappLink(
            r.phone,
            `Hi ${r.name}, this is Next Vision Creators confirming our appointment on ${dateTime(r.startsAt)}.`
          );
          return link ? (
            <a className="ax-btn ax-btn--whatsapp" href={link} target="_blank" rel="noopener noreferrer">
              <i className="fab fa-whatsapp" aria-hidden="true" /> Message on WhatsApp
            </a>
          ) : null;
        },
      }}
      rowActions={(row, c) =>
        row.status === 'requested' ? (
          <button
            type="button"
            className="ax-icon-btn ax-icon-btn--ok"
            title="Confirm appointment"
            aria-label={`Confirm appointment with ${row.name}`}
            onClick={() => c.update(row.id, { status: 'confirmed' })}
          >
            <i className="fas fa-check" aria-hidden="true" />
          </button>
        ) : null
      }
    />
  );
}
