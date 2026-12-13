import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { z } from 'zod';
import { initialCmsData } from '../src/data/cmsData.js';
import { createSqliteStore } from './store-sqlite.js';
import { describeRoles, normaliseRole, permissionsForRole, ROLE_NAMES } from './rbac.js';
import {
  loadSecrets, signAccessToken, signRefreshToken, newSessionId, refreshCookieOptions,
  readCookies, requireAuth, requirePermission, REFRESH_COOKIE,
} from './auth.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = path.resolve(root, process.env.DATA_FILE || 'server/data.json');
const uploadDir = path.resolve(root, process.env.UPLOAD_DIR || 'server/uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const { jwtSecret, refreshSecret } = loadSecrets();
const isProd = process.env.NODE_ENV === 'production';
const dbFile = path.resolve(root, process.env.DB_FILE || 'server/nvc.db');
const backupDir = path.resolve(root, process.env.BACKUP_DIR || 'server/backups');
/**
 * SQLite is the source of truth. server/data.json is the pre-migration
 * backup — it is read once, only to seed a brand-new database, and is never
 * written to again.
 */
const store = createSqliteStore({ dbFile });

const app = express();
app.set('trust proxy', 1);

/* ------------------------------------------------------------- helpers --- */

/**
 * Fill a brand-new database from data.json (or the bundled CMS defaults) so a
 * fresh checkout comes up with content. Older stores can initialize missing storefront sections,
 * preserving configured sections and existing project entries.
 */
async function initializeContent(target, jsonPath, defaults) {
  const current = target.read();
  const hasContent = Array.isArray(current.services) && current.services.length > 0;
  const hasUsers = (current.users || []).length > 0;
  if (hasContent || hasUsers) {
    const merchandiseKeys = ['merchandisePage', 'merchandisePackages', 'merchandiseCategories', 'merchandiseProducts'];
    // Older installs stored empty arrays for sections that did not exist yet.
    // A configured page object, including a deliberately unpublished page, is preserved.
    if (!merchandiseKeys.every((key) => Array.isArray(current[key]) && current[key].length === 0)) return;

    await target.update((data) => {
      for (const key of merchandiseKeys) data[key] = defaults[key];
      const bfcSlug = 'bright-future-consultant-bfc-bms';
      for (const [key, field] of [['portfolio', 'caseStudySlug'], ['caseStudies', 'slug']]) {
        const entries = data[key] || [];
        if (entries.some((entry) => entry[field] === bfcSlug)) continue;
        const project = defaults[key].find((entry) => entry[field] === bfcSlug);
        data[key] = [project, ...entries];
      }
    });
    console.log('  initialized previously missing storefront content');
    return;
  }

  let seed = defaults;
  if (fs.existsSync(jsonPath)) {
    try { seed = { ...defaults, ...JSON.parse(fs.readFileSync(jsonPath, 'utf8')) }; }
    catch { /* a corrupt backup must not stop the server; defaults will do */ }
  }
  await target.update((data) => { Object.assign(data, seed); });
  console.log('  seeded an empty database');
}


const failure = (res, status, code, message, fields) =>
  res.status(status).json({ error: { code, message, ...(fields ? { fields } : {}) } });

const parse = (schema, body, res) => {
  if (body?.website) {
    failure(res, 400, 'SPAM_REJECTED', 'Unable to submit this form.');
    return null;
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    failure(res, 422, 'VALIDATION_ERROR', 'Please correct the highlighted fields.',
      result.error.flatten().fieldErrors);
    return null;
  }
  return result.data;
};

const auth = requireAuth(jwtSecret);
const can = requirePermission;

/** Records who did what. Read via GET /api/v1/admin/audit-logs. */
const appendAudit = (data, req, action, detail) => {
  data.auditLogs = [
    {
      id: crypto.randomUUID(),
      actorId: req.user?.id ?? null,
      actorEmail: req.user?.email ?? 'anonymous',
      actorRole: req.user?.role ?? null,
      action,
      detail,
      ip: req.ip,
      createdAt: new Date().toISOString(),
    },
    ...(data.auditLogs || []),
  ].slice(0, 2000);
};

const audit = (req, action, detail = {}) =>
  store.update((data) => appendAudit(data, req, action, detail)).catch(() => {});

const notify = (data, type, payload) => {
  data.notifications = [
    { id: crypto.randomUUID(), type, payload, readAt: null, createdAt: new Date().toISOString() },
    ...(data.notifications || []),
  ];
};

/* -------------------------------------------------- bootstrap admin user --- */
/**
 * Migrates any legacy `admins` array into `users`, then ensures exactly one
 * bootstrap administrator exists. There is no default password anywhere — if
 * no user exists and ADMIN_PASSWORD_HASH is unset, the server stops.
 */
async function bootstrapUsers() {
  await store.update((data) => {
    if (!Array.isArray(data.users)) data.users = [];

    // One-time migration from the old `admins` collection.
    if (Array.isArray(data.admins) && data.admins.length) {
      for (const legacy of data.admins) {
        const email = String(legacy.email || '').trim().toLowerCase();
        if (!email || data.users.some((u) => u.email === email)) continue;
        if (!legacy.passwordHash) continue; // never migrate a plaintext password
        data.users.push({
          id: legacy.id || `USR-${crypto.randomUUID().slice(0, 8)}`,
          name: legacy.name || 'Administrator',
          email,
          passwordHash: legacy.passwordHash,
          role: normaliseRole(legacy.role) || 'admin',
          active: true,
          createdAt: legacy.createdAt || new Date().toISOString(),
        });
      }
      delete data.admins; // the seed copy in cmsData.js is removed separately
    }

    if (data.users.length === 0) {
      const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
      const hash = process.env.ADMIN_PASSWORD_HASH;
      if (!email || !hash || !hash.startsWith('$2')) {
        console.error(
          '\n  NVC API refused to start — no administrator exists and no bootstrap\n' +
          '  administrator is configured.\n\n' +
          '  Set ADMIN_EMAIL and ADMIN_PASSWORD_HASH in .env. Generate the hash with:\n' +
          '    node -e "console.log(require(\'bcryptjs\').hashSync(process.argv[1],12))" \'YourPassword\'\n'
        );
        process.exit(1);
      }
      data.users.push({
        id: `USR-${crypto.randomUUID().slice(0, 8)}`,
        name: process.env.ADMIN_NAME || 'Administrator',
        email,
        passwordHash: hash,
        role: 'admin',
        active: true,
        createdAt: new Date().toISOString(),
      });
      console.log(`[auth] Bootstrap administrator created: ${email}`);
    }

    // Portal access codes: replaces guessing a sequential ID (see §17 of the audit).
    for (const key of ['clients', 'students']) {
      for (const record of data[key] || []) {
        if (!record.accessCode) record.accessCode = crypto.randomBytes(5).toString('hex').toUpperCase();
        if (!record.uid) record.uid = crypto.randomUUID();
      }
    }
  });
}

/* ---------------------------------------------------------- middleware --- */

// Nonce generation middleware for Content Security Policy (CSP)
app.use((req, res, next) => {
  res.locals.cspNonce = crypto.randomBytes(16).toString('base64');
  next();
});

// Enhanced cybersecurity headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  xContentTypeOptions: true,
  xFrameOptions: { action: 'sameorigin' },
  referrerPolicy: { policy: 'strict-origin' },
  hsts: isProd ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      objectSrc: ["'none'"],
      scriptSrc: [
        "'self'",
        (req, res) => `'nonce-${res.locals.cspNonce}'`,
        'https://cdnjs.cloudflare.com',
        'https://www.googletagmanager.com',
        'https://connect.facebook.net',
        'https://analytics.tiktok.com',
        'https://snap.licdn.com',
        'https://embed.tawk.to',
        'https://js.stripe.com',
      ],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'https://www.facebook.com', 'https://www.google-analytics.com', 'https://px.ads.linkedin.com', 'https://ct.pinterest.com'],
      mediaSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: [
        "'self'",
        'https://api.emailjs.com',
        'https://script.google.com',
        'https://www.google-analytics.com',
        'https://region1.google-analytics.com',
        'https://www.facebook.com',
        'https://analytics.tiktok.com',
        'https://px.ads.linkedin.com',
        'https://api.stripe.com',
      ],
      frameSrc: ["'self'", 'https://www.youtube.com', 'https://www.google.com', 'https://js.stripe.com'],
      frameAncestors: ["'self'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: isProd ? [] : null,
    },
  },
}));

