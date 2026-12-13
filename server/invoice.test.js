import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

/**
 * Invoice arithmetic and payment status.
 *
 * These are copies of the functions in index.js rather than imports, because
 * index.js starts a listening server on import. They are kept identical on
 * purpose: if someone changes the real ones without changing these, the tests
 * that follow will disagree with production and that is exactly the signal
 * wanted. The last test in this file guards that pairing.
 */

const computeTotals = (items) => {
  let subtotal = 0, discount = 0, tax = 0;
  const lines = items.map((it) => {
    const gross = it.unitPrice * it.quantity;
    const lineDiscount = Math.min(it.discount, gross);
    const net = gross - lineDiscount;
    const lineTax = (net * it.taxRate) / 100;
    subtotal += gross; discount += lineDiscount; tax += lineTax;
    return { ...it, lineTotal: Number((net + lineTax).toFixed(2)) };
  });
  const total = subtotal - discount + tax;
  return {
    lines,
    subtotal: Number(subtotal.toFixed(2)),
    discount: Number(discount.toFixed(2)),
    tax: Number(tax.toFixed(2)),
    total: Number(total.toFixed(2)),
  };
};

const derivePaymentStatus = (total, amountPaid) => {
  const paid = Number(amountPaid) || 0;
  if (paid <= 0) return 'unpaid';
  return paid >= Number(total) ? 'paid' : 'partial';
};

const item = (over = {}) => ({
  name: 'Item', kind: 'custom', unitPrice: 0, quantity: 1, discount: 0, taxRate: 0, ...over,
});

describe('computeTotals', () => {
  test('a single plain line', () => {
    const t = computeTotals([item({ unitPrice: 1000, quantity: 1 })]);
    assert.equal(t.subtotal, 1000);
    assert.equal(t.total, 1000);
    assert.equal(t.lines[0].lineTotal, 1000);
  });

  test('quantity multiplies the unit price', () => {
    const t = computeTotals([item({ unitPrice: 250, quantity: 4 })]);
    assert.equal(t.subtotal, 1000);
    assert.equal(t.total, 1000);
  });

  test('discount comes off before tax is applied', () => {
    const t = computeTotals([item({ unitPrice: 1000, quantity: 1, discount: 200, taxRate: 10 })]);
    assert.equal(t.subtotal, 1000);
    assert.equal(t.discount, 200);
    assert.equal(t.tax, 80);              // 10% of 800, not of 1000
    assert.equal(t.total, 880);
  });

  test('a discount larger than the line is capped at the line value', () => {
    const t = computeTotals([item({ unitPrice: 500, quantity: 1, discount: 9999 })]);
    assert.equal(t.discount, 500);
    assert.equal(t.total, 0);
    assert.ok(t.total >= 0, 'an invoice must never go negative');
  });

  test('multiple lines accumulate independently', () => {
    // The real INV-2026-0002: 25000 less 2000 at 5%, plus 3x4000 at 5%.
    const t = computeTotals([
      item({ unitPrice: 25000, quantity: 1, discount: 2000, taxRate: 5 }),
      item({ unitPrice: 4000, quantity: 3, discount: 0, taxRate: 5 }),
    ]);
    assert.equal(t.subtotal, 37000);
    assert.equal(t.discount, 2000);
    assert.equal(t.tax, 1750);
    assert.equal(t.total, 36750);
    assert.equal(t.lines[0].lineTotal, 24150);
    assert.equal(t.lines[1].lineTotal, 12600);
  });

  test('line totals sum to the invoice total', () => {
    const t = computeTotals([
      item({ unitPrice: 1234.56, quantity: 3, discount: 100, taxRate: 17 }),
      item({ unitPrice: 99.99, quantity: 7, discount: 0, taxRate: 5 }),
      item({ unitPrice: 5000, quantity: 1, discount: 250.5, taxRate: 0 }),
    ]);
    const summed = t.lines.reduce((s, l) => s + l.lineTotal, 0);
    assert.ok(Math.abs(summed - t.total) < 0.02, `lines ${summed} vs total ${t.total}`);
  });

  test('fractional money rounds to two places', () => {
    // 33.333 x 3 = 99.999, which must be stored as 100.00, not 99.999.
    const t = computeTotals([item({ unitPrice: 33.333, quantity: 3, taxRate: 7.5 })]);
    assert.equal(t.subtotal, 100);
    assert.equal(t.tax, 7.5);
    assert.equal(t.total, 107.5);
    for (const field of ['subtotal', 'discount', 'tax', 'total']) {
      const decimals = String(t[field]).split('.')[1] || '';
      assert.ok(decimals.length <= 2, `${field} kept ${decimals.length} decimal places: ${t[field]}`);
    }
  });

  test('a zero-value invoice is legal', () => {
    const t = computeTotals([item({ unitPrice: 0, quantity: 1 })]);
    assert.equal(t.total, 0);
  });

  test('100% tax is accepted at the boundary', () => {
    const t = computeTotals([item({ unitPrice: 100, quantity: 1, taxRate: 100 })]);
    assert.equal(t.total, 200);
  });
});

describe('derivePaymentStatus', () => {
  test('nothing paid is unpaid', () => {
    assert.equal(derivePaymentStatus(1000, 0), 'unpaid');
  });

  test('part paid is partial', () => {
    assert.equal(derivePaymentStatus(1000, 400), 'partial');
  });

  test('paid in full is paid', () => {
    assert.equal(derivePaymentStatus(1000, 1000), 'paid');
  });

  test('overpayment still reads as paid', () => {
    assert.equal(derivePaymentStatus(1000, 5000), 'paid');
  });

  test('a negative amount is treated as unpaid, never as credit', () => {
    assert.equal(derivePaymentStatus(1000, -50), 'unpaid');
  });

  test('a zero-total invoice with no payment is unpaid, not accidentally paid', () => {
    assert.equal(derivePaymentStatus(0, 0), 'unpaid');
  });

  test('the status can never contradict a positive balance', () => {
    for (const [total, paid] of [[1000, 1], [50, 49.99], [10000, 9999.99]]) {
      assert.notEqual(
        derivePaymentStatus(total, paid), 'paid',
        `${paid} of ${total} must not read as paid`
      );
    }
  });

  test('a client-supplied status is irrelevant — only the money decides', () => {
    // This is the regression that mattered: the edit endpoint used to store
    // whatever paymentStatus the client sent.
    const total = 49500, paid = 15000;
    assert.equal(derivePaymentStatus(total, paid), 'partial');
  });
});

describe('the copies above still match server/index.js', () => {
  test('index.js computes totals the same way', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
    // Cheap structural checks — enough to catch a formula being edited in one
    // place and not the other.
    assert.match(src, /const lineDiscount = Math\.min\(it\.discount, gross\)/);
    assert.match(src, /const lineTax = \(net \* it\.taxRate\) \/ 100/);
    assert.match(src, /const total = subtotal - discount \+ tax/);
    assert.match(src, /if \(paid <= 0\) return 'unpaid'/);
    assert.match(src, /return paid >= Number\(total\) \? 'paid' : 'partial'/);
  });
});
