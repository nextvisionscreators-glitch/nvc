import React from 'react';

/**
 * One status pill for invoices, used in the list, the editor preview, the
 * payment dialog and the printed document — so "partial" can never appear as
 * three different words in three places.
 */
const LABELS = {
  paid: { text: 'PAID', tone: 'paid' },
  partial: { text: 'PARTIALLY PAID', tone: 'partial' },
  unpaid: { text: 'UNPAID', tone: 'unpaid' },
  cancelled: { text: 'CANCELLED', tone: 'cancelled' },
};

export default function InvoiceStatus({ status, size = 'md' }) {
  const key = String(status || 'unpaid').toLowerCase();
  const { text, tone } = LABELS[key] || { text: key.toUpperCase(), tone: 'unpaid' };
  return <span className={`inv-status inv-status--${tone} inv-status--${size}`}>{text}</span>;
}