// Additional HTTP Security & Permissions Policy headers
app.use((_, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(self)');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

const allowedOrigins = (process.env.CLIENT_ORIGIN || (isProd ? '' : 'http://localhost:5173'))
  .split(',').map((o) => o.trim()).filter(Boolean);
// CORS applies to the API surface only. Vite emits <script crossorigin> tags,
// so same-origin static assets would otherwise be CORS-checked and blocked
// when the API also serves dist/.
const corsMiddleware = cors((req, cb) => {
  const origin = req.get('Origin');
  const sameOrigin = origin === req.protocol + '://' + req.get('Host');
  const devOrigin = !isProd && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '');
  if (!origin || sameOrigin || allowedOrigins.includes(origin) || devOrigin) {
    return cb(null, { origin: true, credentials: true });
  }
  cb(new Error('Origin not allowed by CORS'));
});
app.use('/api', corsMiddleware);
app.use('/uploads', corsMiddleware);

app.use(express.json({ limit: '1mb' }));

// Input sanitization against XSS & script injection
const sanitizeValue = (val) => {
  if (typeof val === 'string') {
    return val
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '');
  }
  if (Array.isArray(val)) {
    return val.map(sanitizeValue);
  }
  if (val !== null && typeof val === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(val)) {
      clean[k] = sanitizeValue(v);
    }
    return clean;
  }
  return val;
};

app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  next();
});

const publicLimit = rateLimit({ windowMs: 900000, limit: 20, standardHeaders: true, legacyHeaders: false });
const loginLimit = rateLimit({
  windowMs: 900000, limit: 8, standardHeaders: true, legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many sign-in attempts. Try again in 15 minutes.' } },
});
const uploadLimit = rateLimit({ windowMs: 3600000, limit: 30, standardHeaders: true, legacyHeaders: false });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_, file, cb) => cb(null, /^image\/(png|jpeg|webp|gif)$/.test(file.mimetype)),
});

/* ------------------------------------------------------------ schemas ---- */

const form = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(5).max(40).optional().or(z.literal('')),
  service: z.string().max(100).optional(),
  message: z.string().min(10).max(5000),
  website: z.string().max(0).optional(),
});

const bookingSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(5).max(40),
  service: z.string().min(1).max(120),
  date: z.string().min(4).max(40),
  preferredTime: z.string().min(1).max(40),
  notes: z.string().max(2000).optional().or(z.literal('')),
  website: z.string().max(0).optional(),
});

/* ------------------------------------------------------ public content --- */

app.get('/api/health', (_, res) => res.json({ data: { status: 'ok' } }));

/** Public content, with every private collection stripped out. */
app.get('/api/v1/content', (_, res) => {
  const allData = store.read();
  const {
    users, admins, clients, students, leads, contactMessages, appointments,
    bookings, notifications, auditLogs, integrations, invoices, expenses, payments,
    merchandiseInquiries,
    ...publicData
  } = allData;
  publicData.tracking = {
    googleAnalyticsId: integrations?.googleAnalyticsId,
    googleTagManagerId: integrations?.googleTagManagerId,
    metaPixelId: integrations?.metaPixelId,
    tiktokPixelId: integrations?.tiktokPixelId || '',
    linkedinPartnerId: integrations?.linkedinPartnerId || '',
    pinterestTagId: integrations?.pinterestTagId || '',
    googleSearchConsoleVerification: integrations?.googleSearchConsoleVerification || '',
    bingVerification: integrations?.bingVerification || '',
    tawkToPropertyId: integrations?.tawkToPropertyId || '',
    stripePublishableKey: integrations?.stripePublishableKey || '',
    paypalClientId: integrations?.paypalClientId || '',
  };
  res.json({ data: publicData });
});

for (const key of ['services', 'courses', 'portfolio', 'team', 'testimonials', 'posts', 'caseStudies', 'shorts', 'products', 'brands']) {
  app.get(`/api/v1/${key}`, (_, res) => res.json({ data: store.read()[key] || [] }));
}
app.get('/api/v1/case-studies', (_, res) => res.json({ data: store.read().caseStudies || [] }));

app.get('/api/v1/posts/:slug', (req, res) => {
  const item = (store.read().posts || []).find((p) => p.slug === req.params.slug);
  return item ? res.json({ data: item }) : failure(res, 404, 'NOT_FOUND', 'Post not found.');
});

app.get('/api/v1/case-studies/:slug', (req, res) => {
  const item = (store.read().caseStudies || []).find((c) => c.slug === req.params.slug);
  return item ? res.json({ data: item }) : failure(res, 404, 'NOT_FOUND', 'Case study not found.');
});

app.get('/api/v1/availability', (_, res) => res.json({ data: store.read().availability || [] }));

app.post('/api/v1/contact-messages', publicLimit, async (req, res) => {
  const value = parse(form, req.body, res);
  if (!value) return;
  const createdAt = new Date().toISOString();
  const record = { id: crypto.randomUUID(), ...value, status: 'new', readAt: null, createdAt };
  await store.update((data) => {
    data.contactMessages = [record, ...(data.contactMessages || [])];
    notify(data, 'contact', { name: value.name });
  });
  res.status(201).json({ data: { message: 'Thanks — your message has been received.' } });
});

app.post('/api/v1/leads', publicLimit, async (req, res) => {
  const schema = form.extend({
    projectType: z.string().min(2).max(100),
    budgetRange: z.string().min(1).max(100),
    timeline: z.string().min(1).max(100),
  });
  const value = parse(schema, req.body, res);
  if (!value) return;
  const record = { id: crypto.randomUUID(), ...value, status: 'new', createdAt: new Date().toISOString() };
  await store.update((data) => {
    data.leads = [record, ...(data.leads || [])];
    notify(data, 'lead', { name: value.name });
  });
  res.status(201).json({ data: { message: 'Your project request has been received.' } });
});

/** Public online booking (Phase 12). */
app.post('/api/v1/bookings', publicLimit, async (req, res) => {
  const value = parse(bookingSchema, req.body, res);
  if (!value) return;
  const record = {
    id: crypto.randomUUID(),
    reference: `BK-${Date.now().toString().slice(-6)}`,
    ...value,
    status: 'requested',
    createdAt: new Date().toISOString(),
  };
  await store.update((data) => {
    data.bookings = [record, ...(data.bookings || [])];
    notify(data, 'booking', { name: value.name, service: value.service, date: value.date });
  });
  // Only the reference goes back — never the stored customer record.
  res.status(201).json({
    data: { reference: record.reference, message: 'Booking request received. We will confirm shortly.' },
  });
});

app.post('/api/v1/appointments', publicLimit, async (req, res) => {
  const value = parse(z.object({
    name: z.string().min(2), email: z.string().email(), phone: z.string().optional(),
    startsAt: z.string().datetime(), timezone: z.string().min(2),
    notes: z.string().max(2000).optional(), website: z.string().max(0).optional(),
  }), req.body, res);
  if (!value) return;
  const item = { id: crypto.randomUUID(), ...value, status: 'requested', createdAt: new Date().toISOString() };
  await store.update((data) => {
    data.appointments = [item, ...(data.appointments || [])];
    notify(data, 'appointment', { name: value.name });
  });
  res.status(201).json({ data: { id: item.id, status: item.status } });
});

/* ------------------------------------------- compliance: privacy & unsubscribe -- */

const unsubscribeSchema = z.object({
  email: z.string().email(),
  website: z.string().max(0).optional(),
});

app.post('/api/v1/unsubscribe', publicLimit, async (req, res) => {
  const value = parse(unsubscribeSchema, req.body, res);
  if (!value) return;
  const email = value.email.trim().toLowerCase();
  const record = { id: crypto.randomUUID(), email, unsubscribedAt: new Date().toISOString(), ip: req.ip };
  await store.update((data) => {
    const list = data.unsubscribedEmails || [];
    if (!list.some((item) => item.email === email)) {
      data.unsubscribedEmails = [record, ...list];
    }
  });
  res.json({ data: { success: true, message: 'You have been unsubscribed from marketing communications.' } });
});

const dataDeletionSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().max(40).optional().or(z.literal('')),
  scope: z.enum(['all', 'marketing', 'portal']).default('all'),
  reason: z.string().max(2000).optional().or(z.literal('')),
  website: z.string().max(0).optional(),
});

app.post('/api/v1/privacy/delete-request', publicLimit, async (req, res) => {
  const value = parse(dataDeletionSchema, req.body, res);
  if (!value) return;
  const record = {
    id: `DEL-${crypto.randomUUID().slice(0, 8)}`,
    ...value,
    status: 'pending',
    createdAt: new Date().toISOString(),
    ip: req.ip,
  };
  await store.update((data) => {
    data.dataDeletionRequests = [record, ...(data.dataDeletionRequests || [])];
    notify(data, 'data_deletion_request', { id: record.id, email: value.email, scope: value.scope });
  });
  res.status(201).json({
    data: {
      id: record.id,
      message: 'Your data deletion request has been submitted and will be processed within 30 days pursuant to GDPR Article 17.',
    },
  });
});

