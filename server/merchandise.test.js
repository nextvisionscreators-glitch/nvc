import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';

const merchandiseInquirySchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email().max(200),
  company: z.string().min(1).max(150),
  country: z.string().min(2).max(100),
  city: z.string().min(2).max(100),
  recipients: z.coerce.number().int().min(1).max(100000),
  packageTier: z.string().max(100).optional().default(''),
  currency: z.string().min(2).max(10).default('GBP'),
  deliveryDate: z.string().max(100).optional().default(''),
  industry: z.string().max(100).optional().default(''),
  brandingMethods: z.array(z.string().max(100)).optional().default([]),
  hasLogo: z.boolean().optional().default(false),
  logoUrl: z.string().max(500).optional().default(''),
  budgetRange: z.string().max(100).optional().default(''),
  packagingRequired: z.string().max(100).optional().default(''),
  shippingRequirements: z.string().max(500).optional().default(''),
  notes: z.string().max(3000).optional().default(''),
  items: z.array(z.object({
    productId: z.string().max(100).optional(),
    productName: z.string().max(150),
    category: z.string().max(100).optional(),
    quantity: z.coerce.number().int().min(1).max(100000),
    selectedColor: z.string().max(100).optional(),
    selectedSize: z.string().max(50).optional(),
    unitPrice: z.coerce.number().min(0).optional(),
    customizationNotes: z.string().max(500).optional(),
  })).optional().default([]),
  estimatedSubtotal: z.coerce.number().min(0).optional().default(0),
  estimatedTotal: z.coerce.number().min(0).optional().default(0),
  website: z.string().max(0).optional(),
});

test('merchandise inquiry validation', async (t) => {
  await t.test('accepts valid inquiry payload', () => {
    const valid = {
      fullName: 'John Smith',
      email: 'john@acme.com',
      company: 'Acme Corp',
      country: 'United Kingdom',
      city: 'London',
      recipients: 50,
      packageTier: 'Standard',
      currency: 'GBP',
      brandingMethods: ['Screen Printing', 'Embroidery'],
      items: [
        { productName: 'Classic Crew T-Shirt', quantity: 50, selectedSize: 'L', selectedColor: 'Navy Blue' },
      ],
      estimatedSubtotal: 1250,
      estimatedTotal: 1450,
    };
    const parsed = merchandiseInquirySchema.safeParse(valid);
    assert.equal(parsed.success, true);
    assert.equal(parsed.data.recipients, 50);
    assert.equal(parsed.data.currency, 'GBP');
  });

  await t.test('rejects missing or malformed email', () => {
    const invalid = {
      fullName: 'John Smith',
      email: 'not-an-email',
      company: 'Acme Corp',
      country: 'UK',
      city: 'London',
      recipients: 10,
    };
    const parsed = merchandiseInquirySchema.safeParse(invalid);
    assert.equal(parsed.success, false);
  });

  await t.test('rejects negative or zero recipients', () => {
    const invalid = {
      fullName: 'John Smith',
      email: 'john@acme.com',
      company: 'Acme Corp',
      country: 'UK',
      city: 'London',
      recipients: 0,
    };
    const parsed = merchandiseInquirySchema.safeParse(invalid);
    assert.equal(parsed.success, false);
  });

  await t.test('honeypot detects spam bot input', () => {
    const botPayload = {
      fullName: 'Spam Bot',
      email: 'bot@spam.com',
      company: 'Spam Co',
      country: 'US',
      city: 'New York',
      recipients: 10,
      website: 'http://spam.site',
    };
    const parsed = merchandiseInquirySchema.safeParse(botPayload);
    assert.equal(parsed.success, false);
  });
});

test('merchandise multi-currency pricing calculations', async (t) => {
  const pkg = {
    tier: 'Basic',
    prices: { GBP: 20, USD: 20, PKR: 5800 },
    packagingPrice: { GBP: 3, USD: 4, PKR: 900 },
  };

  const calculateEstimate = (packageData, currency, recipients, includePackaging = false) => {
    const unitPrice = packageData.prices?.[currency];
    if (unitPrice === undefined || unitPrice === null) return null;
    const packaging = includePackaging ? (packageData.packagingPrice?.[currency] || 0) : 0;
    const subtotal = unitPrice * recipients;
    const total = (unitPrice + packaging) * recipients;
    return { subtotal, total };
  };

  await t.test('calculates GBP package totals accurately', () => {
    const res = calculateEstimate(pkg, 'GBP', 25, true);
    assert.deepEqual(res, { subtotal: 500, total: 575 });
  });

  await t.test('calculates USD package totals independently without currency conversion', () => {
    const res = calculateEstimate(pkg, 'USD', 25, true);
    assert.deepEqual(res, { subtotal: 500, total: 600 });
  });

  await t.test('calculates PKR package totals accurately', () => {
    const res = calculateEstimate(pkg, 'PKR', 10, false);
    assert.deepEqual(res, { subtotal: 58000, total: 58000 });
  });

  await t.test('returns null when currency is not configured (quotes required)', () => {
    const res = calculateEstimate(pkg, 'EUR', 25, true);
    assert.equal(res, null);
  });
});
