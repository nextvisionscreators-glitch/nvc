/**
 * Frontend smoke test: does the app actually render?
 *
 * The blank-homepage bug (an undefined FILTERS constant in Portfolio) passed
 * the production build and all 44 unit tests, because none of them ever
 * mounted a page. One component throwing unmounts the whole React tree, so
 * the only reliable check is to load the real pages in a real browser and
 * assert that #root has content and the console is clean.
 *
 *   node scripts/smoke.mjs [baseUrl]
 *
 * Needs Chrome or Edge installed; skips with a clear message if neither is.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const BASE = process.argv[2] || 'http://localhost:5173';
const PORT = 9315;

const PAGES = [
  { path: '/', mustContain: ['Our Services', 'Our Portfolio'] },
  { path: '/services', mustContain: ['Our Services'] },
  { path: '/services/business-management-systems', mustContain: ['Business Management Systems', 'Smart Business Operations'] },
  { path: '/services/branded-merchandise', mustContain: ['Branded Merchandise'] },
  { path: '/courses', mustContain: ['Academy Courses'] },
  { path: '/team', mustContain: ['Team'] },
  { path: '/blog', mustContain: ['Blog'] },
  { path: '/case-studies', mustContain: [] },
  { path: '/booking', mustContain: [] },
  { path: '/admin/login', mustContain: [] },
  { path: '/this-route-does-not-exist', mustContain: [] },
];

const CHROME_PATHS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

const browser = CHROME_PATHS.find((p) => fs.existsSync(p));
if (!browser) {
  console.log('SKIP: no Chrome or Edge found; frontend smoke test not run.');
  process.exit(0);
}

const reachable = (url) => new Promise((resolve) => {
  const { hostname, port } = new URL(url);
  const sock = net.connect({ host: hostname, port: Number(port) || 80 });
  sock.setTimeout(2000);
  sock.on('connect', () => { sock.destroy(); resolve(true); });
  sock.on('error', () => resolve(false));
  sock.on('timeout', () => { sock.destroy(); resolve(false); });
});

if (!(await reachable(BASE))) {
  console.error(`FAIL: nothing is serving ${BASE}. Start it with "npm run dev" first.`);
  process.exit(1);
}

// An absolute path in the OS temp dir: Chrome on Windows rejects some
// relative --user-data-dir values and exits without starting.
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'nvc-smoke-'));
const proc = spawn(browser, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });

const cleanup = () => {
  try { proc.kill(); } catch { /* already gone */ }
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* best effort */ }
};
process.on('exit', cleanup);

/** Wait for the DevTools endpoint to answer. */
const waitForDevTools = async () => {
  for (let i = 0; i < 50; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return true;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
};

if (!(await waitForDevTools())) {
  console.error('FAIL: the browser did not start.');
  cleanup();
  process.exit(1);
}

/** Load one page and report what rendered and what went wrong. */
async function check(page) {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${BASE}${page.path}`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  const errors = [];
  let id = 0;
  const pending = new Map();

  const send = (method, params = {}) => new Promise((resolve) => {
    const msgId = ++id;
    pending.set(msgId, resolve);
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });

  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      errors.push(d.exception?.description?.split('\n')[0] || d.text);
    }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      errors.push(m.params.args.map((a) => a.description || a.value).join(' ').split('\n')[0]);
    }
  };

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: `${BASE}${page.path}` });
  await new Promise((r) => setTimeout(r, 3500));

  const res = await send('Runtime.evaluate', {
    expression: `JSON.stringify({
      html: (document.getElementById('root')||{}).innerHTML ? document.getElementById('root').innerHTML.length : 0,
      text: document.body.innerText.slice(0, 20000)
    })`,
    returnByValue: true,
  });

  ws.close();
  await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`);

  const { html, text } = JSON.parse(res.result.value);
  const missing = page.mustContain.filter((needle) => !text.includes(needle));
  // React Router's v7 upgrade notices are informational, not defects.
  const real = errors.filter((e) => e && !/Future Flag|React Router/i.test(e));

  return { html, missing, errors: real };
}

let failed = 0;
console.log(`\nFrontend smoke test against ${BASE}\n`);

for (const page of PAGES) {
  let r;
  try {
    r = await check(page);
  } catch (err) {
    console.log(`  FAIL  ${page.path.padEnd(28)} could not load: ${err.message}`);
    failed += 1;
    continue;
  }

  const problems = [];
  if (r.html < 500) problems.push(`#root nearly empty (${r.html} bytes) — the page did not render`);
  for (const m of r.missing) problems.push(`missing expected text: "${m}"`);
  for (const e of r.errors) problems.push(`console error: ${e}`);

  if (problems.length) {
    failed += 1;
    console.log(`  FAIL  ${page.path.padEnd(28)}`);
    for (const p of problems) console.log(`          ${p}`);
  } else {
    console.log(`  ok    ${page.path.padEnd(28)} ${r.html} bytes rendered`);
  }
}

cleanup();
console.log(failed ? `\n${failed} page(s) failed.\n` : '\nAll pages rendered cleanly.\n');
process.exit(failed ? 1 : 0);