/* ------------------------------------------- merchandise & corporate gifts -- */

const ARTWORK_EXTENSIONS = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
};
const artworkPath = /^\/uploads\/(merch-art-[a-f0-9-]{36}\.(?:png|jpe?g|webp|gif|svg|pdf))$/i;
const ARTWORK_TTL_SECONDS = 24 * 60 * 60;

const artworkUpload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_, file, cb) => {
      cb(null, 'merch-art-' + crypto.randomUUID() + ARTWORK_EXTENSIONS[file.mimetype]);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_, file, cb) => {
    if (!Object.hasOwn(ARTWORK_EXTENSIONS, file.mimetype)) {
      return cb(new Error('Choose a PNG, JPG, WebP, GIF, SVG, or PDF file.'));
    }
    cb(null, true);
  },
});

function getStagedArtwork(token) {
  if (typeof token !== 'string' || token.length > 2048) return null;
  try {
    const claims = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    if (claims.typ !== 'merch-artwork' || !artworkPath.test(claims.url)) return null;
    const file = path.join(uploadDir, artworkPath.exec(claims.url)[1]);
    return fs.existsSync(file) ? { url: claims.url, name: claims.name } : null;
  } catch {
    return null;
  }
}

function sendArtwork(res, url, name) {
  const filename = artworkPath.exec(url || '')?.[1];
  if (!filename) return failure(res, 404, 'NOT_FOUND', 'Artwork file not found.');
  const file = path.join(uploadDir, filename);
  if (!fs.existsSync(file)) return failure(res, 404, 'NOT_FOUND', 'Artwork file not found.');
  res.set('Cache-Control', 'private, no-store');
  return res.download(file, name || filename, { cacheControl: false });
}

app.post('/api/v1/merchandise/upload-artwork', uploadLimit, (req, res) => {
  artworkUpload.single('artwork')(req, res, (err) => {
    if (err) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'Choose a file up to 10 MB.' : err.message;
      return failure(res, 422, 'INVALID_FILE', message);
    }
    if (!req.file) return failure(res, 422, 'NO_FILE', 'Please select a logo or artwork file.');
    const originalName = path.win32.basename(req.file.originalname).slice(0, 250);
    const url = '/uploads/' + req.file.filename;
    const token = jwt.sign({ typ: 'merch-artwork', url, name: originalName }, jwtSecret, {
      expiresIn: ARTWORK_TTL_SECONDS,
    });

    res.set('Cache-Control', 'no-store');
    res.status(201).json({ data: { token, originalName, expiresAt: Date.now() + ARTWORK_TTL_SECONDS * 1000 } });
  });
});

app.post('/api/v1/merchandise/artwork-preview', publicLimit, (req, res) => {
  const staged = getStagedArtwork(req.body?.token);
  if (!staged || (store.read().merchandiseInquiries || []).some((record) => record.logoUrl === staged.url)) {
    return failure(res, 404, 'NOT_FOUND', 'This draft attachment is unavailable. Please attach the file again.');
  }
  return sendArtwork(res, staged.url, staged.name);
});

app.get('/api/v1/merchandise/catalog', (_, res) => {
  const data = store.read();
  const page = data.merchandisePage || {};
  const packages = (data.merchandisePackages || []).filter((p) => p.isAvailable !== false);
  const categories = (data.merchandiseCategories || [])
    .filter((c) => c.active !== false)
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  const products = (data.merchandiseProducts || [])
    .filter((p) => p.status === 'published')
    .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));

  res.json({
    data: {
      page,
      packages,
      categories,
      products,
    },
  });
});

const merchandiseInquirySchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Valid business email is required').max(200),
  company: z.string().min(1, 'Company name is required').max(150),
  country: z.string().min(2, 'Country is required').max(100),
  city: z.string().min(2, 'Destination city is required').max(100),
  recipients: z.coerce.number().int().min(1, 'At least 1 recipient is required').max(100000),
  packageTier: z.string().max(100).optional().default(''),
  currency: z.string().min(2).max(10).default('GBP'),
  deliveryDate: z.string().max(100).optional().default(''),
  industry: z.string().max(100).optional().default(''),
  brandingMethods: z.array(z.string().max(100)).optional().default([]),
  hasLogo: z.boolean().optional().default(false),
  logoUrl: z.string().max(500).optional().default(''),
  artworkToken: z.string().max(2048).optional(),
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
  website: z.string().max(0).optional(), // Honeypot anti-spam
});

app.post('/api/v1/merchandise/inquiries', publicLimit, async (req, res) => {
  const value = parse(merchandiseInquirySchema, req.body, res);
  if (!value) return;
  const artwork = value.artworkToken ? getStagedArtwork(value.artworkToken) : null;
  if ((value.artworkToken || value.logoUrl) && !artwork) {
    return failure(res, 422, 'ARTWORK_UNAVAILABLE', 'Please attach your artwork again before submitting.');
  }

  const now = new Date();
  const dateStr = now.toISOString().slice(2, 7).replace('-', '');
  const refRand = crypto.randomBytes(2).toString('hex').toUpperCase();
  const reference = `MQ-${dateStr}-${refRand}`;

  const record = {
    id: crypto.randomUUID(),
    reference,
    fullName: value.fullName.trim(),
    email: value.email.trim().toLowerCase(),
    company: value.company.trim(),
    country: value.country.trim(),
    city: value.city.trim(),
    recipients: value.recipients,
    packageTier: value.packageTier || 'Custom Package',
    currency: (value.currency || 'GBP').toUpperCase(),
    deliveryDate: value.deliveryDate,
    industry: value.industry,
    brandingMethods: value.brandingMethods,
    hasLogo: Boolean(artwork || value.hasLogo),
    logoUrl: artwork?.url || '',
    logoName: artwork?.name || null,
    budgetRange: value.budgetRange,
    packagingRequired: value.packagingRequired,
    shippingRequirements: value.shippingRequirements,
    notes: value.notes,
    items: value.items,
    estimatedSubtotal: value.estimatedSubtotal,
    estimatedTotal: value.estimatedTotal,
    supplierCost: 0,
    supplierQuoteNotes: '',
    profitMargin: 0,
    assignedTo: null,
    status: 'new',
    statusHistory: [
      {
        status: 'new',
        timestamp: now.toISOString(),
        note: 'Customer inquiry received via package builder / quote form.',
        actor: 'Customer Web Submission',
      },
    ],
    internalNotes: '',
    followUpDate: null,
    createdAt: now.toISOString(),
    updatedAt: null,
  };

  const saved = await store.update((data) => {
    const inquiries = data.merchandiseInquiries || [];
    if (artwork && inquiries.some((item) => item.logoUrl === artwork.url)) return false;
    data.merchandiseInquiries = [record, ...inquiries];
    notify(data, 'merchandise_inquiry', {
      reference: record.reference,
      company: record.company,
      name: record.fullName,
      packageTier: record.packageTier,
      recipients: record.recipients,
    });
    return true;
  });
  if (!saved) {
    return failure(res, 409, 'ARTWORK_ALREADY_ATTACHED', 'This artwork is already attached to a quote. Choose a file for the new request.');
  }

  res.status(201).json({
    data: {
      reference: record.reference,
      status: record.status,
      message: 'Thank you! Your merchandise quotation request has been submitted. Our team will review your specifications and issue a confirmed quote.',
    },
  });
});

/* --------------------------------------------------------------- auth ---- */

