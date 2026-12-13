/**
 * Full System Stress, Concurrency & Security Audit Runner
 * Sends multiple concurrent requests across all subsystems, validates error handling,
 * measures response latencies, checks security boundaries, and outputs an audit report.
 */

import { performance } from 'node:perf_hooks';
import fs from 'node:fs';

const API_BASE = 'http://localhost:3001';
const WEB_BASE = 'http://localhost:5173';

const results = {
  startedAt: new Date().toISOString(),
  totalRequests: 0,
  successful: 0,
  handledErrors: 0,
  unexpectedErrors: 0,
  latencies: [],
  categories: {
    concurrency_reads: { total: 0, pass: 0, fail: 0, latencies: [] },
    frontend_routes: { total: 0, pass: 0, fail: 0, latencies: [] },
    validation_rejections: { total: 0, pass: 0, fail: 0, latencies: [] },
    honeypot_spam: { total: 0, pass: 0, fail: 0, latencies: [] },
    auth_boundaries: { total: 0, pass: 0, fail: 0, latencies: [] },
    security_traversal: { total: 0, pass: 0, fail: 0, latencies: [] },
    rate_limiting: { total: 0, pass: 0, fail: 0, latencies: [] },
  },
  failures: [],
  securityHeaders: {},
};

async function req(url, options = {}, category = 'concurrency_reads', expectedStatus = null) {
  const start = performance.now();
  results.totalRequests++;
  results.categories[category].total++;

  let status = 0;
  let body = null;
  let headers = {};

  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    status = res.status;
    for (const [k, v] of res.headers.entries()) {
      headers[k.toLowerCase()] = v;
    }
    const text = await res.text();
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  } catch (err) {
    const duration = performance.now() - start;
    results.unexpectedErrors++;
    results.categories[category].fail++;
    results.failures.push({
      url,
      category,
      error: err.message,
      duration,
    });
    return { error: err.message, status: 0, duration };
  }

  const duration = performance.now() - start;
  results.latencies.push(duration);
  results.categories[category].latencies.push(duration);

  let passed = false;
  if (expectedStatus) {
    if (Array.isArray(expectedStatus)) {
      passed = expectedStatus.includes(status);
    } else {
      passed = status === expectedStatus;
    }
  } else {
    passed = status >= 200 && status < 400;
  }

  if (passed) {
    results.categories[category].pass++;
    if (status >= 200 && status < 300) results.successful++;
    else results.handledErrors++;
  } else {
    results.categories[category].fail++;
    if (status >= 500) results.unexpectedErrors++;
    else results.handledErrors++;

    results.failures.push({
      url,
      category,
      expected: expectedStatus,
      actual: status,
      body: typeof body === 'object' ? JSON.stringify(body).slice(0, 200) : String(body).slice(0, 200),
      duration,
    });
  }

  return { status, body, headers, duration, passed };
}

