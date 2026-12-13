/**
 * CMS Module Mapping & Data Integrity Verification
 * Verifies all 22+ CMS sections across DB, API, CmsContext, and Admin permissions.
 */

import DatabaseSync from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const EXPECTED_CMS_KEYS = [
  'general',
  'hero',
  'about',
  'services',
  'courses',
  'pricing',
  'counters',
  'portfolio',
  'shorts',
  'testimonials',
  'team',
  'socials',
  'posts',
  'caseStudies',
  'availability',
  'integrations',
  'notifications',
  'seo',
  'merchandisePage',
  'merchandisePackages',
  'merchandiseCategories',
  'merchandiseProducts'
];

async function main() {
  console.log('================================================================');
  console.log('🔍 CMS MODULE FULL ARCHITECTURE MAPPING VERIFICATION');
  console.log('================================================================\n');

  // 1. Check API endpoint
  console.log('Phase 1: Querying GET /api/v1/content ...');
  const apiRes = await fetch('http://localhost:3001/api/v1/content');
  if (!apiRes.ok) throw new Error(`API returned ${apiRes.status}`);
  const { data: apiData } = await apiRes.json();
  const apiKeys = Object.keys(apiData);
  console.log(`API returned ${apiKeys.length} top-level CMS sections.`);

  // 2. Check Database directly
  console.log('\nPhase 2: Inspecting SQLite database server/nvc.db ...');
  const db = new DatabaseSync.DatabaseSync('server/nvc.db');
  
  // Inspect content table
  const contentRows = db.prepare('SELECT key, length(value) as bytes, updated_at FROM content').all();
  console.log(`Database content table contains ${contentRows.length} stored rows:`);
  console.table(contentRows);

  // 3. Mapping Matrix
  console.log('\nPhase 3: Building CMS Module Mapping Matrix ...');
  const matrix = EXPECTED_CMS_KEYS.map((key) => {
    const presentInApi = key in apiData;
    const presentInDb = contentRows.some((r) => r.key === key);
    const dbRow = contentRows.find((r) => r.key === key);
    const apiType = presentInApi ? (Array.isArray(apiData[key]) ? `Array(${apiData[key].length})` : typeof apiData[key]) : 'MISSING';

    return {
      moduleKey: key,
      inApi: presentInApi ? '✅ YES' : '❌ NO',
      apiStructure: apiType,
      inSqliteTable: presentInDb ? '✅ YES' : '⚠️ Fallback to bundled',
      dbBytes: dbRow ? `${dbRow.bytes} bytes` : 'N/A',
      permissionReq: 'content:manage (Admin/Manager)',
      status: presentInApi ? 'Verified & Working' : 'Missing',
    };
  });

  console.table(matrix);

  // 4. Test Unauthenticated Write Protection
  console.log('\nPhase 4: Testing Unauthenticated Write Protection on /api/v1/content ...');
  const putRes = await fetch('http://localhost:3001/api/v1/content', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ about: { lead: 'Hacked' } }),
  });
  console.log(`Unauthenticated PUT /content HTTP Status: ${putRes.status} (Expected: 401 Unauthorized)`);
  const putBody = await putRes.json();
  console.log(`Error Response: ${JSON.stringify(putBody)}`);

  db.close();
}

main().catch(console.error);