app.post('/api/v1/auth/login', loginLimit, async (req, res) => {
  const parsed = z.object({
    email: z.string().min(3).max(200),
    password: z.string().min(1).max(200),
  }).safeParse(req.body);
  if (!parsed.success) {
    return failure(res, 422, 'VALIDATION_ERROR', 'Email and password are required.');
  }

  const email = parsed.data.email.trim().toLowerCase();
  const password = parsed.data.password;
  const user = (store.read().users || []).find((u) => u.email === email && u.active !== false);

  // Constant-ish work whether or not the user exists, so timing does not leak.
  const hash = user?.passwordHash || '$2b$12$0000000000000000000000000000000000000000000000000000';
  const ok = await bcrypt.compare(password, hash).catch(() => false);

  if (!user || !ok) {
    await store.update((data) => {
      data.auditLogs = [{
        id: crypto.randomUUID(), actorEmail: email, action: 'auth.login.failed',
        detail: {}, ip: req.ip, createdAt: new Date().toISOString(),
      }, ...(data.auditLogs || [])].slice(0, 2000);
    }).catch(() => {});
    return failure(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const sessionId = newSessionId();
  await store.update((data) => {
    data.sessions = [
      { id: sessionId, userId: user.id, createdAt: new Date().toISOString(), ip: req.ip },
      ...(data.sessions || []),
    ].slice(0, 500);
    data.auditLogs = [{
      id: crypto.randomUUID(), actorId: user.id, actorEmail: user.email, actorRole: user.role,
      action: 'auth.login.success', detail: {}, ip: req.ip, createdAt: new Date().toISOString(),
    }, ...(data.auditLogs || [])].slice(0, 2000);
  });

  res.cookie(REFRESH_COOKIE, signRefreshToken(refreshSecret, user, sessionId), refreshCookieOptions());
  res.json({
    data: {
      user: { id: user.id, email: user.email, displayName: user.name, role: user.role },
      permissions: permissionsForRole(user.role),
      accessToken: signAccessToken(jwtSecret, user),
    },
  });
});

app.post('/api/v1/auth/refresh', async (req, res) => {
  const token = readCookies(req)[REFRESH_COOKIE];
  if (!token) return failure(res, 401, 'UNAUTHENTICATED', 'Sign in to continue.');
  let claims;
  try {
    claims = jwt.verify(token, refreshSecret);
  } catch {
    return failure(res, 401, 'UNAUTHENTICATED', 'Your session expired. Sign in again.');
  }
  if (claims.typ !== 'refresh') return failure(res, 401, 'UNAUTHENTICATED', 'Sign in to continue.');

  const data = store.read();
  const live = (data.sessions || []).some((s) => s.id === claims.sid);
  const user = (data.users || []).find((u) => u.id === claims.sub && u.active !== false);
  if (!live || !user) return failure(res, 401, 'UNAUTHENTICATED', 'Your session was ended. Sign in again.');

  res.json({
    data: {
      user: { id: user.id, email: user.email, displayName: user.name, role: user.role },
      permissions: permissionsForRole(user.role),
      accessToken: signAccessToken(jwtSecret, user),
    },
  });
});

app.post('/api/v1/auth/logout', async (req, res) => {
  const token = readCookies(req)[REFRESH_COOKIE];
  if (token) {
    try {
      const claims = jwt.verify(token, refreshSecret);
      await store.update((data) => {
        data.sessions = (data.sessions || []).filter((s) => s.id !== claims.sid);
      });
    } catch { /* already invalid — clearing the cookie is enough */ }
  }
  res.clearCookie(REFRESH_COOKIE, { ...refreshCookieOptions(), maxAge: undefined });
  res.json({ data: { message: 'Signed out.' } });
});

app.get('/api/v1/auth/me', auth, (req, res) =>
  res.json({ data: { user: req.user, permissions: req.permissions } }));

app.get('/api/v1/auth/roles', auth, can('roles:manage'), (_, res) =>
  res.json({ data: describeRoles() }));

/* ------------------------------------------------------------- portals --- */
/**
 * Portal access now requires an access code issued by an administrator, and
 * every dashboard/receipt call carries a short-lived portal token. Sequential
 * IDs are no longer sufficient to read anyone's record.
 */
const PORTAL_TTL = '2h';

const portalLogin = (kind) => async (req, res) => {
  const parsed = z.object({
    identifier: z.string().min(1).max(200),
    accessCode: z.string().min(4).max(64),
  }).safeParse(req.body);
  if (!parsed.success) {
    return failure(res, 422, 'VALIDATION_ERROR', 'Enter your ID or email and your access code.');
  }
  const identifier = parsed.data.identifier.trim().toLowerCase();
  const code = parsed.data.accessCode.trim().toUpperCase();
  const collection = kind === 'client' ? 'clients' : 'students';
  const record = (store.read()[collection] || []).find((r) =>
    (String(r.id || '').toLowerCase() === identifier || String(r.email || '').toLowerCase() === identifier)
    && String(r.accessCode || '').toUpperCase() === code
  );
  if (!record) {
    return failure(res, 401, 'INVALID_CREDENTIALS', 'That ID and access code do not match a record.');
  }
  res.json({
    data: {
      token: jwt.sign({ sub: record.uid, kind, typ: 'portal' }, jwtSecret, { expiresIn: PORTAL_TTL }),
      record: { ...record, accessCode: undefined },
    },
  });
};

const portalAuth = (kind) => (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return failure(res, 401, 'UNAUTHENTICATED', 'Sign in to your portal.');
  let claims;
  try { claims = jwt.verify(header.slice(7).trim(), jwtSecret); }
  catch { return failure(res, 401, 'UNAUTHENTICATED', 'Your portal session expired. Sign in again.'); }
  if (claims.typ !== 'portal' || claims.kind !== kind) {
    return failure(res, 403, 'FORBIDDEN', 'This session cannot access that record.');
  }
  const collection = kind === 'client' ? 'clients' : 'students';
  const record = (store.read()[collection] || []).find((r) => r.uid === claims.sub);
  if (!record) return failure(res, 404, 'NOT_FOUND', 'Record not found.');
  req.portalRecord = record;
  req.portalCollection = collection;
  next();
};

app.post('/api/v1/client/login', publicLimit, portalLogin('client'));
app.post('/api/v1/student/login', publicLimit, portalLogin('student'));

app.get('/api/v1/client/me', portalAuth('client'), (req, res) =>
  res.json({ data: { ...req.portalRecord, accessCode: undefined } }));
app.get('/api/v1/student/me', portalAuth('student'), (req, res) =>
  res.json({ data: { ...req.portalRecord, accessCode: undefined } }));

const receiptUpload = (kind) => [
  uploadLimit, portalAuth(kind), upload.single('file'),
  async (req, res) => {
    if (!req.file) return failure(res, 422, 'INVALID_FILE', 'Upload a receipt image under 5 MB (PNG, JPEG, WebP or GIF).');
    const uid = req.portalRecord.uid;
    const collection = req.portalCollection;
    const statusField = kind === 'client' ? 'paymentStatus' : 'feeStatus';
    const updated = await store.update((data) => {
      const record = data[collection].find((r) => r.uid === uid);
      record.receiptImage = `/uploads/${req.file.filename}`;
      record[statusField] = 'Pending Verification';
      notify(data, `receipt_upload_${kind}`, { name: record.name, id: record.id });
      return record;
    });
    res.json({ data: { ...updated, accessCode: undefined } });
  },
];
app.post('/api/v1/client/receipt', ...receiptUpload('client'));
app.post('/api/v1/student/receipt', ...receiptUpload('student'));

/* -------------------------------- authenticated portal data erasure requests -- */

const portalDeletionHandler = (kind) => [
  publicLimit,
  portalAuth(kind),
  async (req, res) => {
    const record = req.portalRecord;
    const deletionRecord = {
      id: `DEL-${kind.toUpperCase()}-${crypto.randomUUID().slice(0, 8)}`,
      uid: record.uid,
      idRef: record.id,
      name: record.name,
      email: record.email,
      kind,
      status: 'pending',
      requestedAt: new Date().toISOString(),
      ip: req.ip,
    };

    await store.update((data) => {
      data.dataDeletionRequests = [deletionRecord, ...(data.dataDeletionRequests || [])];
      notify(data, 'portal_deletion_request', {
        id: deletionRecord.id,
        name: record.name,
        email: record.email,
        kind,
      });
    });

    res.json({
      data: {
        success: true,
        message: 'Your account deletion request has been registered. Our privacy officer will scrub your personal data within 30 days in accordance with GDPR Right to Erasure.',
      },
    });
  },
];

app.post('/api/v1/client/request-deletion', ...portalDeletionHandler('client'));
app.post('/api/v1/student/request-deletion', ...portalDeletionHandler('student'));

// The self-service "mark as paid" endpoints have been removed. Payment status
// is changed only by authorised staff via /api/v1/admin/*, or by a verified
// payment-provider webhook. See audit §12.

/* ------------------------------------------------------- admin: content -- */

const CONTENT_KEYS = ['general', 'hero', 'about', 'services', 'courses', 'pricing', 'counters',
  'portfolio', 'shorts', 'testimonials', 'team', 'socials', 'posts', 'caseStudies',
  'availability', 'products', 'brands', 'seo',
  'merchandisePage', 'merchandisePackages', 'merchandiseCategories', 'merchandiseProducts'];

app.put('/api/v1/admin/content/:key', auth, can('cms:manage'), async (req, res) => {
  const key = req.params.key;
  if (!CONTENT_KEYS.includes(key)) {
    return failure(res, 404, 'NOT_FOUND', 'Content collection not found.');
  }
  if (req.body?.data === undefined) {
    return failure(res, 422, 'VALIDATION_ERROR', 'Request must include a "data" property.');
  }
  const saved = await store.update((data) => {
    data[key] = req.body.data;
    appendAudit(data, req, 'cms.update', { key });
    return data[key];
  });
  res.json({ data: saved });
});

/* ------------------------------------------------- admin: collections ---- */

/** Generic CRUD for a keyed collection. Every route names its permission. */
const collection = (routeName, key, permission, options = {}) => {
  const idOf = (r) => String(r.id || '').toLowerCase();
  const find = (list, id) => list.findIndex((r) => idOf(r) === String(id).toLowerCase());

  app.get(`/api/v1/admin/${routeName}`, auth, can(permission.read), (req, res) => {
    let list = store.read()[key] || [];
    const q = String(req.query.q || '').trim().toLowerCase();
    if (q) {
      list = list.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
    }
    if (req.query.status) list = list.filter((r) => r.status === req.query.status);
    const page = Math.max(1, Number(req.query.page) || 1);
    const perPage = Math.min(200, Math.max(1, Number(req.query.perPage) || 50));
    const redact = options.redact || ((r) => r);
    res.json({
      data: list.slice((page - 1) * perPage, page * perPage).map(redact),
      meta: { total: list.length, page, perPage },
    });
  });

  app.post(`/api/v1/admin/${routeName}`, auth, can(permission.write), async (req, res) => {
    const record = await store.update((data) => {
      data[key] = data[key] || [];
      const item = {
        ...(options.defaults ? options.defaults() : {}),
        ...req.body,
        id: (req.body.id && String(req.body.id).trim()) || options.nextId?.(data[key]) || crypto.randomUUID(),
        uid: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      };
      if (options.onCreate) options.onCreate(item);
      data[key].unshift(item);
      return item;
    });
    audit(req, `${routeName}.create`, { id: record.id });
    res.status(201).json({ data: record });
  });

  app.put(`/api/v1/admin/${routeName}/:id`, auth, can(permission.write), async (req, res) => {
    const result = await store.update((data) => {
      const list = data[key] || [];
      const i = find(list, req.params.id);
      if (i === -1) return null;
      const { id, uid, createdAt, ...patch } = req.body;
      list[i] = { ...list[i], ...patch, updatedAt: new Date().toISOString() };
      return list[i];
    });
    if (!result) return failure(res, 404, 'NOT_FOUND', 'Record not found.');
    audit(req, `${routeName}.update`, { id: req.params.id });
    res.json({ data: result });
  });

  app.delete(`/api/v1/admin/${routeName}/:id`, auth, can(permission.write), async (req, res) => {
    const removed = await store.update((data) => {
      const list = data[key] || [];
      const i = find(list, req.params.id);
      if (i === -1) return null;
      return list.splice(i, 1)[0];
    });
    if (!removed) return failure(res, 404, 'NOT_FOUND', 'Record not found.');
    audit(req, `${routeName}.delete`, { id: req.params.id });
    res.json({ data: { message: 'Deleted.' } });
  });
};

const seq = (prefix) => (list) => {
  let n = 101;
  for (const r of list) {
    const m = String(r.id || '').match(new RegExp(`${prefix}-(\\d+)`, 'i'));
    if (m && Number(m[1]) >= n) n = Number(m[1]) + 1;
  }
  return `${prefix}-${n}`;
};

collection('clients', 'clients', { read: 'customers:view', write: 'customers:manage' }, {
  nextId: seq('CLI'),
  onCreate: (r) => { r.accessCode = r.accessCode || crypto.randomBytes(5).toString('hex').toUpperCase(); },
  defaults: () => ({
    name: '', email: '', projectTitle: 'New Project', status: 'In Progress',
    milestones: [{ name: 'Briefing', status: 'Done' }, { name: 'Design & UI', status: 'In Progress' }, { name: 'Testing', status: 'Pending' }],
    deadline: new Date(Date.now() + 30 * 864e5).toISOString().split('T')[0],
    totalFee: '$1000', amountPaid: '$0', paymentStatus: 'Unpaid', receiptImage: '',
  }),
});

collection('students', 'students', { read: 'customers:view', write: 'customers:manage' }, {
  nextId: seq('STU'),
  onCreate: (r) => { r.accessCode = r.accessCode || crypto.randomBytes(5).toString('hex').toUpperCase(); },
  defaults: () => ({
    name: '', email: '', courseTitle: 'Video Editing', progress: 0,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 60 * 864e5).toISOString().split('T')[0],
    classLink: '', certificateUrl: '', totalFee: '$150', amountPaid: '$0',
    feeStatus: 'Unpaid', receiptImage: '',
  }),
});

collection('customers', 'customers', { read: 'customers:view', write: 'customers:manage' }, {
  nextId: seq('CUS'),
  defaults: () => ({ name: '', email: '', phone: '', notes: '', status: 'active' }),
});

collection('products', 'products', { read: 'products:view', write: 'products:manage' }, {
  nextId: seq('PRD'),
  defaults: () => ({
    name: '', brand: '', category: '', description: '', image: '', price: '',
    currency: 'PKR', url: '', availability: 'in-stock', featured: false, isNew: false, status: 'published',
  }),
});

collection('brands', 'brands', { read: 'products:view', write: 'brands:manage' }, {
  nextId: seq('BRD'),
  defaults: () => ({ name: '', logo: '', description: '', website: '', status: 'published', products: [] }),
});

collection('case-studies', 'caseStudies', { read: 'cms:manage', write: 'cms:manage' }, {
  nextId: seq('CS'),
});

collection('bookings', 'bookings', { read: 'bookings:manage', write: 'bookings:manage' }, {
  nextId: seq('BK'),
});

collection('appointments', 'appointments', { read: 'appointments:manage', write: 'appointments:manage' }, {
  nextId: seq('APT'),
  defaults: () => ({
    name: '', email: '', phone: '', purpose: '', location: '', notes: '',
    startsAt: new Date().toISOString(), timezone: 'Asia/Karachi',
    durationMinutes: 30, status: 'requested',
  }),
});

collection('expenses', 'expenses', { read: 'expenses:manage', write: 'expenses:manage' }, {
  nextId: seq('EXP'),
  defaults: () => ({ category: '', description: '', amount: 0, currency: 'PKR', date: new Date().toISOString().split('T')[0] }),
});

collection('leads', 'leads', { read: 'leads:manage', write: 'leads:manage' }, {
  defaults: () => ({
    name: '', email: '', phone: '', projectType: '', budgetRange: '', timeline: '',
    message: '', owner: '', notes: '', status: 'new',
  }),
});

collection('contact-messages', 'contactMessages', { read: 'messages:manage', write: 'messages:manage' }, {
  defaults: () => ({
    name: '', email: '', phone: '', service: '', message: '',
    internalNote: '', status: 'new', readAt: null,
  }),
});

collection('merchandise-inquiries', 'merchandiseInquiries', { read: 'leads:manage', write: 'leads:manage' }, {
  nextId: seq('MQ'),
  defaults: () => ({
    fullName: '', email: '', company: '', country: '', city: '',
    recipients: 1, packageTier: '', currency: 'GBP', status: 'new',
    items: [], brandingMethods: [], hasLogo: false,
    supplierCost: 0, supplierQuoteNotes: '', profitMargin: 0,
    statusHistory: [{ status: 'new', timestamp: new Date().toISOString(), note: 'Inquiry received' }],
    notes: '', internalNotes: '', followUpDate: '',
  }),
});

app.get('/api/v1/admin/merchandise-inquiries/:id/artwork', auth, can('leads:manage'), (req, res) => {
  const record = (store.read().merchandiseInquiries || []).find((item) => item.id === req.params.id);
  return sendArtwork(res, record?.logoUrl, record?.logoName);
});

/* Update inquiry status pipeline with audit trail */
app.post('/api/v1/admin/merchandise-inquiries/:id/status', auth, can('leads:manage'), async (req, res) => {
  const { status, note } = req.body || {};
  const validStatuses = [
    'new', 'contacted', 'requirements_confirmed', 'supplier_quote_pending',
    'quotation_sent', 'approved', 'deposit_received', 'artwork_approved',
    'in_production', 'quality_check', 'dispatched', 'delivered', 'closed',
  ];
  if (!validStatuses.includes(status)) {
    return failure(res, 422, 'INVALID_STATUS', 'Invalid status specified.');
  }

  const result = await store.update((data) => {
    const list = data.merchandiseInquiries || [];
    const item = list.find((r) => String(r.id || '').toLowerCase() === String(req.params.id).toLowerCase());
    if (!item) return null;

    item.status = status;
    item.updatedAt = new Date().toISOString();
    item.statusHistory = [
      {
        status,
        timestamp: item.updatedAt,
        note: note || `Status updated to ${status}`,
        actor: req.user?.email || 'admin',
      },
      ...(Array.isArray(item.statusHistory) ? item.statusHistory : []),
    ];
    return item;
  });

  if (!result) return failure(res, 404, 'NOT_FOUND', 'Inquiry not found.');
  audit(req, 'merchandise.status_change', { id: req.params.id, status });
  res.json({ data: result });
});

/* Export inquiries to CSV */
app.get('/api/v1/admin/merchandise-inquiries-export', auth, can('leads:manage'), (req, res) => {
  const inquiries = store.read().merchandiseInquiries || [];
  const header = ['Reference', 'Company', 'Contact Name', 'Email', 'Country', 'City', 'Recipients', 'Package', 'Currency', 'Est. Total', 'Supplier Cost', 'Profit Margin', 'Status', 'Created Date'];
  const rows = inquiries.map((i) => [
    `"${(i.reference || '').replace(/"/g, '""')}"`,
    `"${(i.company || '').replace(/"/g, '""')}"`,
    `"${(i.fullName || '').replace(/"/g, '""')}"`,
    `"${(i.email || '').replace(/"/g, '""')}"`,
    `"${(i.country || '').replace(/"/g, '""')}"`,
    `"${(i.city || '').replace(/"/g, '""')}"`,
    i.recipients || 1,
    `"${(i.packageTier || '').replace(/"/g, '""')}"`,
    `"${(i.currency || 'GBP').replace(/"/g, '""')}"`,
    i.estimatedTotal || 0,
    i.supplierCost || 0,
    i.profitMargin || 0,
    `"${(i.status || 'new').replace(/"/g, '""')}"`,
    `"${(i.createdAt || '').slice(0, 10)}"`,
  ]);

  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="nvc-merchandise-inquiries-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
});

/* ------------------------------------------------- portal access codes --- */
/**
 * Issue or reset a portal access code. Codes are 10 uppercase hex characters
 * drawn from crypto.randomBytes — never sequential, never guessable from an ID.
 * Resetting immediately invalidates the customer's previous code.
 */
const newAccessCode = () => crypto.randomBytes(5).toString('hex').toUpperCase();

for (const [route, key] of [['clients', 'clients'], ['students', 'students']]) {
  app.post(`/api/v1/admin/${route}/:id/access-code`, auth, can('portal:access-codes'), async (req, res) => {
    const result = await store.update((data) => {
      const record = (data[key] || []).find(
        (r) => String(r.id || '').toLowerCase() === String(req.params.id).toLowerCase()
      );
      if (!record) return null;
      if (!record.uid) record.uid = crypto.randomUUID();
      record.accessCode = newAccessCode();
      record.accessCodeIssuedAt = new Date().toISOString();
      return record;
    });
    if (!result) return failure(res, 404, 'NOT_FOUND', 'Record not found.');
    audit(req, `${route}.access-code.reset`, { id: req.params.id });
    res.json({ data: { id: result.id, accessCode: result.accessCode, issuedAt: result.accessCodeIssuedAt } });
  });
}

/* ------------------------------------------------------ admin: invoices -- */

const invoiceItem = z.object({
  name: z.string().min(1).max(200),
  kind: z.enum(['service', 'product', 'custom']).default('custom'),
  refId: z.string().max(64).optional().or(z.literal('')),
  unitPrice: z.coerce.number().min(0),
  quantity: z.coerce.number().int().min(1),
  discount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
});

const invoiceSchema = z.object({
  customerId: z.string().max(64).optional().or(z.literal('')),
  customerName: z.string().min(1).max(200),
  customerEmail: z.string().email().optional().or(z.literal('')),
  customerPhone: z.string().max(40).optional().or(z.literal('')),
  items: z.array(invoiceItem).min(1),
  currency: z.string().min(1).max(8).default('PKR'),
  paymentMethod: z.enum(['cash', 'card', 'bank', 'jazzcash', 'easypaisa', 'other']).default('cash'),
  paymentStatus: z.enum(['unpaid', 'partial', 'paid']).default('unpaid'),
  amountPaid: z.coerce.number().min(0).default(0),
  notes: z.string().max(2000).optional().or(z.literal('')),
  issueDate: z.string().max(40).optional().or(z.literal('')),
  dueDate: z.string().max(40).optional().or(z.literal('')),
});

/**
 * The payment status always follows the money. A client that sends
 * "paid" on an invoice with an outstanding balance is corrected here, so the
 * badge on the invoice can never contradict the balance printed beside it.
 */
const derivePaymentStatus = (total, amountPaid) => {
  const paid = Number(amountPaid) || 0;
  if (paid <= 0) return 'unpaid';
  return paid >= Number(total) ? 'paid' : 'partial';
};

/** Totals are computed server-side; the client never dictates the amount. */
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

app.get('/api/v1/admin/invoices', auth, can('invoices:view'), (req, res) => {
  let list = store.read().invoices || [];
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q) {
    list = list.filter((i) =>
      `${i.number} ${i.customerName} ${i.customerEmail || ''} ${i.customerPhone || ''}`
        .toLowerCase().includes(q));
  }
  if (req.query.status) list = list.filter((i) => i.paymentStatus === req.query.status);
  const page = Math.max(1, Number(req.query.page) || 1);
  const perPage = Math.min(200, Math.max(1, Number(req.query.perPage) || 25));
  res.json({
    data: list.slice((page - 1) * perPage, page * perPage),
    meta: { total: list.length, page, perPage },
  });
});

