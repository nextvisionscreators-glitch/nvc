import { performance } from 'node:perf_hooks';

const API_BASE = 'http://localhost:3001';
const WEB_BASE = 'http://localhost:5173';

console.log('====================================================');
console.log('⚡ SIMULATING REAL-WORLD CONCURRENT USER LOAD (50 CONCURRENT USERS)');
console.log('====================================================');

const stats = {
  total: 0,
  success: 0,
  failed: 0,
  handled4xx: 0,
  latencies: [],
  endpointStats: {},
};

async function timedFetch(url, opts = {}, expectedStatus = null) {
  const start = performance.now();
  stats.total++;
  const urlKey = url.replace(/http:\/\/[^/]+/, '');
  if (!stats.endpointStats[urlKey]) {
    stats.endpointStats[urlKey] = { count: 0, errors: 0, latencies: [] };
  }
  const ep = stats.endpointStats[urlKey];
  ep.count++;

  try {
    const res = await fetch(url, opts);
    const duration = performance.now() - start;
    stats.latencies.push(duration);
    ep.latencies.push(duration);

    if (res.status >= 500) {
      stats.failed++;
      ep.errors++;
      return { ok: false, status: res.status, duration };
    } else if (res.status >= 400) {
      stats.handled4xx++;
      return { ok: true, status: res.status, duration };
    } else {
      stats.success++;
      return { ok: true, status: res.status, duration };
    }
  } catch (err) {
    const duration = performance.now() - start;
    stats.failed++;
    ep.errors++;
    return { ok: false, error: err.message, duration };
  }
}

// User Persona 1: Casual Visitor Browsing Homepage, FAQs & Portfolio
async function simulateCasualVisitor(userId) {
  await timedFetch(`${WEB_BASE}/`);
  await timedFetch(`${API_BASE}/api/health`);
  await timedFetch(`${API_BASE}/api/v1/content`);
  await timedFetch(`${API_BASE}/api/v1/services`);
  await timedFetch(`${API_BASE}/api/v1/portfolio`);
  await timedFetch(`${API_BASE}/api/v1/testimonials`);
  await timedFetch(`${API_BASE}/api/v1/case-studies`);
}

// User Persona 2: Merchandise Catalog Shopper
async function simulateMerchShopper(userId) {
  await timedFetch(`${WEB_BASE}/services/branded-merchandise`);
  await timedFetch(`${API_BASE}/api/v1/merchandise/catalog`);
  await timedFetch(`${API_BASE}/api/v1/products`);
}

// User Persona 3: Student Academy Visitor
async function simulateStudent(userId) {
  await timedFetch(`${WEB_BASE}/courses`);
  await timedFetch(`${API_BASE}/api/v1/courses`);
  await timedFetch(`${API_BASE}/api/v1/availability`);
}

// User Persona 4: Blog & Case Study Reader
async function simulateReader(userId) {
  await timedFetch(`${WEB_BASE}/blog`);
  await timedFetch(`${API_BASE}/api/v1/posts`);
  await timedFetch(`${WEB_BASE}/case-studies`);
}

// User Persona 5: Portal User trying sign-in
async function simulatePortalUser(userId) {
  await timedFetch(`${API_BASE}/api/v1/client/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: `CLIENT-${userId}`, accessCode: 'INVALID' }),
  });
}

// User Persona 6: Malformed Input Bot (testing stability against corrupt payloads)
async function simulateMalformedBot(userId) {
  await timedFetch(`${API_BASE}/api/v1/contact-messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{ corrupt json }',
  });
}

async function runLoadSimulation() {
  const t0 = performance.now();
  const CONCURRENT_USERS = 50;

  console.log(`Spinning up ${CONCURRENT_USERS} simultaneous user sessions...`);

  const userTasks = [];
  for (let i = 0; i < CONCURRENT_USERS; i++) {
    const task = (async () => {
      await simulateCasualVisitor(i);
      if (i % 2 === 0) await simulateMerchShopper(i);
      if (i % 3 === 0) await simulateStudent(i);
      if (i % 4 === 0) await simulateReader(i);
      if (i % 5 === 0) await simulatePortalUser(i);
      if (i % 10 === 0) await simulateMalformedBot(i);
    })();
    userTasks.push(task);
  }

  await Promise.all(userTasks);
  const totalDuration = performance.now() - t0;

  stats.latencies.sort((a, b) => a - b);
  const p50 = stats.latencies[Math.floor(stats.latencies.length * 0.50)] || 0;
  const p95 = stats.latencies[Math.floor(stats.latencies.length * 0.95)] || 0;
  const p99 = stats.latencies[Math.floor(stats.latencies.length * 0.99)] || 0;
  const avg = stats.latencies.reduce((a, b) => a + b, 0) / (stats.latencies.length || 1);
  const reqPerSec = (stats.total / (totalDuration / 1000)).toFixed(1);

  console.log('\n========================================');
  console.log('📈 SIMULATION PERFORMANCE REPORT');
  console.log('========================================');
  console.log(`Total Requests:         ${stats.total}`);
  console.log(`Successful (2xx):       ${stats.success}`);
  console.log(`Handled Client (4xx):   ${stats.handled4xx}`);
  console.log(`Server Errors (5xx):    ${stats.failed}`);
  console.log(`Total Elapsed Time:     ${totalDuration.toFixed(2)} ms`);
  console.log(`Throughput:             ${reqPerSec} req/sec`);
  console.log(`Average Latency:        ${avg.toFixed(2)} ms`);
  console.log(`Median Latency (p50):   ${p50.toFixed(2)} ms`);
  console.log(`95th Percentile (p95):  ${p95.toFixed(2)} ms`);
  console.log(`99th Percentile (p99):  ${p99.toFixed(2)} ms`);
  console.log('========================================');

  if (stats.failed > 0) {
    console.error(`❌ Load test found ${stats.failed} server errors!`);
    process.exit(1);
  } else {
    console.log('✅ System passed load simulation with 0 server errors.');
  }
}

runLoadSimulation().catch(console.error);
