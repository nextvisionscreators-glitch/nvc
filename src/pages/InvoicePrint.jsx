import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';
import InvoiceDocument from '../features/admin/invoices/InvoiceDocument';

/**
 * The printable invoice at /invoice/:id/print.
 *
 * On screen it shows a real A4 sheet at a readable size; printing lays the
 * same markup onto an actual A4 page with 15mm margins. The document itself
 * lives in InvoiceDocument so the admin preview and the paper cannot drift.
 */
export default function InvoicePrint() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    api.get(`/api/v1/admin/invoices/${encodeURIComponent(id)}`)
      .then((data) => { if (alive) setInvoice(data); })
      .catch((err) => { if (alive) setError(err); });
    return () => { alive = false; };
  }, [id]);

  useEffect(() => {
    if (!invoice) return undefined;
    document.title = `${invoice.number} — Next Vision Creators`;
    // Let the sheet paint before the print dialog measures it.
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [invoice]);

  if (error) {
    return (
      <div className="print-shell">
        <div className="print-message">
          <h1>Invoice unavailable</h1>
          <p>{error.status === 401 || error.status === 403
            ? 'Sign in to the admin panel to view this invoice.'
            : error.message}</p>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="print-shell">
        <div className="print-message"><p>Loading invoice…</p></div>
      </div>
    );
  }

  return (
    <div className="print-shell">
      <div className="print-toolbar no-print">
        <button type="button" onClick={() => window.print()}>
          <i className="fas fa-print" aria-hidden="true" /> Print
        </button>
        <button type="button" onClick={() => window.close()}>Close</button>
        <span className="print-toolbar__hint">
          Choose &ldquo;Save as PDF&rdquo; in the print dialog to keep a copy.
        </span>
      </div>

      <div className="print-sheet">
        <InvoiceDocument invoice={invoice} />
      </div>
    </div>
  );
}
