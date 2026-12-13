-- ---------------------------------------------------------------------------
-- 003 — Branded Merchandise & Corporate Gifts Schema
--
-- Dedicated table for corporate merchandise inquiries and quotation records.
-- Categories, products, packages, and page settings are stored flexibly in
-- the CMS content store to support full administrative customization
-- without breaking existing relations.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS merchandise_inquiries (
  id                    TEXT PRIMARY KEY,
  reference             TEXT NOT NULL UNIQUE,
  full_name             TEXT NOT NULL,
  email                 TEXT NOT NULL COLLATE NOCASE,
  company               TEXT NOT NULL,
  country               TEXT NOT NULL,
  city                  TEXT NOT NULL,
  recipients            INTEGER NOT NULL DEFAULT 1 CHECK (recipients >= 1),
  package_tier          TEXT,
  currency              TEXT NOT NULL DEFAULT 'GBP',
  delivery_date         TEXT,
  industry              TEXT,
  branding_methods      TEXT,                     -- JSON array
  has_logo              INTEGER NOT NULL DEFAULT 0 CHECK (has_logo IN (0, 1)),
  logo_url              TEXT,
  budget_range          TEXT,
  packaging_required    TEXT,
  shipping_requirements TEXT,
  notes                 TEXT,
  items                 TEXT,                     -- JSON array of selected items/variations
  estimated_subtotal    REAL NOT NULL DEFAULT 0 CHECK (estimated_subtotal >= 0),
  estimated_total       REAL NOT NULL DEFAULT 0 CHECK (estimated_total >= 0),
  supplier_cost         REAL NOT NULL DEFAULT 0 CHECK (supplier_cost >= 0),
  supplier_quote_notes  TEXT,
  profit_margin         REAL NOT NULL DEFAULT 0,
  assigned_to           TEXT,
  status                TEXT NOT NULL DEFAULT 'new'
                        CHECK (status IN (
                          'new',
                          'contacted',
                          'requirements_confirmed',
                          'supplier_quote_pending',
                          'quotation_sent',
                          'approved',
                          'deposit_received',
                          'artwork_approved',
                          'in_production',
                          'quality_check',
                          'dispatched',
                          'delivered',
                          'closed'
                        )),
  status_history        TEXT,                     -- JSON array of audit events
  internal_notes        TEXT,
  follow_up_date        TEXT,
  created_at            TEXT NOT NULL,
  updated_at            TEXT
);

CREATE INDEX IF NOT EXISTS idx_merch_inquiries_ref     ON merchandise_inquiries(reference);
CREATE INDEX IF NOT EXISTS idx_merch_inquiries_status  ON merchandise_inquiries(status);
CREATE INDEX IF NOT EXISTS idx_merch_inquiries_created ON merchandise_inquiries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_merch_inquiries_email   ON merchandise_inquiries(email);
CREATE INDEX IF NOT EXISTS idx_merch_inquiries_company ON merchandise_inquiries(company);
