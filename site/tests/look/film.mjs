// The page as a hand makes it move: a wheel turned notch by notch (or a finger on a phone), and every picture
// Chrome paints on the way, with its time and its place. A page may treat a jump as a link and show at once what
// a hand would see play: only this shows the play itself.
//
//   node film.mjs <url> <out> [--size 1440x900] [--from .3] [--to 1.2] [--notch 100] [--every 220] [--after 1500]
//        [--gap 70] [--lang fr] [--name turn]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const pw = await import(process.env.LOOK_PLAYWRIGHT ? pathToFileURL(process.env.LOOK_PLAYWRIGHT) : 'playwright');
const argv = process.argv.slice(2), [URL0, OUT] = argv, opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const [W, H] = opt('size', '1440x900').split('x').map(Number), from = +opt('from', '.3'), to = +opt('to', '1.2'), notch = +opt('notch', '100'), every = +opt('every', '220'), after = +opt('after', '1500'), gap = +opt('gap', '70'), lang = opt('lang', 'fr'), name = opt('name', 'film');
mkdirSync(OUT, { recursive: true });
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, colorScheme: 'dark' }), page = await cx.newPage();
await cx.route((u) => /^https?:/.test(u.protocol) && u.origin !== new URL(URL0).origin, (r) => r.abort('blockedbyclient'));
await page.goto(`${URL0}?lang=${lang}`, { waitUntil: 'load' }); await nap(1500);
await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), from * H); await nap(2200);
await page.mouse.move(W / 2, H / 2);
const cdp = await cx.newCDPSession(page), seen = [];
cdp.on('Page.screencastFrame', (f) => { seen.push([f.metadata.timestamp * 1000, f.metadata.scrollOffsetY, f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
const way = Math.sign(to - from), n = Math.max(1, Math.round(Math.abs(to - from) * H / notch));
for (let i = 0; i < n; i++) { await page.mouse.wheel(0, way * notch); await nap(every); }
await nap(after); await cdp.send('Page.stopScreencast');

const t0 = seen[0]?.[0] ?? 0, kept = []; for (const f of seen) if (!kept.length || f[0] - kept.at(-1)[0] >= gap) kept.push(f);
const cols = W > H ? 5 : 10, w = W > H ? 384 : 190, per = cols * (W > H ? 8 : 4), desk = await browser.newPage();
for (let p = 0; p * per < kept.length; p++) {
  await desk.setViewportSize({ width: cols * (w + 8) + 8, height: 400 });
  await desk.setContent(`<body style="margin:0;background:#3a3a40;color:#ffd27a;font:12px/17px system-ui"><div style="font:600 16px system-ui;color:#fff;padding:8px 10px 0">${name} · ${W} × ${H} · from ${from} to ${to}, ${notch} px every ${every} ms</div><div style="display:grid;grid-template-columns:repeat(${cols},${w}px);gap:8px;padding:8px">${kept.slice(p * per, (p + 1) * per).map(([t, y, b]) => `<div>${Math.round(t - t0)} ms · ${(y / H).toFixed(2)}<img style="display:block;width:${w}px" src="data:image/jpeg;base64,${b}"></div>`).join('')}</div>`);
  await desk.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  writeFileSync(join(OUT, `film-${name}-${W}x${H}-${p + 1}.jpg`), await desk.screenshot({ type: 'jpeg', quality: 88, fullPage: true }));
}
console.log(`${name}: ${seen.length} pictures painted, ${kept.length} kept`);
await browser.close();