app.get('/api/v1/admin/invoices/:id', auth, can('invoices:view'), (req, res) => {
  const item = (store.read().invoices || []).find((i) => i.id === req.params.id || i.number === req.params.id);
  return item ? res.json({ data: item }) : failure(res, 404, 'NOT_FOUND', 'Invoice not found.');
});

app.post('/api/v1/admin/invoices', auth, can('invoices:create'), async (req, res) => {
  const value = parse(invoiceSchema, req.body, res);
  if (!value) return;
  const totals = computeTotals(value.items);
  const record = await store.update((data) => {
    data.invoices = data.invoices || [];
    const year = new Date().getFullYear();
    const count = data.invoices.filter((i) => String(i.number || '').includes(`-${year}-`)).length + 1;
    const invoice = {
      id: crypto.randomUUID(),
      number: `INV-${year}-${String(count).padStart(4, '0')}`,
      ...value,
      issueDate: value.issueDate || new Date().toISOString().split('T')[0],
      dueDate: value.dueDate || '',
      // Historical snapshot: later price changes must never alter this invoice.
      items: totals.lines,
      subtotal: totals.subtotal, discount: totals.discount, tax: totals.tax, total: totals.total,
      amountPaid: Math.min(value.amountPaid, totals.total),
      paymentStatus: derivePaymentStatus(totals.total, value.amountPaid),
      balance: Number((totals.total - Math.min(value.amountPaid, totals.total)).toFixed(2)),
      issuedBy: { id: req.user.id, name: req.user.name },
      createdAt: new Date().toISOString(),
    };
    data.invoices.unshift(invoice);
    return invoice;
  });
  audit(req, 'invoice.create', { number: record.number, total: record.total });
  res.status(201).json({ data: record });
});

