async function inspectBFC() {
  const res = await fetch('https://bfc-bms.netlify.app');
  const html = await res.text();
  const regex = /["']([^"']+\.(?:png|webp|jpg|jpeg|svg|ico))["']/gi;
  const matches = new Set();
  let m;
  while ((m = regex.exec(html)) !== null) {
    matches.add(m[1]);
  }
  console.log('BFC matches:', Array.from(matches));

  // Also check if common paths like img/dashboard.png, img/hero.png, img/screenshot.png exist
  const candidates = [
    'img/logo.webp',
    'img/dashboard.png',
    'img/dashboard.webp',
    'img/preview.png',
    'img/hero.png',
    'img/hero.webp',
    'screenshot.png',
    'assets/dashboard.png'
  ];
  for (const c of candidates) {
    const url = `https://bfc-bms.netlify.app/${c}`;
    const r = await fetch(url);
    if (r.ok) {
      console.log(`Found BFC candidate asset: ${url} (${r.headers.get('content-type')})`);
    }
  }
}

inspectBFC().catch(console.error);

