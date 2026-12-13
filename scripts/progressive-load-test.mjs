/**
 * Progressive Load Testing Script for NVC Full-Stack Platform
 * Tests concurrency at 100, 250, 500, and 1,000 virtual users.
 * Measures: Duration, Total Requests, RPS, p50, p95, p99, Max, 2xx/4xx/5xx/Failures.
 */

import http from 'node:http';

const TARGETS = [
  { name: 'API /content', url: 'http://localhost:3001/api/v1/content' },
  { name: 'API /merchandise/catalog', url: 'http://localhost:3001/api/v1/merchandise/catalog' },
  { name: 'Frontend /', url: 'http://localhost:5173/' },
];

const CONCURRENCY_STEPS = [100, 250, 500, 1000];
const TEST_DURATION_MS = 6000; // 6 seconds per tier

async function runTier(concurrency, durationMs) {
  const agent = new http.Agent({ keepAlive: true, maxSockets: concurrency + 50 });
  const latencies = [];
  let successCount = 0;
  let clientErrCount = 0;
  let serverErrCount = 0;
  let failCount = 0;

  const startTime = Date.now();
  const endTime = startTime + durationMs;

  let activeRequests = 0;
  let totalDispatched = 0;

  async function worker() {
    while (Date.now() < endTime) {
      const target = TARGETS[totalDispatched % TARGETS.length];
      totalDispatched++;
      activeRequests++;

      const reqStart = performance.now();
      try {
        const res = await fetch(target.url, {
          agent,
          headers: { 'Connection': 'keep-alive' },
          signal: AbortSignal.timeout(4000),
        });
        const elapsed = performance.now() - reqStart;
        latencies.push(elapsed);

        if (res.status >= 200 && res.status < 300) {
          successCount++;
        } else if (res.status >= 400 && res.status < 500) {
          clientErrCount++;
        } else if (res.status >= 500) {
          serverErrCount++;
        }
        await res.text(); // drain body
      } catch (err) {
        const elapsed = performance.now() - reqStart;
        latencies.push(elapsed);
        failCount++;
      } finally {
        activeRequests--;
      }
    }
  }

  // Launch initial concurrent workers
  const workers = [];
  for (let i = 0; i < concurrency; i++) {
    workers.push(worker());
  }

  await Promise.all(workers);
  const actualDurationMs = Date.now() - startTime;

  latencies.sort((a, b) => a - b);
  const total = latencies.length;
  const p50 = total ? latencies[Math.floor(total * 0.50)] : 0;
  const p95 = total ? latencies[Math.floor(total * 0.95)] : 0;
  const p99 = total ? latencies[Math.floor(total * 0.99)] : 0;
  const max = total ? latencies[total - 1] : 0;
  const rps = total / (actualDurationMs / 1000);

  return {
    concurrency,
    durationSec: (actualDurationMs / 1000).toFixed(2),
    totalRequests: total,
    rps: rps.toFixed(1),
    p50: p50.toFixed(2),
    p95: p95.toFixed(2),
    p99: p99.toFixed(2),
    max: max.toFixed(2),
    status2xx: successCount,
    status4xx: clientErrCount,
    status5xx: serverErrCount,
    networkErrors: failCount,
  };
}

async function main() {
  console.log('================================================================');
  console.log('🚀 NVC REALISTIC PROGRESSIVE LOAD TESTING');
  console.log('Targeting: API (3001) and Frontend (5173)');
  console.log('Steps: ' + CONCURRENCY_STEPS.join(', ') + ' Concurrent Users');
  console.log('Duration per step: ' + (TEST_DURATION_MS / 1000) + 's');
  console.log('================================================================\n');

  const results = [];

  for (const concurrency of CONCURRENCY_STEPS) {
    process.stdout.write(`Executing Tier: ${concurrency} Concurrent VUs... `);
    const result = await runTier(concurrency, TEST_DURATION_MS);
    results.push(result);
    console.log(`Done! Requests: ${result.totalRequests}, RPS: ${result.rps}, p50: ${result.p50}ms, p95: ${result.p95}ms, 5xx: ${result.status5xx}, Errs: ${result.networkErrors}`);
    // Brief cool-down between tiers
    await new Promise((r) => setTimeout(r, 1500));
  }

  console.log('\n================================================================');
  console.log('📊 PROGRESSIVE LOAD TEST FINAL RESULTS MATRIX');
  console.log('================================================================');
  console.table(results);

  import('node:fs').then((fs) => {
    fs.writeFileSync('scripts/load-test-results.json', JSON.stringify(results, null, 2));
    console.log('Results saved to scripts/load-test-results.json');
  });
}

main().catch(console.error);

