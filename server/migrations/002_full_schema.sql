-- ---------------------------------------------------------------------------
-- 002 — the rest of the application schema.
--
-- 001 covered six tables and predates the current role model: its users table
-- allows only 'admin' and 'editor', which would reject every cashier and
-- appointment_staff account. SQLite cannot alter a CHECK constraint, so the
-- table is rebuilt here the standard way (new table, copy, drop, rename).
--
-- Everything else is additive.
-- ---------------------------------------------------------------------------

PRAGMA foreign_keys = OFF;

-- ── users: correct roles, plus the columns the app actually stores ─────────
CREATE TABLE users_new (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name          TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL
                CHECK (role IN ('admin', 'manager', 'cashier', 'appointment_staff')),
  status        TEXT NOT NULL DEFAULT 'active'
                CHECK (status IN ('active', 'suspended')),
  last_login_at TEXT,
  created_at    TEXT NOT NULL,
  updated_at    TEXT
);

-- 'editor' was the legacy name for what is now 'manager'.
INSERT INTO users_new (id, email, name, password_hash, role, created_at)
  SELECT id, email, '', password_hash,
         CASE role WHEN 'editor' THEN 'manager' ELSE role END,
         created_at
  FROM users;

DROP TABLE users;
ALTER TABLE users_new RENAME TO users;

-- ── customers ──────────────────────────────────────────────────────────────
CREATE TABLE customers (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  company    TEXT,
  email      TEXT COLLATE NOCASE,
  phone      TEXT,
  city       TEXT,
  address    TEXT,
  notes      TEXT,
  status     TEXT NOT NULL DEFAULT 'active'
             CHECK (status IN ('active', 'prospect', 'inactive')),
  created_at TEXT NOT NULL,
  updated_at TEXT
);

-- ── bookings: a service request for a given day ────────────────────────────
CREATE TABLE bookings (
  id             TEXT PRIMARY KEY,
  reference      TEXT UNIQUE,
  customer_id    TEXT REFERENCES customers(id) ON DELETE SET NULL,
  name           TEXT NOT NULL,
  email          TEXT COLLATE NOCASE,
  phone          TEXT,
  service        TEXT NOT NULL,
  date           TEXT,
  preferred_time TEXT,
  assigned_to    TEXT,
  notes          TEXT,
  status         TEXT NOT NULL DEFAULT 'requested'
                 CHECK (status IN ('requested','confirmed','rescheduled','completed','cancelled','no-show')),
  created_at     TEXT NOT NULL,
  updated_at     TEXT
);

-- ── products & brands ──────────────────────────────────────────────────────
CREATE TABLE brands (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  logo          TEXT,
  website       TEXT,
  description   TEXT,
  contact_name  TEXT,
  contact_email TEXT,
  status        TEXT NOT NULL DEFAULT 'published'
                CHECK (status IN ('published', 'draft', 'archived')),
  created_at    TEXT NOT NULL,
  updated_at    TEXT
);

CREATE TABLE products (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  brand_id     TEXT REFERENCES brands(id) ON DELETE SET NULL,
  brand        TEXT,                       -- denormalised label, kept for legacy rows
  category     TEXT,
  description  TEXT,
  image        TEXT,
  price        REAL NOT NULL DEFAULT 0 CHECK (price >= 0),
  currency     TEXT NOT NULL DEFAULT 'PKR',
  url          TEXT,
  availability TEXT NOT NULL DEFAULT 'in-stock'
               CHECK (availability IN ('in-stock', 'made-to-order', 'out-of-stock')),
  featured     INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  is_new       INTEGER NOT NULL DEFAULT 0 CHECK (is_new IN (0, 1)),
  status       TEXT NOT NULL DEFAULT 'published'
               CHECK (status IN ('published', 'draft', 'archived')),
  created_at   TEXT NOT NULL,
  updated_at   TEXT
);