/**
 * Edit an invoice.
 *
 * The number is deliberately not editable — it is the customer-facing
 * reference and renumbering an issued invoice destroys the audit trail. The
 * totals are recomputed here from the items, exactly as on create, so a
 * client that posts its own subtotal/total is simply ignored.
 */
app.put('/api/v1/admin/invoices/:id', auth, can('invoices:manage'), async (req, res) => {
  const value = parse(invoiceSchema, req.body, res);
  if (!value) return;
  const totals = computeTotals(value.items);
  const result = await store.update((data) => {
    const list = data.invoices || [];
    const i = list.findIndex((inv) => inv.id === req.params.id || inv.number === req.params.id);
    if (i === -1) return null;
    const existing = list[i];
    list[i] = {
      ...existing,
      ...value,
      id: existing.id,
      number: existing.number,          // never renumber an issued invoice
      createdAt: existing.createdAt,
      issuedBy: existing.issuedBy,
      issueDate: value.issueDate || existing.issueDate || '',
      dueDate: value.dueDate ?? existing.dueDate ?? '',
      items: totals.lines,
      subtotal: totals.subtotal,
      discount: totals.discount,
      tax: totals.tax,
      total: totals.total,
      amountPaid: Math.min(value.amountPaid, totals.total),
      paymentStatus: derivePaymentStatus(totals.total, value.amountPaid),
      balance: Number((totals.total - Math.min(value.amountPaid, totals.total)).toFixed(2)),
      updatedAt: new Date().toISOString(),
      updatedBy: { id: req.user.id, name: req.user.name },
    };
    return list[i];
  });
  if (!result) return failure(res, 404, 'NOT_FOUND', 'Invoice not found.');
  audit(req, 'invoice.update', { number: result.number, total: result.total });
  res.json({ data: result });
});

