import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../../lib/api';
import { Modal } from '../components/Modal';
import InvoiceStatus from './InvoiceStatus';
import { money, toNumber } from '../format';

/**
 * Create or edit an invoice.
 *
 * The arithmetic here is a *preview*. The server recomputes every figure from
 * the line items on save and stores its own answer, so a tampered total is
 * simply discarded. The preview exists so the person typing can see the
 * balance change as they work, not because the client is trusted.
 */

const METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank transfer' },
  { value: 'jazzcash', label: 'JazzCash' },
  { value: 'easypaisa', label: 'EasyPaisa' },
  { value: 'card', label: 'Card' },
  { value: 'other', label: 'Other' },
];

const emptyItem = () => ({
  name: '', kind: 'custom', unitPrice: '', quantity: 1, discount: 0, taxRate: 0,
});

const today = () => new Date().toISOString().split('T')[0];

/** Mirrors the server's computeTotals exactly. Kept in sync deliberately. */
function preview(items) {
  let subtotal = 0, discount = 0, tax = 0;
  const lines = items.map((it) => {
    const gross = toNumber(it.unitPrice) * (Number(it.quantity) || 0);
    const lineDiscount = Math.min(toNumber(it.discount), gross);
    const net = gross - lineDiscount;
    const lineTax = (net * (Number(it.taxRate) || 0)) / 100;
    subtotal += gross; discount += lineDiscount; tax += lineTax;
    return Number((net + lineTax).toFixed(2));
  });
  return {
    lines,
    subtotal: Number(subtotal.toFixed(2)),
    discount: Number(discount.toFixed(2)),
    tax: Number(tax.toFixed(2)),
    total: Number((subtotal - discount + tax).toFixed(2)),
  };
}

