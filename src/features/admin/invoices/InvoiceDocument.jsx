import React from 'react';
import InvoiceStatus from './InvoiceStatus';
import { money, date } from '../format';

/**
 * The invoice itself — one component, rendered both in the admin preview and
 * on the print page, so what is checked on screen is exactly what prints.
 *
 * It is deliberately a light document on white regardless of the dashboard
 * theme: an invoice is a business record that ends up on paper or in a PDF,
 * and the dark admin styling has no business being forced onto it.
 */

const COMPANY = {
  name: 'Next Vision Creators',
  tagline: 'Next-Level Media for Next-Gen Creators',
  address: 'Main GT Road, near Taxi Stand, Kamoke, District Gujranwala, Pakistan',
  phone: '0331-6996815',
  email: 'nextvisionscreators@gmail.com',
  website: 'nextvisioncreators.com',
  logo: '/images/logo.webp',
};

const METHOD_LABELS = {
  cash: 'Cash',
  bank: 'Bank transfer',
  jazzcash: 'JazzCash',
  easypaisa: 'EasyPaisa',
  card: 'Card',
  other: 'Other',
};

export default function InvoiceDocument({ invoice, company = COMPANY }) {
  if (!invoice) return null;

  const currency = invoice.currency || 'PKR';
  const items = invoice.items || [];
  const balance = Number(invoice.balance ?? (invoice.total - (invoice.amountPaid || 0)));

  return (
    <article className="inv" aria-label={`Invoice ${invoice.number}`}>

      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="inv__head">
        <div className="inv__company">
          <div className="inv__logo">
            <img src={company.logo} alt={company.name} />
          </div>
          <div>
            <h1 className="inv__company-name">{company.name}</h1>
            <p className="inv__company-tagline">{company.tagline}</p>
            <address className="inv__company-contact">
              {company.address}<br />
              {company.phone} · {company.email}<br />
              {company.website}
            </address>
          </div>
        </div>

        <div className="inv__meta">
          <p className="inv__word">INVOICE</p>
          <p className="inv__number">{invoice.number}</p>
          <dl className="inv__meta-list">
            <div><dt>Issue date</dt><dd>{date(invoice.issueDate || invoice.createdAt)}</dd></div>
            {invoice.dueDate && <div><dt>Due date</dt><dd>{date(invoice.dueDate)}</dd></div>}
          </dl>
          <InvoiceStatus status={invoice.paymentStatus} size="lg" />
        </div>
      </header>

      {/* ── Parties ────────────────────────────────────────────── */}
      <section className="inv__parties">
        <div className="inv__party">
          <h2>Bill to</h2>
          <p className="inv__party-name">{invoice.customerName}</p>
          {invoice.customerPhone && <p>{invoice.customerPhone}</p>}
          {invoice.customerEmail && <p>{invoice.customerEmail}</p>}
          {invoice.customerId && <p className="inv__muted">Customer ID: {invoice.customerId}</p>}
        </div>

        <div className="inv__party">
          <h2>Payment details</h2>
          <dl className="inv__kv">
            <div><dt>Method</dt><dd>{METHOD_LABELS[invoice.paymentMethod] || invoice.paymentMethod || '—'}</dd></div>
            <div><dt>Paid</dt><dd>{money(invoice.amountPaid, currency)}</dd></div>
            <div className={balance > 0 ? 'is-due' : undefined}>
              <dt>Balance</dt><dd>{money(balance, currency)}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ── Items ──────────────────────────────────────────────── */}
      <section className="inv__items">
        <table>
          <thead>
            <tr>
              <th scope="col" className="inv__col-desc">Description</th>
              <th scope="col" className="inv__col-num">Unit price</th>
              <th scope="col" className="inv__col-qty">Qty</th>
              <th scope="col" className="inv__col-num">Discount</th>
              <th scope="col" className="inv__col-qty">Tax</th>
              <th scope="col" className="inv__col-num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={`${it.name}-${i}`}>
                <td className="inv__col-desc">
                  <span className="inv__item-name">{it.name}</span>
                  {it.kind && it.kind !== 'custom' && <span className="inv__item-kind">{it.kind}</span>}
                </td>
                <td className="inv__col-num">{money(it.unitPrice, currency)}</td>
                <td className="inv__col-qty">{it.quantity}</td>
                <td className="inv__col-num">{it.discount ? `− ${money(it.discount, currency)}` : '—'}</td>
                <td className="inv__col-qty">{it.taxRate ? `${it.taxRate}%` : '—'}</td>
                <td className="inv__col-num inv__col-amount">{money(it.lineTotal, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* ── Totals ─────────────────────────────────────────────── */}
      <section className="inv__totals-row">
        {invoice.notes && (
          <div className="inv__notes">
            <h2>Notes</h2>
            <p>{invoice.notes}</p>
          </div>
        )}

        <div className="inv__totals">
          <div className="inv__total-line">
            <span>Subtotal</span><span>{money(invoice.subtotal, currency)}</span>
          </div>
          {Number(invoice.discount) > 0 && (
            <div className="inv__total-line">
              <span>Discount</span><span>− {money(invoice.discount, currency)}</span>
            </div>
          )}
          {Number(invoice.tax) > 0 && (
            <div className="inv__total-line">
              <span>Tax</span><span>{money(invoice.tax, currency)}</span>
            </div>
          )}
          <div className="inv__total-line inv__total-line--grand">
            <span>Total</span><span>{money(invoice.total, currency)}</span>
          </div>
          <div className="inv__total-line">
            <span>Paid</span><span>{money(invoice.amountPaid, currency)}</span>
          </div>
          <div className="inv__total-line inv__total-line--balance">
            <span>Balance due</span><span>{money(balance, currency)}</span>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="inv__foot">
        <p className="inv__thanks">Thank you for working with {company.name}.</p>
        <p className="inv__terms">
          Please quote invoice number <strong>{invoice.number}</strong> with any payment.
          {invoice.issuedBy?.name && <> Issued by {invoice.issuedBy.name}.</>}
        </p>
      </footer>
    </article>
  );
}