app.delete('/api/v1/admin/invoices/:id', auth, can('invoices:manage'), async (req, res) => {
  const removed = await store.update((data) => {
    const list = data.invoices || [];
    const i = list.findIndex((inv) => inv.id === req.params.id || inv.number === req.params.id);
    if (i === -1) return null;
    return list.splice(i, 1)[0];
  });
  if (!removed) return failure(res, 404, 'NOT_FOUND', 'Invoice not found.');
  audit(req, 'invoice.delete', { number: removed.number, total: removed.total });
  res.json({ data: { message: 'Invoice deleted.' } });
});

app.put('/api/v1/admin/invoices/:id/payment', auth, can('invoices:manage'), async (req, res) => {
  const parsed = z.object({
    paymentStatus: z.enum(['unpaid', 'partial', 'paid']),
    amountPaid: z.coerce.number().min(0),
    paymentMethod: z.string().max(40).optional(),
  }).safeParse(req.body);
  if (!parsed.success) return failure(res, 422, 'VALIDATION_ERROR', 'Invalid payment update.');
  const result = await store.update((data) => {
    const inv = (data.invoices || []).find((i) => i.id === req.params.id);
    if (!inv) return null;
    const paid = Math.min(parsed.data.amountPaid, inv.total);
    const status = derivePaymentStatus(inv.total, paid);
    Object.assign(inv, parsed.data, {
      amountPaid: paid,
      paymentStatus: status,
      balance: Number((inv.total - paid).toFixed(2)),
      updatedAt: new Date().toISOString(),
    });
    data.payments = [{
      id: crypto.randomUUID(), invoiceId: inv.id, invoiceNumber: inv.number,
      amount: inv.amountPaid, method: parsed.data.paymentMethod || inv.paymentMethod,
      recordedBy: req.user.email, createdAt: new Date().toISOString(),
    }, ...(data.payments || [])];
    return inv;
  });
  if (!result) return failure(res, 404, 'NOT_FOUND', 'Invoice not found.');
  audit(req, 'invoice.payment', { id: req.params.id, status: parsed.data.paymentStatus });
  res.json({ data: result });
});

/* ------------------------------------------------------- admin: finance -- */

const money = (v) => Number(String(v ?? 0).replace(/[^0-9.\-]/g, '')) || 0;

app.get('/api/v1/admin/finance/summary', auth, can('finance:view'), (_, res) => {
  const data = store.read();
  const invoices = data.invoices || [];
  const expenses = data.expenses || [];
  const revenue = invoices.reduce((s, i) => s + money(i.amountPaid), 0);
  const invoiced = invoices.reduce((s, i) => s + money(i.total), 0);
  const outstanding = invoices.reduce((s, i) => s + money(i.balance), 0);
  const spend = expenses.reduce((s, e) => s + money(e.amount), 0);
  res.json({
    data: {
      revenue, invoiced, outstanding, expenses: spend, profit: Number((revenue - spend).toFixed(2)),
      invoiceCount: invoices.length,
      unpaidCount: invoices.filter((i) => i.paymentStatus !== 'paid').length,
    },
  });
});

/** Operational counts only — deliberately contains no money figures. */
app.get('/api/v1/admin/reports/operational', auth, can('reports:operational'), (_, res) => {
  const d = store.read();
  res.json({
    data: {
      bookings: (d.bookings || []).length,
      appointments: (d.appointments || []).length,
      leads: (d.leads || []).length,
      messages: (d.contactMessages || []).length,
      clients: (d.clients || []).length,
      students: (d.students || []).length,
      invoicesIssued: (d.invoices || []).length,
    },
  });
});

/* --------------------------------------------------------- admin: users -- */

const userSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(10).max(200).optional(),
  role: z.enum(ROLE_NAMES),
  active: z.boolean().optional(),
});

const safeUser = ({ passwordHash, ...u }) => u;

app.get('/api/v1/admin/users', auth, can('users:manage'), (_, res) =>
  res.json({ data: (store.read().users || []).map(safeUser) }));

app.post('/api/v1/admin/users', auth, can('users:manage'), async (req, res) => {
  const value = parse(userSchema, req.body, res);
  if (!value) return;
  if (!value.password) return failure(res, 422, 'VALIDATION_ERROR', 'A password of at least 10 characters is required.');
  const email = value.email.toLowerCase();
  if ((store.read().users || []).some((u) => u.email === email)) {
    return failure(res, 409, 'DUPLICATE_EMAIL', 'A user with this email already exists.');
  }
  const created = await store.update((data) => {
    const user = {
      id: `USR-${crypto.randomUUID().slice(0, 8)}`,
      name: value.name, email, role: value.role, active: value.active !== false,
      passwordHash: bcrypt.hashSync(value.password, 12),
      createdAt: new Date().toISOString(),
    };
    data.users.push(user);
    return user;
  });
  audit(req, 'user.create', { email, role: value.role });
  res.status(201).json({ data: safeUser(created) });
});

app.put('/api/v1/admin/users/:id', auth, can('users:manage'), async (req, res) => {
  const value = parse(userSchema.partial(), req.body, res);
  if (!value) return;
  const result = await store.update((data) => {
    const user = (data.users || []).find((u) => u.id === req.params.id);
    if (!user) return null;
    if (value.name) user.name = value.name;
    if (value.email) user.email = value.email.toLowerCase();
    if (value.role) user.role = value.role;
    if (typeof value.active === 'boolean') user.active = value.active;
    if (value.password) user.passwordHash = bcrypt.hashSync(value.password, 12);
    user.updatedAt = new Date().toISOString();
    return user;
  });
  if (!result) return failure(res, 404, 'NOT_FOUND', 'User not found.');
  audit(req, 'user.update', { id: req.params.id });
  res.json({ data: safeUser(result) });
});

app.delete('/api/v1/admin/users/:id', auth, can('users:manage'), async (req, res) => {
  if (req.params.id === req.user.id) {
    return failure(res, 400, 'SELF_DELETE', 'You cannot delete your own account.');
  }
  const data = store.read();
  const admins = (data.users || []).filter((u) => u.role === 'admin' && u.active !== false);
  const target = (data.users || []).find((u) => u.id === req.params.id);
  if (!target) return failure(res, 404, 'NOT_FOUND', 'User not found.');
  if (target.role === 'admin' && admins.length <= 1) {
    return failure(res, 400, 'LAST_ADMIN', 'You cannot remove the only administrator.');
  }
  await store.update((d) => {
    d.users = d.users.filter((u) => u.id !== req.params.id);
    d.sessions = (d.sessions || []).filter((s) => s.userId !== req.params.id);
  });
  audit(req, 'user.delete', { id: req.params.id });
  res.json({ data: { message: 'User removed.' } });
});

/* ------------------------------------------------- admin: misc + media --- */

app.get('/api/v1/admin/dashboard', auth, can('dashboard:view'), (req, res) => {
  const d = store.read();
  const permissions = req.permissions;
  const activity = [];
  for (const [kind, permission, records] of [
    ['lead', 'leads:manage', d.leads],
    ['booking', 'bookings:manage', d.bookings],
  ]) {
    if (permissions.includes(permission)) {
      for (const { id, name, createdAt } of records || []) {
        if (createdAt) activity.push({ id, kind, label: name, createdAt });
      }
    }
  }
  if (permissions.includes('cms:manage')) {
    for (const { id, action, detail, createdAt } of d.auditLogs || []) {
      if (action !== 'cms.update' || !createdAt) continue;
      let key;
      try {
        key = (typeof detail === 'string' ? JSON.parse(detail) : detail)?.key;
      } catch {
        continue;
      }
      if (CONTENT_KEYS.includes(key)) activity.push({ id, kind: 'cms', label: key, createdAt });
    }
  }
  const payload = {
    recentActivity: activity.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10),
    bookings: permissions.includes('bookings:manage') ? d.bookings || [] : [],
    appointments: d.appointments || [],
    leads: permissions.includes('leads:manage') ? d.leads || [] : [],
    contactMessages: d.contactMessages || [],
    notifications: d.notifications || [],
    clients: d.clients || [],
    students: d.students || [],
    caseStudies: d.caseStudies || [],
    products: d.products || [],
    brands: d.brands || [],
  };
  // Finance and user data are attached only for roles that may see them.
  if (req.permissions.includes('users:manage')) payload.users = (d.users || []).map(safeUser);
  if (req.permissions.includes('finance:view')) {
    payload.invoices = d.invoices || [];
    payload.expenses = d.expenses || [];
  } else if (req.permissions.includes('invoices:view')) {
    payload.invoices = (d.invoices || []).map(({ id, number, customerName, total, paymentStatus, createdAt }) =>
      ({ id, number, customerName, total, paymentStatus, createdAt }));
  }
  if (req.permissions.includes('settings:manage')) payload.integrations = d.integrations || {};
  res.json({ data: payload });
});