export default function InvoiceEditor({ invoice, customers = [], onClose, onSaved }) {
  const isNew = !invoice?.id;

  const [form, setForm] = useState(() => ({
    customerId: invoice?.customerId || '',
    customerName: invoice?.customerName || '',
    customerEmail: invoice?.customerEmail || '',
    customerPhone: invoice?.customerPhone || '',
    currency: invoice?.currency || 'PKR',
    paymentMethod: invoice?.paymentMethod || 'cash',
    amountPaid: invoice?.amountPaid ?? 0,
    notes: invoice?.notes || '',
    issueDate: invoice?.issueDate || today(),
    dueDate: invoice?.dueDate || '',
  }));
  const [items, setItems] = useState(() =>
    invoice?.items?.length ? invoice.items.map((i) => ({ ...i })) : [emptyItem()]
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const totals = useMemo(() => preview(items), [items]);
  const paid = toNumber(form.amountPaid);
  const balance = Number((totals.total - paid).toFixed(2));
  const status = paid <= 0 ? 'unpaid' : paid >= totals.total ? 'paid' : 'partial';

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setFieldErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  const setItem = (index, key, value) => {
    setItems((list) => list.map((it, i) => (i === index ? { ...it, [key]: value } : it)));
  };

  const pickCustomer = (id) => {
    const c = customers.find((x) => String(x.id) === String(id));
    if (!c) { set('customerId', ''); return; }
    setForm((f) => ({
      ...f,
      customerId: c.id,
      customerName: c.name || f.customerName,
      customerEmail: c.email || '',
      customerPhone: c.phone || '',
    }));
  };

  const validate = () => {
    const errs = {};
    if (!form.customerName.trim()) errs.customerName = 'A customer name is required.';
    if (!items.length) errs.items = 'Add at least one item.';
    items.forEach((it, i) => {
      if (!String(it.name).trim()) errs[`item-${i}-name`] = 'Describe this item.';
      if (toNumber(it.unitPrice) < 0) errs[`item-${i}-price`] = 'Price cannot be negative.';
      if ((Number(it.quantity) || 0) < 1) errs[`item-${i}-qty`] = 'Quantity must be at least 1.';
    });
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setError(null);

    const body = {
      ...form,
      amountPaid: paid,
      paymentStatus: status,
      items: items.map((it) => ({
        name: String(it.name).trim(),
        kind: it.kind || 'custom',
        refId: it.refId || '',
        unitPrice: toNumber(it.unitPrice),
        quantity: Number(it.quantity) || 1,
        discount: toNumber(it.discount),
        taxRate: Number(it.taxRate) || 0,
      })),
    };

    try {
      if (isNew) await api.post('/api/v1/admin/invoices', body);
      else await api.put(`/api/v1/admin/invoices/${invoice.id}`, body);
      onSaved();
    } catch (err) {
      setError(err.message || 'Could not save the invoice.');
      if (err.fields) setFieldErrors(err.fields);
    } finally {
      setBusy(false);
    }
  };

  // Escape inside a nested input should not close the dialog mid-typing; the
  // Modal already handles Escape, and that is the intended behaviour here.
  useEffect(() => { setError(null); }, [items.length]);

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? (invoice?.__duplicate ? 'Duplicate invoice' : 'New invoice') : `Edit ${invoice.number}`}
      size="xl"
      footer={
        <>
          <div className="ax-editor-total">
            <span>Balance due</span>
            <strong>{money(balance, form.currency)}</strong>
          </div>
          <button type="button" className="ax-btn ax-btn--ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="inv-form" className="ax-btn ax-btn--primary" disabled={busy}>
            {busy ? 'Saving…' : isNew ? 'Create invoice' : 'Save changes'}
          </button>
        </>
      }
    >
      <form id="inv-form" onSubmit={submit} noValidate className="inv-editor">
        {error && <div className="ax-form-error" role="alert">{error}</div>}

        {!isNew && (
          <p className="inv-editor__locked">
            <i className="fas fa-lock" aria-hidden="true" /> Invoice number <strong>{invoice.number}</strong> is
            fixed — renumbering an issued invoice would break the audit trail.
          </p>
        )}

        {/* ── Customer ── */}
        <fieldset className="inv-editor__group">
          <legend>Customer</legend>
          <div className="ax-form-grid">
            {customers.length > 0 && (
              <div className="ax-field ax-field--wide">
                <label htmlFor="inv-cust">Pick an existing customer</label>
                <select id="inv-cust" value={form.customerId} onChange={(e) => pickCustomer(e.target.value)}>
                  <option value="">Type the details manually…</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}{c.company ? ` — ${c.company}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="ax-field">
              <label htmlFor="inv-name">Customer name <span className="ax-field__req">*</span></label>
              <input id="inv-name" value={form.customerName} data-autofocus
                     onChange={(e) => set('customerName', e.target.value)}
                     aria-invalid={fieldErrors.customerName ? 'true' : undefined} />
              {fieldErrors.customerName && <p className="ax-field__error" role="alert">{fieldErrors.customerName}</p>}
            </div>
            <div className="ax-field">
              <label htmlFor="inv-phone">Phone</label>
              <input id="inv-phone" type="tel" value={form.customerPhone}
                     onChange={(e) => set('customerPhone', e.target.value)} />
            </div>
            <div className="ax-field">
              <label htmlFor="inv-email">Email</label>
              <input id="inv-email" type="email" value={form.customerEmail}
                     onChange={(e) => set('customerEmail', e.target.value)} />
            </div>
          </div>
        </fieldset>

        {/* ── Invoice info ── */}
        <fieldset className="inv-editor__group">
          <legend>Invoice information</legend>
          <div className="ax-form-grid">
            <div className="ax-field">
              <label htmlFor="inv-issue">Issue date</label>
              <input id="inv-issue" type="date" value={form.issueDate}
                     onChange={(e) => set('issueDate', e.target.value)} />
            </div>
            <div className="ax-field">
              <label htmlFor="inv-due">Due date</label>
              <input id="inv-due" type="date" value={form.dueDate}
                     onChange={(e) => set('dueDate', e.target.value)} />
            </div>
            <div className="ax-field">
              <label htmlFor="inv-currency">Currency</label>
              <select id="inv-currency" value={form.currency} onChange={(e) => set('currency', e.target.value)}>
                <option value="PKR">PKR</option>
                <option value="USD">USD</option>
                <option value="AED">AED</option>
              </select>
            </div>
          </div>
        </fieldset>

        {/* ── Items ── */}
        <fieldset className="inv-editor__group">
          <legend>Invoice items</legend>

          <div className="inv-items">
            <div className="inv-items__head" aria-hidden="true">
              <span>Description</span>
              <span>Unit price</span>
              <span>Qty</span>
              <span>Discount</span>
              <span>Tax %</span>
              <span>Amount</span>
              <span />
            </div>

            {items.map((it, i) => (
              <div className="inv-items__row" key={i}>
                <label className="inv-items__cell inv-items__cell--desc">
                  <span className="inv-items__label">Description</span>
                  <input
                    value={it.name}
                    onChange={(e) => setItem(i, 'name', e.target.value)}
                    placeholder="What is being charged for"
                    aria-label={`Item ${i + 1} description`}
                    aria-invalid={fieldErrors[`item-${i}-name`] ? 'true' : undefined}
                  />
                </label>
                <label className="inv-items__cell">
                  <span className="inv-items__label">Unit price</span>
                  <input type="number" step="0.01" min="0" value={it.unitPrice}
                         onChange={(e) => setItem(i, 'unitPrice', e.target.value)}
                         aria-label={`Item ${i + 1} unit price`} />
                </label>
                <label className="inv-items__cell">
                  <span className="inv-items__label">Qty</span>
                  <input type="number" min="1" step="1" value={it.quantity}
                         onChange={(e) => setItem(i, 'quantity', e.target.value)}
                         aria-label={`Item ${i + 1} quantity`} />
                </label>
                <label className="inv-items__cell">
                  <span className="inv-items__label">Discount</span>
                  <input type="number" step="0.01" min="0" value={it.discount}
                         onChange={(e) => setItem(i, 'discount', e.target.value)}
                         aria-label={`Item ${i + 1} discount`} />
                </label>
                <label className="inv-items__cell">
                  <span className="inv-items__label">Tax %</span>
                  <input type="number" step="0.01" min="0" max="100" value={it.taxRate}
                         onChange={(e) => setItem(i, 'taxRate', e.target.value)}
                         aria-label={`Item ${i + 1} tax rate`} />
                </label>
                <div className="inv-items__cell inv-items__cell--amount">
                  <span className="inv-items__label">Amount</span>
                  <output>{money(totals.lines[i] ?? 0, form.currency)}</output>
                </div>
                <div className="inv-items__cell inv-items__cell--remove">
                  <button
                    type="button"
                    className="ax-icon-btn ax-icon-btn--danger"
                    onClick={() => setItems((l) => (l.length > 1 ? l.filter((_, x) => x !== i) : l))}
                    disabled={items.length === 1}
                    title={items.length === 1 ? 'An invoice needs at least one item' : 'Remove item'}
                    aria-label={`Remove item ${i + 1}`}
                  >
                    <i className="fas fa-trash" aria-hidden="true" />
                  </button>
                </div>
                {fieldErrors[`item-${i}-name`] && (
                  <p className="ax-field__error inv-items__error" role="alert">{fieldErrors[`item-${i}-name`]}</p>
                )}
              </div>
            ))}
          </div>

          <button type="button" className="ax-btn ax-btn--ghost inv-items__add"
                  onClick={() => setItems((l) => [...l, emptyItem()])}>
            <i className="fas fa-plus" aria-hidden="true" /> Add item
          </button>
        </fieldset>

        {/* ── Payment + totals ── */}
        <div className="inv-editor__split">
          <fieldset className="inv-editor__group">
            <legend>Payment</legend>
            <div className="ax-form-grid">
              <div className="ax-field">
                <label htmlFor="inv-paid">Amount paid</label>
                <input id="inv-paid" type="number" step="0.01" min="0" value={form.amountPaid}
                       onChange={(e) => set('amountPaid', e.target.value)} />
              </div>
              <div className="ax-field">
                <label htmlFor="inv-method">Method</label>
                <select id="inv-method" value={form.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value)}>
                  {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div className="ax-field ax-field--wide">
                <label htmlFor="inv-notes">Notes</label>
                <textarea id="inv-notes" rows={3} value={form.notes}
                          onChange={(e) => set('notes', e.target.value)}
                          placeholder="Payment terms, delivery notes, anything the customer should see." />
              </div>
            </div>
          </fieldset>

          <div className="inv-editor__totals">
            <h3>Totals <span>calculated on save by the server</span></h3>
            <div className="inv-total-line"><span>Subtotal</span><span>{money(totals.subtotal, form.currency)}</span></div>
            <div className="inv-total-line"><span>Discount</span><span>− {money(totals.discount, form.currency)}</span></div>
            <div className="inv-total-line"><span>Tax</span><span>{money(totals.tax, form.currency)}</span></div>
            <div className="inv-total-line inv-total-line--grand"><span>Total</span><span>{money(totals.total, form.currency)}</span></div>
            <div className="inv-total-line"><span>Paid</span><span>{money(paid, form.currency)}</span></div>
            <div className="inv-total-line inv-total-line--balance"><span>Balance due</span><span>{money(balance, form.currency)}</span></div>
            <div className="inv-editor__status"><InvoiceStatus status={status} /></div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
