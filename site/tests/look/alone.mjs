// Words left alone: every paragraph, line and title that ends on one single word on its line, at the 18 sizes, in
// French and English. Says the words and the sizes; closed questions and hidden copies are left out.
//
//   node alone.mjs <url> [firefox|webkit|chromium]
import { pathToFileURL } from 'node:url';
const pw = await import(pathToFileURL(process.env.LOOK_PLAYWRIGHT));
const [url, engine = 'firefox'] = process.argv.slice(2), nap = (n) => new Promise((r) => setTimeout(r, n));
const b = await pw[engine].launch(engine === 'chromium' ? { executablePath: '/usr/bin/google-chrome' } : {});
const sizes = [[360, 640], [375, 667], [390, 844], [430, 932], [844, 390], [768, 1024], [820, 1180], [1024, 1366], [1024, 768], [1180, 820], [1366, 1024], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440], [720, 450], [640, 360]];
const seen = new Map();
for (const lang of ['fr', 'en']) for (const [w, h] of sizes) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1440 && w !== 1280 }), p = await c.newPage();
  await p.route('**/*', (r) => (new URL(r.request().url()).hostname === 'localhost' ? r.continue() : r.abort()));
  await p.goto(`${url}?lang=${lang}`, { waitUntil: 'load' }); await nap(500);
  const found = await p.evaluate(() => {
    const out = [];
    for (const n of document.querySelectorAll('main p, main li, main h2, main h3, main dt, main dd, .st-bubble, footer a')) {
      if (n.closest('#st-mess, .st-mess, [aria-hidden="true"]') && !n.closest('.st-bubble') || n.offsetWidth < 90 || (n.closest('details') && !n.closest('details').open && !n.closest('summary')) || n.querySelector('p, li, h2, h3')) continue;
      const words = []; const walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) { const t = walk.currentNode; if (!t.parentElement.offsetWidth) continue; for (const m of t.data.matchAll(/[^ \n\t]+/g)) { const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); const q = r.getClientRects()[0]; if (q && q.width) words.push({ s: m[0], y: q.top + q.height / 2, f: q.height }); } }
      if (words.length < 4) continue;
      const last = words.at(-1), line = words.filter((k) => Math.abs(k.y - last.y) < last.f * .6);
      const letters = line.map((k) => k.s).join(' ');
      if (line.length === 1 && !/\u00a0/.test(letters) && letters.length < 16) out.push(words.slice(-4).map((k) => k.s).join(' '));
    }
    return [...new Set(out)];
  });
  for (const t of found) { const k = `${lang} … ${t}`; seen.set(k, [...(seen.get(k) || []), `${w}x${h}`]); }
  await c.close();
}
console.log(engine, seen.size ? '' : 'nothing alone'); for (const [k, v] of seen) console.log(`  ${k}  ·  ${v.join(' ')}`);
await b.close();
