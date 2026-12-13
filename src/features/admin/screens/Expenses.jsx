import React from 'react';
import CollectionManager from '../CollectionManager';
import { money, toNumber, date } from '../format';

const CATEGORIES = [
  'Salaries', 'Software & subscriptions', 'Equipment', 'Marketing & ads',
  'Office & utilities', 'Travel', 'Contractors', 'Taxes & fees', 'Other',
];

const fields = [
  {
    key: 'category',
    label: 'Category',
    type: 'select',
    required: true,
    options: CATEGORIES.map((c) => ({ value: c, label: c })),
  },
  { key: 'date', label: 'Date', type: 'date', required: true, default: new Date().toISOString().split('T')[0] },
  { key: 'amount', label: 'Amount', type: 'number', step: '0.01', min: '0', required: true },
  {
    key: 'currency',
    label: 'Currency',
    type: 'select',
    default: 'PKR',
    options: [{ value: 'PKR', label: 'PKR' }, { value: 'USD', label: 'USD' }, { value: 'AED', label: 'AED' }],
  },
  { key: 'vendor', label: 'Paid to' },
  {
    key: 'method',
    label: 'Method',
    type: 'select',
    options: ['Cash', 'Bank transfer', 'JazzCash', 'EasyPaisa', 'Card'].map((m) => ({ value: m, label: m })),
  },
  { key: 'description', label: 'Description', type: 'textarea', rows: 3, span: 2 },
];

const columns = [
  { key: 'date', label: 'Date', width: '130px', render: (r) => date(r.date) },
  { key: 'category', label: 'Category' },
  { key: 'description', label: 'Description', render: (r) => r.description || '—' },
  { key: 'vendor', label: 'Paid to', width: '150px', render: (r) => r.vendor || '—' },
  {
    key: 'amount',
    label: 'Amount',
    width: '160px',
    render: (r) => <span className="ax-num ax-num--strong">{money(r.amount, r.currency || 'PKR')}</span>,
  },
];

export default function Expenses() {
  return (
    <CollectionManager
      route="expenses"
      title="Expenses"
      subtitle="Company spending. These totals feed the finance summary."
      icon="fa-receipt"
      singular="expense"
      writePermission="expenses:manage"
      columns={columns}
      fields={fields}
      perPage={50}
      searchPlaceholder="Search category, vendor or description…"
      emptyHint="Recording expenses here is what makes the profit figure on the dashboard real."
      filters={[
        { key: 'category', label: 'Category', options: CATEGORIES.map((c) => ({ value: c, label: c })) },
      ]}
      stats={(rows, meta) => {
        const total = rows.reduce((s, r) => s + toNumber(r.amount), 0);
        const thisMonth = rows
          .filter((r) => String(r.date || '').slice(0, 7) === new Date().toISOString().slice(0, 7))
          .reduce((s, r) => s + toNumber(r.amount), 0);
        return [
          { label: 'Entries (all pages)', value: meta.total, icon: 'fa-list' },
          { label: 'Total on this page', value: money(total), icon: 'fa-coins' },
          { label: 'This month (page)', value: money(thisMonth), icon: 'fa-calendar' },
        ];
      }}
      detail={{
        title: (r) => `${r.category || 'Expense'} — ${money(r.amount, r.currency || 'PKR')}`,
        rows: (r) => [
          { label: 'Amount', value: <strong>{money(r.amount, r.currency || 'PKR')}</strong> },
          { label: 'Category', value: r.category },
          { label: 'Date', value: date(r.date) },
          { label: 'Paid to', value: r.vendor },
          { label: 'Method', value: r.method },
          { label: 'Description', value: r.description && <p className="ax-longtext">{r.description}</p> },
          { label: 'Recorded', value: date(r.createdAt) },
        ],
      }}
    />
  );
}