async function run() {
  console.log('====================================================');
  console.log('🚀 STARTING FULL SYSTEM STRESS & ERROR HANDLING AUDIT');
  console.log(`Backend API:  ${API_BASE}`);
  console.log(`Frontend Web: ${WEB_BASE}`);
  console.log('====================================================\n');

  // 1. Inspect Security Headers on Root API
  console.log('--- Phase 1: Security Headers Inspection ---');
  const healthRes = await req(`${API_BASE}/api/health`, {}, 'concurrency_reads', 200);
  results.securityHeaders = {
    'x-dns-prefetch-control': healthRes.headers['x-dns-prefetch-control'],
    'x-frame-options': healthRes.headers['x-frame-options'],
    'strict-transport-security': healthRes.headers['strict-transport-security'],
    'x-download-options': healthRes.headers['x-download-options'],
    'x-content-type-options': healthRes.headers['x-content-type-options'],
    'content-security-policy': healthRes.headers['content-security-policy'] ? 'Configured' : 'Missing',
    'access-control-allow-origin': healthRes.headers['access-control-allow-origin'],
  };
  console.log('Security Headers checked:', results.securityHeaders);

  // 2. High-Concurrency Concurrent Read Requests
  console.log('\n--- Phase 2: High Concurrency Read Stress (150 concurrent requests) ---');
  const readEndpoints = [
    '/api/health',
    '/api/v1/content',
    '/api/v1/services',
    '/api/v1/courses',
    '/api/v1/portfolio',
    '/api/v1/team',
    '/api/v1/testimonials',
    '/api/v1/merchandise/catalog',
    '/api/v1/availability',
    '/api/v1/case-studies',
  ];

  const concurrentReads = [];
  for (let i = 0; i < 15; i++) {
    for (const ep of readEndpoints) {
      concurrentReads.push(req(`${API_BASE}${ep}`, {}, 'concurrency_reads', 200));
    }
  }
  await Promise.all(concurrentReads);
  console.log(`Dispatched ${concurrentReads.length} concurrent read requests. Completed.`);

  // 3. Frontend Pages Concurrent Requests
  console.log('\n--- Phase 3: Frontend Concurrency & Routes (40 concurrent requests) ---');
  const frontRoutes = [
    '/',
    '/services',
    '/services/branded-merchandise',
    '/courses',
    '/team',
    '/blog',
    '/case-studies',
    '/booking',
  ];
  const concurrentFront = [];
  for (let i = 0; i < 5; i++) {
    for (const route of frontRoutes) {
      concurrentFront.push(req(`${WEB_BASE}${route}`, {}, 'frontend_routes', 200));
    }
  }
  await Promise.all(concurrentFront);
  console.log(`Dispatched ${concurrentFront.length} frontend requests. Completed.`);

  // 4. Validation Rejection Tests (Malformed & Missing payloads)
  console.log('\n--- Phase 4: Validation & Error Handling (Multiple Malformed Payloads) ---');

  // Contact messages validation errors
  await req(`${API_BASE}/api/v1/contact-messages`, {
    method: 'POST',
    body: JSON.stringify({}),
  }, 'validation_rejections', 422);

  await req(`${API_BASE}/api/v1/contact-messages`, {
    method: 'POST',
    body: JSON.stringify({ name: 'A', email: 'invalid-email', message: 'Hi' }),
  }, 'validation_rejections', 422);

  // Booking validation errors
  await req(`${API_BASE}/api/v1/bookings`, {
    method: 'POST',
    body: JSON.stringify({ name: 'Test' }),
  }, 'validation_rejections', 422);

  // Leads validation errors
  await req(`${API_BASE}/api/v1/leads`, {
    method: 'POST',
    body: JSON.stringify({ name: 'Lead', email: 'lead@test.com' }), // missing projectType, etc.
  }, 'validation_rejections', 422);

  // Merchandise inquiry validation
  await req(`${API_BASE}/api/v1/merchandise/inquiries`, {
    method: 'POST',
    body: JSON.stringify({ email: 'bad-email', recipients: -5 }),
  }, 'validation_rejections', 422);

  // Unsubscribe validation
  await req(`${API_BASE}/api/v1/unsubscribe`, {
    method: 'POST',
    body: JSON.stringify({ email: 'not-an-email' }),
  }, 'validation_rejections', 422);

  // Data deletion request validation
  await req(`${API_BASE}/api/v1/privacy/delete-request`, {
    method: 'POST',
    body: JSON.stringify({ name: 'X', email: 'bad' }),
  }, 'validation_rejections', 422);

  // Non-existent slug for posts & case studies
  await req(`${API_BASE}/api/v1/posts/non-existent-slug-xyz`, {}, 'validation_rejections', 404);
  await req(`${API_BASE}/api/v1/case-studies/non-existent-slug-xyz`, {}, 'validation_rejections', 404);

  // Malformed JSON syntax in request body (must return 400 INVALID_JSON, never 500)
  await req(`${API_BASE}/api/v1/contact-messages`, {
    method: 'POST',
    body: '{ malformed json: missing quotes }',
  }, 'validation_rejections', 400);

  // 5. Anti-Spam / Honeypot Traps
  console.log('\n--- Phase 5: Honeypot & Bot Trapping (Simulating Spambots) ---');
  await req(`${API_BASE}/api/v1/contact-messages`, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Spam Bot',
      email: 'bot@example.com',
      message: 'Buy cheap watches and luxury goods!',
      website: 'http://spambot.com', // honeypot triggered
    }),
  }, 'honeypot_spam', 400);

  await req(`${API_BASE}/api/v1/bookings`, {
    method: 'POST',
    body: JSON.stringify({
      name: 'Bot Booking',
      email: 'bot@example.com',
      phone: '12345678',
      service: 'Web Development',
      date: '2026-10-25',
      preferredTime: '10:00 AM',
      website: 'http://bot.com', // honeypot
    }),
  }, 'honeypot_spam', 400);

  // 6. Security Boundaries & Authorization Checks
  console.log('\n--- Phase 6: Auth Boundaries & Security Protections ---');

  // Unauthorized admin access
  await req(`${API_BASE}/api/v1/admin/users`, {}, 'auth_boundaries', 401);
  await req(`${API_BASE}/api/v1/admin/invoices`, {}, 'auth_boundaries', 401);
  await req(`${API_BASE}/api/v1/admin/audit-logs`, {}, 'auth_boundaries', 401);
  await req(`${API_BASE}/api/v1/admin/dashboard`, {}, 'auth_boundaries', 401);
  await req(`${API_BASE}/api/v1/admin/reports/operational`, {}, 'auth_boundaries', 401);
  await req(`${API_BASE}/api/v1/admin/finance/summary`, {}, 'auth_boundaries', 401);

  // Invalid / forged JWT tokens
  await req(`${API_BASE}/api/v1/admin/dashboard`, {
    headers: { Authorization: 'Bearer this.is.a.forged.token' },
  }, 'auth_boundaries', 401);

  await req(`${API_BASE}/api/v1/auth/me`, {
    headers: { Authorization: 'Bearer expired-or-invalid' },
  }, 'auth_boundaries', 401);

  // Path traversal attacks on uploads
  console.log('\n--- Phase 7: Path Traversal Defenses ---');
  await req(`${API_BASE}/uploads/../../package.json`, {}, 'security_traversal', 404);
  await req(`${API_BASE}/uploads/..%2f..%2fpackage.json`, {}, 'security_traversal', 404);
  await req(`${API_BASE}/uploads/some-imaginary-file-12345.png`, {}, 'security_traversal', 404);

  // 8. Rate Limiter Burst Validation
  console.log('\n--- Phase 8: Rate Limiting Enforcement ---');
  // Attempt multiple failed logins in a burst
  let rateLimitedHit = false;
  for (let i = 0; i < 12; i++) {
    const res = await req(`${API_BASE}/api/v1/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: `test${i}@example.com`, password: 'wrongpassword' }),
    }, 'rate_limiting', [401, 429]);
    if (res.status === 429) {
      rateLimitedHit = true;
    }
  }
  console.log(`Rate limiter triggered 429: ${rateLimitedHit}`);

  // Summary and statistics
  const sorted = [...results.latencies].sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.50)] || 0;
  const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
  const p99 = sorted[Math.floor(sorted.length * 0.99)] || 0;
  const max = sorted[sorted.length - 1] || 0;
  const min = sorted[0] || 0;
  const avg = sorted.reduce((a, b) => a + b, 0) / (sorted.length || 1);

  const report = {
    testTimestamp: results.startedAt,
    totalRequests: results.totalRequests,
    breakdown: {
      success2xx: results.successful,
      handledError4xx: results.handledErrors,
      unexpectedError5xx: results.unexpectedErrors,
    },
    latencyMetrics: {
      minMs: min.toFixed(2),
      maxMs: max.toFixed(2),
      avgMs: avg.toFixed(2),
      p50Ms: p50.toFixed(2),
      p95Ms: p95.toFixed(2),
      p99Ms: p99.toFixed(2),
    },
    categoryResults: results.categories,
    failures: results.failures,
    securityHeaders: results.securityHeaders,
  };

  console.log('\n====================================================');
  console.log('📊 AUDIT EXECUTION SUMMARY');
  console.log(`Total Requests Sent:    ${report.totalRequests}`);
  console.log(`Successful (2xx):       ${report.breakdown.success2xx}`);
  console.log(`Handled Errors (4xx):   ${report.breakdown.handledError4xx}`);
  console.log(`Server Errors (5xx):    ${report.breakdown.unexpectedError5xx}`);
  console.log(`Latency p50:            ${report.latencyMetrics.p50Ms} ms`);
  console.log(`Latency p95:            ${report.latencyMetrics.p95Ms} ms`);
  console.log(`Failures/Anomalies:     ${report.failures.length}`);
  console.log('====================================================\n');

  fs.writeFileSync('scripts/audit-results.json', JSON.stringify(report, null, 2));
  console.log('Saved raw audit report to scripts/audit-results.json');
}

run().catch(console.error);
