/**
 * Generates public/sitemap.xml and public/robots.txt.
 *
 * The URL list is read from the live database (falling back to the bundled
 * CMS defaults), so adding a blog post or a case study in the admin puts it in
 * the sitemap on the next build rather than requiring someone to remember.
 *
 *   node scripts/generate-seo-files.js
 *   SITE_URL=https://nextvisioncreator.com node scripts/generate-seo-files.js
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { initialCmsData } from '../src/data/cmsData.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(root, 'public');
const DB_FILE = process.env.DB_FILE || path.join(root, 'server', 'nvc.db');
const SITE = (process.env.SITE_URL || 'https://nextvisioncreator.com').replace(/\/$/, '');

/** Static routes, with how important each is and how often it really changes. */
const STATIC_ROUTES = [
  { path: '/',                             priority: '1.0', changefreq: 'weekly' },
  { path: '/services',                             priority: '0.9', changefreq: 'monthly' },
  { path: '/services/business-management-systems', priority: '0.9', changefreq: 'weekly' },
  { path: '/services/branded-merchandise',         priority: '0.9', changefreq: 'weekly' },
  { path: '/courses',                      priority: '0.9', changefreq: 'monthly' },
  { path: '/case-studies',                 priority: '0.8', changefreq: 'monthly' },
  { path: '/about',                        priority: '0.7', changefreq: 'monthly' },
  { path: '/blog',                         priority: '0.8', changefreq: 'weekly' },
  { path: '/booking',                      priority: '0.9', changefreq: 'monthly' },
  { path: '/estimate',                     priority: '0.8', changefreq: 'monthly' },
  { path: '/privacy',                      priority: '0.5', changefreq: 'monthly' },
  { path: '/terms',                        priority: '0.5', changefreq: 'monthly' },
  { path: '/refund-policy',                priority: '0.5', changefreq: 'monthly' },
  { path: '/cookie-policy',                priority: '0.4', changefreq: 'monthly' },
  { path: '/licenses',                     priority: '0.3', changefreq: 'yearly' },
];

/**
 * Never in a sitemap: the admin, the customer portals, invoice printouts.
 * These are private, and listing them invites crawling of pages that will
 * only ever return a login screen.
 */
const DISALLOW = ['/admin', '/admin/', '/portal/', '/invoice/', '/api/'];

const readContent = (key) => {
  if (!fs.existsSync(DB_FILE)) return null;
  try {
    const db = new DatabaseSync(DB_FILE, { readOnly: true });
    const row = db.prepare('SELECT value FROM content WHERE key = ?').get(key);
    db.close();
    return row ? JSON.parse(row.value) : null;
  } catch {
    return null;
  }
};

// Static Vercel builds display the bundled CMS content. Generate their sitemap
// from that same source so removed studies do not linger in search results.
const sitemapContent = (key) => process.env.DYNAMIC_SITEMAP === '1'
  ? (readContent(key) || initialCmsData[key])
  : initialCmsData[key];

const escape = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** "August 5, 2026" → "2026-08-05", which is what <lastmod> wants. */
const isoDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().split('T')[0];
};

const today = new Date().toISOString().split('T')[0];

const urls = [
  ...STATIC_ROUTES.map((r) => ({ loc: `${SITE}${r.path}`, lastmod: today, ...r })),
];

for (const post of sitemapContent('posts') || []) {
  const slug = post.slug || post.id;
  if (!slug) continue;
  urls.push({
    loc: `${SITE}/blog/${slug}`,
    lastmod: isoDate(post.date) || today,
    changefreq: 'yearly',
    priority: '0.6',
  });
}

for (const study of sitemapContent('caseStudies') || []) {
  const slug = study.slug || study.id;
  if (!slug) continue;
  if (study.is_published === false) continue;      // drafts are not public
  urls.push({
    loc: `${SITE}/case-studies/${slug}`,
    lastmod: isoDate(study.date) || today,
    changefreq: 'yearly',
    priority: '0.7',
  });
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${escape(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;

const robots = `# Next Vision Creators — Search, AEO & GEO Robot Directives
User-agent: *
${DISALLOW.map((p) => `Disallow: ${p}`).join('\n')}
Allow: /

# Answer Engine Optimization (AEO) & Generative Engine Optimization (GEO) Bots
User-agent: GPTBot
User-agent: ChatGPT-User
User-agent: Google-Extended
User-agent: PerplexityBot
User-agent: ClaudeBot
User-agent: anthropic-ai
User-agent: cohere-ai
User-agent: Bytespider
User-agent: CCBot
Allow: /
${DISALLOW.map((p) => `Disallow: ${p}`).join('\n')}

Sitemap: ${SITE}/sitemap.xml
# Authoritative AI Knowledge Graph Specification
# See: ${SITE}/llms.txt
`;

fs.mkdirSync(PUBLIC, { recursive: true });
fs.writeFileSync(path.join(PUBLIC, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(PUBLIC, 'robots.txt'), robots);

console.log(`sitemap.xml — ${urls.length} URLs (${SITE})`);
console.log(`robots.txt  — ${DISALLOW.length} disallowed paths`);
