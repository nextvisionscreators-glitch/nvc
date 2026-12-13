import React from 'react';
import CollectionManager from '../CollectionManager';
import { StatusBadge } from '../components/Controls';
import { useLookup } from '../hooks/useCollection';
import { hasPermission } from '../../../lib/api';
import { money, date, whatsappLink } from '../format';

const STATUS = ['active', 'prospect', 'inactive'];

const fields = [
  { key: 'name', label: 'Customer name', required: true },
  { key: 'company', label: 'Company' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'phone', label: 'Phone', type: 'tel' },
  {
    key: 'status',
    label: 'Status',
    type: 'select',
    default: 'active',
    options: STATUS.map((v) => ({ value: v, label: v })),
  },
  { key: 'city', label: 'City' },
  { key: 'address', label: 'Address', span: 2 },
  { key: 'notes', label: 'Notes', type: 'textarea', rows: 4, span: 2 },
];

const columns = [
  {
    key: 'name',
    label: 'Customer',
    render: (r) => (
      <div className="ax-cell-stack">
        <strong>{r.name || '—'}</strong>
        <span>{r.company || r.email || ''}</span>
      </div>
    ),
  },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone', width: '150px' },
  { key: 'city', label: 'City', width: '130px' },
  { key: 'status', label: 'Status', width: '120px', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'createdAt', label: 'Added', width: '130px', render: (r) => date(r.createdAt) },
];

/** Matches a customer to their bookings/invoices by email first, then name. */
const belongsTo = (customer) => (record) => {
  const email = String(customer.email || '').toLowerCase();
  const name = String(customer.name || '').toLowerCase();
  if (email && String(record.email || '').toLowerCase() === email) return true;
  if (email && String(record.customerEmail || '').toLowerCase() === email) return true;
  if (!name) return false;
  return String(record.name || record.customerName || '').toLowerCase() === name;
};

export default function Customers() {
  const canSeeBookings = hasPermission('bookings:manage');
  const canSeeInvoices = hasPermission('invoices:view');
  const bookings = useLookup('bookings', { enabled: canSeeBookings });
  const invoices = useLookup('invoices', { enabled: canSeeInvoices });

  return (
    <CollectionManager
      route="customers"
      title="Customers"
      subtitle="The customer directory. Invoices and bookings link back to these records."
      icon="fa-user-group"
      singular="customer"
      writePermission="customers:manage"
      columns={columns}
      fields={fields}
      searchPlaceholder="Search name, company, email or phone…"
      emptyHint="Add customers here so invoices can pick them instead of retyping details."
      filters={[{ key: 'status', label: 'Status', options: STATUS.map((v) => ({ value: v, label: v })) }]}
      detail={{
        title: (r) => r.name || 'Customer',
        rows: (r) => {
          const mine = belongsTo(r);
          const theirBookings = bookings.filter(mine);
          const theirInvoices = invoices.filter(mine);
          const outstanding = theirInvoices.reduce(
            (sum, i) => sum + (Number(i.balance) || 0),
            0
          );

          const rows = [
            { label: 'Company', value: r.company },
            { label: 'Email', value: r.email && <a href={`mailto:${r.email}`}>{r.email}</a> },
            { label: 'Phone', value: r.phone },
            { label: 'City', value: r.city },
            { label: 'Address', value: r.address },
            { label: 'Status', value: <StatusBadge status={r.status} /> },
            { label: 'Notes', value: r.notes && <p className="ax-longtext">{r.notes}</p> },
            { label: 'Added', value: date(r.createdAt) },
          ];

          if (canSeeBookings) {
            rows.push({
              label: `Bookings (${theirBookings.length})`,
              value: theirBookings.length
                ? (
                  <ul className="ax-inline-list">
                    {theirBookings.slice(0, 6).map((b) => (
                      <li key={b.id}>{date(b.date)} — {b.service} <StatusBadge status={b.status} /></li>
                    ))}
                  </ul>
                )
                : 'No bookings recorded.',
            });
          }

          if (canSeeInvoices) {
            rows.push({
              label: `Invoices (${theirInvoices.length})`,
              value: theirInvoices.length
                ? (
                  <ul className="ax-inline-list">
                    {theirInvoices.slice(0, 6).map((i) => (
                      <li key={i.id}>
                        {i.number || i.id} — {money(i.total, i.currency)} <StatusBadge status={i.paymentStatus} />
                      </li>
                    ))}
                  </ul>
                )
                : 'No invoices yet.',
            });
            if (outstanding > 0) {
              rows.push({ label: 'Outstanding', value: <strong>{money(outstanding)}</strong> });
            }
          }

          return rows;
        },
        footer: (r) => {
          const link = whatsappLink(r.phone, `Hi ${r.name}, this is Next Vision Creators.`);
          return link ? (
            <a className="ax-btn ax-btn--whatsapp" href={link} target="_blank" rel="noopener noreferrer">
              <i className="fab fa-whatsapp" aria-hidden="true" /> Message on WhatsApp
            </a>
          ) : null;
        },
      }}
    />
  );
}