app.put('/api/v1/admin/integrations', auth, can('settings:manage'), async (req, res) => {
  const saved = await store.update((data) => {
    data.integrations = { ...data.integrations, ...req.body };
    return data.integrations;
  });
  audit(req, 'settings.integrations');
  res.json({ data: saved });
});

/* ------------------------------------------------------ notifications --- */
/**
 * Notifications have been written on every booking, lead, message and
 * appointment since the API was built, but nothing ever read them back — so
 * the admin had no way to see that anything had arrived. These three routes
 * expose the queue the notify() helper has been filling all along.
 */
app.get('/api/v1/admin/notifications', auth, can('notifications:view'), (req, res) => {
  const all = store.read().notifications || [];
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
  const unreadOnly = req.query.unread === '1' || req.query.unread === 'true';
  const list = unreadOnly ? all.filter((n) => !n.readAt) : all;
  res.json({
    data: list.slice(0, limit),
    meta: { total: list.length, unread: all.filter((n) => !n.readAt).length },
  });
});

app.put('/api/v1/admin/notifications/:id/read', auth, can('notifications:view'), async (req, res) => {
  const updated = await store.update((data) => {
    const item = (data.notifications || []).find((n) => n.id === req.params.id);
    if (!item) return null;
    item.readAt = item.readAt || new Date().toISOString();
    return item;
  });
  if (!updated) return failure(res, 404, 'NOT_FOUND', 'Notification not found.');
  res.json({ data: updated });
});

app.post('/api/v1/admin/notifications/read-all', auth, can('notifications:view'), async (req, res) => {
  const now = new Date().toISOString();
  const count = await store.update((data) => {
    let n = 0;
    for (const item of data.notifications || []) {
      if (!item.readAt) { item.readAt = now; n += 1; }
    }
    return n;
  });
  res.json({ data: { marked: count } });
});

app.get('/api/v1/admin/audit-logs', auth, can('audit:view'), (req, res) => {
  const limit = Math.min(500, Number(req.query.limit) || 200);
  res.json({ data: (store.read().auditLogs || []).slice(0, limit) });
});

app.get('/api/v1/admin/media', auth, can('media:manage'), (_, res) => {
  const files = fs.readdirSync(uploadDir)
    .filter((f) => !f.startsWith('.') && !f.toLowerCase().startsWith('merch-art-'))
    .map((f) => {
      const stat = fs.statSync(path.join(uploadDir, f));
      return { name: f, url: `/uploads/${f}`, size: stat.size, uploadedAt: stat.mtime.toISOString() };
    })
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  res.json({ data: files });
});

app.post('/api/v1/admin/media', auth, can('media:manage'), uploadLimit, upload.single('file'), (req, res) => {
  if (!req.file) return failure(res, 422, 'INVALID_FILE', 'Upload an image under 5 MB (PNG, JPEG, WebP or GIF).');
  audit(req, 'media.upload', { file: req.file.filename });
  res.status(201).json({ data: { url: `/uploads/${req.file.filename}`, name: req.file.filename, alt: req.body.alt || '' } });
});

app.delete('/api/v1/admin/media/:name', auth, can('media:manage'), (req, res) => {
  const name = path.basename(req.params.name); // never escape the upload dir
  if (name.toLowerCase().startsWith('merch-art-')) return failure(res, 404, 'NOT_FOUND', 'File not found.');
  const file = path.join(uploadDir, name);
  if (!fs.existsSync(file)) return failure(res, 404, 'NOT_FOUND', 'File not found.');
  fs.unlinkSync(file);
  audit(req, 'media.delete', { file: name });
  res.json({ data: { message: 'File deleted.' } });
});

app.post('/api/v1/admin/backup', auth, can('settings:manage'), (req, res) => {
  const file = store.snapshot(backupDir);
  audit(req, 'system.backup', { file: path.basename(file) });
  res.status(201).json({ data: { file: path.basename(file) } });
});

/* ---------------------------------------------------- uploads + static --- */
/**
 * Uploads are no longer world-readable: receipts contain customer financial
 * detail. Staff with the right permission, or the portal user who owns the
 * record, may read a file; everyone else gets a 404.
 */
app.get('/uploads/:name', (req, res) => {
  const name = path.basename(req.params.name);
  if (name.toLowerCase().startsWith('merch-art-')) return failure(res, 404, 'NOT_FOUND', 'File not found.');
  const file = path.join(uploadDir, name);
  if (!fs.existsSync(file)) return failure(res, 404, 'NOT_FOUND', 'File not found.');

  const url = `/uploads/${name}`;
  const data = store.read();
  const isReceipt = [...(data.clients || []), ...(data.students || [])]
    .some((r) => r.receiptImage === url);
  if (!isReceipt) return res.sendFile(file); // ordinary CMS media stays public

  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const claims = jwt.verify(header.slice(7).trim(), jwtSecret);
      if (claims.typ === 'access' && permissionsForRole(claims.role).includes('customers:view')) {
        return res.sendFile(file);
      }
      if (claims.typ === 'portal') {
        const owner = [...(data.clients || []), ...(data.students || [])]
          .find((r) => r.uid === claims.sub);
        if (owner && owner.receiptImage === url) return res.sendFile(file);
      }
    } catch { /* fall through to 404 */ }
  }
  return failure(res, 404, 'NOT_FOUND', 'File not found.');
});

const distPath = path.join(root, 'dist');
if (fs.existsSync(distPath)) {
  // Fingerprinted assets in /assets can be cached aggressively
  app.use('/assets', express.static(path.join(distPath, 'assets'), {
    maxAge: isProd ? '1y' : 0,
    immutable: isProd,
  }));
  app.use(express.static(distPath, { index: false, maxAge: isProd ? '1h' : 0 }));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api/') && !req.path.startsWith('/uploads/')) {
      const cleanPath = req.path.replace(/^\/|\/$/g, '');
      const prerendered = cleanPath ? path.join(distPath, cleanPath, 'index.html') : null;
      if (path.extname(cleanPath) && !(prerendered && fs.existsSync(prerendered))) {
        return next();
      }
      const targetPath = (prerendered && fs.existsSync(prerendered))
        ? prerendered
        : path.join(distPath, 'index.html');

      if (fs.existsSync(targetPath)) {
        let html = fs.readFileSync(targetPath, 'utf8');
        // Inject per-request cryptographic nonce into static script tags
        html = html.replace(/<script(?![^>]*nonce=)/gi, `<script nonce="${res.locals.cspNonce}"`);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(html);
      }
    }
    next();
  });
}

app.use('/api', (req, res) => failure(res, 404, 'NOT_FOUND', 'API endpoint not found.'));

/* ------------------------------------------------------ error handling --- */

app.use((error, req, res, _next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return failure(res, 400, 'INVALID_JSON', 'Malformed JSON payload in request body.');
  }
  if (error?.type === 'entity.too.large') {
    return failure(res, 413, 'PAYLOAD_TOO_LARGE', 'Payload exceeds maximum allowed size.');
  }
  if (error instanceof URIError) {
    return failure(res, 400, 'BAD_REQUEST', 'Malformed URL encoding.');
  }
  if (error instanceof multer.MulterError) {
    return failure(res, 422, 'UPLOAD_ERROR',
      error.code === 'LIMIT_FILE_SIZE' ? 'That file is larger than 5 MB.' : error.message);
  }
  if (error?.message === 'Origin not allowed by CORS') {
    return failure(res, 403, 'CORS_REJECTED', 'This origin is not allowed to call the API.');
  }
  console.error('[api]', error);
  return failure(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
});

/* --------------------------------------------------------------- start --- */

const port = Number(process.env.PORT || 3001);
initializeContent(store, dataPath, initialCmsData).then(bootstrapUsers).then(() => {
  const server = app.listen(port, () => {
    console.log(`NVC API listening on port ${port} (${isProd ? 'production' : 'development'})`);
    console.log(`  allowed origin(s): ${allowedOrigins.join(', ')}`);
  });

  const shutdown = (signal) => {
    console.log(`\n[api] Received ${signal}. Gracefully closing HTTP server...`);
    server.close(() => {
      console.log('[api] HTTP server closed cleanly.');
      process.exit(0);
    });
    setTimeout(() => {
      console.error('[api] Forced shutdown after timeout.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
});

process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason);
});
