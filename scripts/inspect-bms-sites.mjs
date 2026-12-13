import https from 'node:https';

async function checkSite(url) {
  const res = await fetch(url);
  const html = await res.text();
  console.log(`\n=== Inspection: ${url} ===`);
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1];
  console.log('Title:', title);
  
  const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1];
  console.log('og:image:', ogImg);

  const favicon = html.match(/<link[^>]+rel=["'](?:icon|shortcut icon)["'][^>]+href=["']([^"']+)["']/i)?.[1];
  console.log('favicon:', favicon);

  // Look for any logo or screenshot images in html
  const imgs = Array.from(html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)).map(m => m[1]);
  console.log('Found images (first 10):', imgs.slice(0, 10));
}

async function main() {
  await checkSite('https://bfc-bms.netlify.app');
  await checkSite('https://pmc-bms.netlify.app');
}

main().catch(console.error);