-- ── invoices ───────────────────────────────────────────────────────────────
CREATE TABLE invoices (
  id             TEXT PRIMARY KEY,
  number         TEXT NOT NULL UNIQUE,
  customer_id    TEXT REFERENCES customers(id) ON DELETE SET NULL,
  customer_name  TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  currency       TEXT NOT NULL DEFAULT 'PKR',
  subtotal       REAL NOT NULL DEFAULT 0,
  discount       REAL NOT NULL DEFAULT 0,
  tax            REAL NOT NULL DEFAULT 0,
  total          REAL NOT NULL DEFAULT 0,
  amount_paid    REAL NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  balance        REAL NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'cash'
                 CHECK (payment_method IN ('cash','card','bank','jazzcash','easypaisa','other')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
                 CHECK (payment_status IN ('unpaid', 'partial', 'paid')),
  issue_date     TEXT,
  due_date       TEXT,
  notes          TEXT,
  issued_by_id   TEXT,
  issued_by_name TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT
);

-- Line items are a historical snapshot: a later price change must never
-- silently alter an invoice that has already been issued.
CREATE TABLE invoice_items (
  id         TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  position   INTEGER NOT NULL DEFAULT 0,
  name       TEXT NOT NULL,
  kind       TEXT NOT NULL DEFAULT 'custom' CHECK (kind IN ('service', 'product', 'custom')),
  ref_id     TEXT,
  unit_price REAL NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  quantity   INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  discount   REAL NOT NULL DEFAULT 0 CHECK (discount >= 0),
  tax_rate   REAL NOT NULL DEFAULT 0 CHECK (tax_rate >= 0 AND tax_rate <= 100),
  line_total REAL NOT NULL DEFAULT 0
);

CREATE TABLE payments (
  id             TEXT PRIMARY KEY,
  invoice_id     TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  invoice_number TEXT,
  amount         REAL NOT NULL,
  method         TEXT,
  recorded_by    TEXT,
  created_at     TEXT NOT NULL
);

-- ── expenses ───────────────────────────────────────────────────────────────
CREATE TABLE expenses (
  id          TEXT PRIMARY KEY,
  category    TEXT NOT NULL,
  description TEXT,
  vendor      TEXT,
  method      TEXT,
  amount      REAL NOT NULL DEFAULT 0 CHECK (amount >= 0),
  currency    TEXT NOT NULL DEFAULT 'PKR',
  date        TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT
);

-- ── portal records ─────────────────────────────────────────────────────────
CREATE TABLE clients (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  email          TEXT COLLATE NOCASE,
  access_code    TEXT,
  project_title  TEXT,
  status         TEXT,
  milestones     TEXT,                    -- JSON array
  deadline       TEXT,
  total_fee      TEXT,
  amount_paid    TEXT,
  payment_status TEXT,
  receipt_image  TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT
);

CREATE TABLE students (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  email           TEXT COLLATE NOCASE,
  access_code     TEXT,
  course_title    TEXT,
  progress        INTEGER NOT NULL DEFAULT 0,
  start_date      TEXT,
  end_date        TEXT,
  class_link      TEXT,
  certificate_url TEXT,
  total_fee       TEXT,
  amount_paid     TEXT,
  fee_status      TEXT,
  receipt_image   TEXT,
  created_at      TEXT NOT NULL,
  updated_at      TEXT
);

-- ── CMS content: document-shaped, so it stays a keyed JSON store ───────────
CREATE TABLE content (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,               -- JSON
  updated_at TEXT NOT NULL
);

CREATE TABLE audit_logs (
  id         TEXT PRIMARY KEY,
  actor_id   TEXT,
  actor      TEXT,
  action     TEXT NOT NULL,
  detail     TEXT,
  ip         TEXT,
  created_at TEXT NOT NULL
);

-- ── columns 001 did not anticipate ─────────────────────────────────────────
ALTER TABLE appointments ADD COLUMN purpose          TEXT;
ALTER TABLE appointments ADD COLUMN location         TEXT;
ALTER TABLE appointments ADD COLUMN duration_minutes INTEGER;
ALTER TABLE appointments ADD COLUMN customer_id      TEXT REFERENCES customers(id) ON DELETE SET NULL;
ALTER TABLE appointments ADD COLUMN updated_at       TEXT;

ALTER TABLE leads ADD COLUMN owner        TEXT;
ALTER TABLE leads ADD COLUMN notes        TEXT;
ALTER TABLE leads ADD COLUMN follow_up_at TEXT;
ALTER TABLE leads ADD COLUMN updated_at   TEXT;

ALTER TABLE contact_messages ADD COLUMN read_at       TEXT;
ALTER TABLE contact_messages ADD COLUMN internal_note TEXT;
ALTER TABLE contact_messages ADD COLUMN updated_at    TEXT;

-- ── indexes: every column the app filters, searches or sorts on ────────────
CREATE INDEX idx_bookings_status      ON bookings(status);
CREATE INDEX idx_bookings_created     ON bookings(created_at DESC);
CREATE INDEX idx_bookings_customer    ON bookings(customer_id);
CREATE INDEX idx_bookings_date        ON bookings(date);

CREATE INDEX idx_appointments_starts  ON appointments(starts_at);
CREATE INDEX idx_appointments_status  ON appointments(status);

CREATE INDEX idx_leads_status         ON leads(status);
CREATE INDEX idx_leads_created        ON leads(created_at DESC);

CREATE INDEX idx_messages_status      ON contact_messages(status);
CREATE INDEX idx_messages_created     ON contact_messages(created_at DESC);

CREATE INDEX idx_customers_email      ON customers(email);
CREATE INDEX idx_customers_status     ON customers(status);

CREATE INDEX idx_products_status      ON products(status);
CREATE INDEX idx_products_brand       ON products(brand_id);
CREATE INDEX idx_products_category    ON products(category);

CREATE INDEX idx_invoices_status      ON invoices(payment_status);
CREATE INDEX idx_invoices_customer    ON invoices(customer_id);
CREATE INDEX idx_invoices_created     ON invoices(created_at DESC);

CREATE INDEX idx_invoice_items_inv    ON invoice_items(invoice_id);
CREATE INDEX idx_payments_invoice     ON payments(invoice_id);

CREATE INDEX idx_expenses_date        ON expenses(date DESC);
CREATE INDEX idx_expenses_category    ON expenses(category);

CREATE INDEX idx_audit_created        ON audit_logs(created_at DESC);
CREATE INDEX idx_clients_code         ON clients(access_code);
CREATE INDEX idx_students_code        ON students(access_code);

PRAGMA foreign_keys = ON;
