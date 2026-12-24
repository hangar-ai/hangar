// The eye's instrument: opens a page in Chrome, WebKit and Firefox, at every size, in both languages, at close
// steps of scroll, both ways; makes contact sheets to look at, and writes what a machine finds by itself.
//
//   node look.mjs <url> <out> [--engines chrome,webkit,firefox] [--sizes phones,tablets,computers|390x844,…]
//        [--langs fr,en] [--step .25] [--from 0] [--until 6] [--forth] [--tag name]
//        [--do shots,gestures,passes,pace] [--path "?lang={lang}"] [--noise "#st-mess"] [--reduced]
//
// Playwright is not a dependency of the site: LOOK_PLAYWRIGHT is the path of its index.mjs.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const pw = await import(process.env.LOOK_PLAYWRIGHT ? pathToFileURL(process.env.LOOK_PLAYWRIGHT) : 'playwright');
const argv = process.argv.slice(2), [URL0, OUT] = argv;
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]?.startsWith('--') || argv[i + 1] === undefined ? true : argv[i + 1]; };
const GROUPS = {
  phones: ['360x640', '375x667', '390x844', '430x932', '844x390'],
  tablets: ['768x1024', '820x1180', '1024x1366', '1024x768', '1180x820', '1366x1024'],
  computers: ['1280x720', '1440x900', '1920x1080', '2560x1440', '3440x1440'],
  zoom: ['720x450', '640x360'], // 200 % on 1440 × 900 and 1280 × 720
};
const sizes = opt('sizes', 'phones,tablets,computers,zoom').split(',').flatMap((s) => GROUPS[s] ?? [s]);
const engines = opt('engines', 'chrome').split(','), langs = opt('langs', 'fr,en').split(','), step = +opt('step', '.25');
const doing = opt('do', 'shots').split(','), path = opt('path', '?lang={lang}'), noise = opt('noise', '#st-mess'), reduced = argv.includes('--reduced');
const until = opt('until', null), from = +opt('from', '0'), PROBE = readFileSync(join(HERE, 'probe.js'), 'utf8');
mkdirSync(OUT, { recursive: true });

const touchy = (s) => GROUPS.phones.includes(s) || GROUPS.tablets.includes(s);
const CHROME = { executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] };
const open = (e) => (e === 'chrome' ? pw.chromium.launch(CHROME) : pw[e].launch());
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const report = [];
const note = (at, kind, what, extra = '') => report.push({ ...at, kind, what, extra });

// ---- a page of our own, to compare pictures and lay out the sheets
const desk = await pw.chromium.launch(CHROME), helper = await desk.newPage();
await helper.setContent('<body style="margin:0;background:#3a3a40"></body>');
await helper.evaluate(() => {
  const read = async (b64) => { const i = new Image(); i.src = `data:image/jpeg;base64,${b64}`; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
  window.differ = async (a, b) => { const [x, y] = [await read(a), await read(b)]; if (x.width !== y.width || x.height !== y.height) return 100; let n = 0, box = [1e9, 1e9, 0, 0]; for (let i = 0; i < x.data.length; i += 4) if (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]) > 54) { n++; const p = i / 4, u = p % x.width, v = (p / x.width) | 0; box = [Math.min(box[0], u), Math.min(box[1], v), Math.max(box[2], u), Math.max(box[3], v)]; } return { part: 100 * n / (x.width * x.height), box }; };
  const lum = (r, g, b) => { const f = (v) => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  window.contrast = async (img, inks, k) => { const d = await read(img); return inks.map((x) => { const L = lum(...x.c), all = []; for (const r of x.rects) for (let v = Math.ceil(r[1] * k); v < r[3] * k; v += 2) for (let u = Math.ceil(r[0] * k); u < r[2] * k; u += 2) { const i = (v * d.width + u) * 4, q = [0, 1, 2].map((j) => d.data[i + j]); all.push([lum(...q), q]); } if (!all.length) return null; all.sort((a, b) => a[0] - b[0]); const worst = all[Math.floor(all.length * (L > .3 ? .97 : .03))], mix = x.c.map((c, j) => c * x.a + worst[1][j] * (1 - x.a)), M = lum(...mix); const ratio = (Math.max(M, worst[0]) + .05) / (Math.min(M, worst[0]) + .05); return { t: x.t, w: x.w, big: x.big, ratio: Math.round(ratio * 100) / 100 }; }).filter(Boolean); };
});
const differ = (a, b) => helper.evaluate(([x, y]) => window.differ(x, y), [a.toString('base64'), b.toString('base64')]);
async function sheet(file, shots, title, cols, w) {
  await helper.setViewportSize({ width: cols * (w + 10) + 10, height: 400 });
  await helper.evaluate(async ([list, title, cols, w]) => {
    document.body.innerHTML = `<div style="font:600 17px system-ui;color:#fff;padding:9px 12px 0">${title}</div><div style="display:grid;grid-template-columns:repeat(${cols},${w}px);gap:10px;padding:8px 10px 10px">${list.map(([l, b]) => `<div style="font:13px/18px system-ui;color:#ffd27a">${l}<img style="display:block;width:${w}px" src="data:image/jpeg;base64,${b}"></div>`).join('')}</div>`;
    await Promise.all([...document.images].map((i) => i.decode()));
  }, [shots, title, cols, w]);
  writeFileSync(join(OUT, file), await helper.screenshot({ type: 'jpeg', quality: 86, fullPage: true }));
}

// A phone says that it is one: the page may offer it something else than an installer.
const PHONE = { chrome: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36', webkit: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1', firefox: 'Mozilla/5.0 (Android 16; Mobile; rv:162.0) Gecko/162.0 Firefox/162.0' };
const TABLET = { chrome: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', webkit: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15', firefox: 'Mozilla/5.0 (Android 16; Tablet; rv:162.0) Gecko/162.0 Firefox/162.0' };
async function visit(browser, engine, size, lang, more = {}) {
  const [width, height] = size.split('x').map(Number), t = touchy(size);
  const cx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: more.scale ?? (t ? 2 : 1), hasTouch: t, ...(engine === 'firefox' ? {} : { isMobile: t }), ...(t ? { userAgent: (GROUPS.phones.includes(size) ? PHONE : TABLET)[engine] } : {}), locale: lang === 'fr' ? 'fr-FR' : 'en-GB', colorScheme: 'dark', reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await cx.newPage(), at = { engine, size, lang }, net = { bytes: 0, list: [] };
  page.on('console', (m) => { if (/error|warning/.test(m.type()) && !/ERR_BLOCKED_BY_CLIENT|Cross-Origin Request Blocked|due to access control|CORS|scroll-linked positioning/.test(m.text())) note(at, `console ${m.type()}`, m.text().slice(0, 200)); });
  page.on('pageerror', (e) => note(at, 'script error', String(e.message).slice(0, 200)));
  page.on('requestfailed', (r) => { if (new URL(r.url()).origin === new URL(URL0).origin && !/ERR_ABORTED|BLOCKED_BY_CLIENT|cancel/i.test(r.failure()?.errorText ?? '')) note(at, 'request failed', r.url()); });
  page.on('response', (r) => { const u = r.url(); if (r.status() >= 400) note(at, `answer ${r.status()}`, u); net.list.push(r); });
  // Nothing leaves this computer: a request to another origin is written down, and refused.
  await cx.route((u) => /^https?:/.test(u.protocol) && u.origin !== new URL(URL0).origin, (r) => { note(at, 'another origin (refused here)', r.request().url().split('?')[0]); return r.abort('blockedbyclient'); });
  await page.addInitScript(PROBE);
  await page.goto(URL0 + path.replaceAll('{lang}', lang), { waitUntil: 'load' });
  await nap(more.settle ?? 2400);
  return { cx, page, at, net };
}
const shoot = (page) => page.screenshot({ type: 'jpeg', quality: 84, scale: 'css', animations: 'allow' });
const to = async (page, y) => { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await nap(160); return page.evaluate(() => window.__look.rest()); };

async function shots(browser, engine, size, lang) {
  const { cx, page, at } = await visit(browser, engine, size, lang), [W, H] = size.split('x').map(Number);
  const total = await page.evaluate(() => document.scrollingElement.scrollHeight - innerHeight), last = until ? Math.min(total, +until * H) : total;
  const stops = []; for (let y = from * H; y < last; y += step * H) stops.push(Math.round(y)); stops.push(Math.round(last));
  const forth = [], seen = new Map();
  const log = (y, f) => { const key = `${f.kind}|${f.what}|${f.where}`, s = +(y / H).toFixed(2), o = seen.get(key); if (o) { o.from = Math.min(o.from, s); o.to = Math.max(o.to, s); } else seen.set(key, { ...f, from: s, to: s }); };
  for (const y of stops) {
    const r = await to(page, y); if (r === -1) log(y, { kind: 'never at rest', what: 'still moving 2.6 s after the scroll', where: '', extra: '' });
    const b = await shoot(page); forth.push([y, b]);
    for (const f of await page.evaluate((o) => window.__look.look(o), { touch: touchy(size), noise })) log(y, f);
    const inks = await page.evaluate(() => window.__look.inks());
    if (inks.length) {
      await page.evaluate(() => window.__look.bare(true)); const bare = await shoot(page); await page.evaluate(() => window.__look.bare(false));
      for (const c of await helper.evaluate(([i, x]) => window.contrast(i, x, 1), [bare.toString('base64'), inks])) if (c.ratio < (c.big ? 3 : 4.5)) log(y, { kind: 'contrast', what: c.t, where: c.w, extra: `${c.ratio}` });
    }
  }
  if (!argv.includes('--forth')) for (let i = stops.length - 1; i >= 0; i--) { await to(page, stops[i]); const d = await differ(forth[i][1], await shoot(page)); if (d.part > .35) log(stops[i], { kind: 'not the same coming back', what: `${d.part.toFixed(1)} % of the picture`, where: '', extra: `box ${d.box}` }); }
  for (const f of seen.values()) report.push({ ...at, ...f });
  const cols = W > H ? 3 : W < 500 ? 7 : 5, w = W > H ? 640 : W < 500 ? 270 : 380, per = cols * (W > H ? 4 : W < 500 ? 2 : 3);
  for (let p = 0; p * per < forth.length; p++) await sheet(`${engine}-${size}-${lang}${reduced ? '-still' : ''}-${p + 1}.jpg`, forth.slice(p * per, (p + 1) * per).map(([y, b]) => [(y / H).toFixed(2), b.toString('base64')]), `${engine} ${size} ${lang}`, cols, w);
  await cx.close();
}

// The hard gestures: whatever one does, the picture at a place is the picture of that place.
async function gestures(browser, engine, size, lang) {
  const { cx, page, at } = await visit(browser, engine, size, lang, { scale: 1 }), [W, H] = size.split('x').map(Number), pics = [];
  // A page whose length is only known once it has been seen: walk it first.
  const long = () => page.evaluate(() => document.scrollingElement.scrollHeight - innerHeight), before = await long();
  for (let y = 0; y < await long(); y += H) await to(page, y);
  const total = await long(); if (Math.abs(total - before) > 40) note({ ...at }, 'the page changes its length while one reads it', `${before} → ${total} px`);
  const mids = [.22, .5, .74].map((f) => Math.round(total * f));
  const truth = new Map(); for (const y of [0, ...mids, total]) { await to(page, y); truth.set(y, await shoot(page)); }
  const same = async (name, y, wait = true) => { if (wait) await page.evaluate(() => window.__look.rest()); const b = await shoot(page), d = await differ(truth.get(y), b), where = await page.evaluate(() => Math.round(scrollY)); const bad = d.part > .5 || Math.abs(where - y) > 2; pics.push([`${bad ? '✗' : '✓'} ${name} ${d.part?.toFixed(2)} % at ${where}/${y}`, b.toString('base64')]); if (bad) note({ ...at, from: +(y / H).toFixed(2) }, `gesture: ${name}`, `${d.part?.toFixed(1)} % differs`, `scroll ${where}, expected ${y}`); };
  await to(page, 0); await page.keyboard.press('End'); await nap(1400); await same('End key', total);
  await page.keyboard.press('Home'); await nap(1400); await same('Home key', 0);
  if (!touchy(size) || engine === 'chrome') { for (let i = 0; i < 26; i++) { await page.mouse.wheel(0, H * .35); await nap(9); } await nap(700); await to(page, mids[1]); await same('after a fast wheel', mids[1]); }
  for (const y of mids) { await to(page, y); await nap(1500); await page.reload({ waitUntil: 'load' }); await nap(2600); await same('reload in the middle', y); }
  await to(page, mids[1]);
  const other = await cx.newPage(); await other.goto('about:blank'); await other.bringToFront(); await nap(1500); await page.bringToFront(); await nap(300); await other.close(); await same('back from another tab', mids[1]);
  const vs = page.viewportSize();
  for (const y of mids.slice(0, 2)) for (const [name, w, h] of touchy(size) ? [['rotation and back', H, W], ['address bar and back', W, H - 84]] : [['resize and back', Math.round(W * .7), H], ['narrow and back', 420, H]]) {
    await to(page, y); const f = await page.evaluate(() => scrollY / (document.scrollingElement.scrollHeight - innerHeight)); await page.setViewportSize({ width: w, height: h }); await nap(500); await page.evaluate(() => window.__look.rest());
    const g = await page.evaluate(() => scrollY / (document.scrollingElement.scrollHeight - innerHeight)); pics.push([`${name}, during (${f.toFixed(3)} → ${g.toFixed(3)})`, (await shoot(page)).toString('base64')]);
    if (Math.abs(f - g) > .03) note({ ...at }, `gesture: ${name}`, 'the place in the story is lost', `${f.toFixed(3)} → ${g.toFixed(3)} of the page`);
    await page.setViewportSize(vs); await nap(400); await to(page, y); await same(name, y);
  }
  for (const id of await page.evaluate(() => [...document.querySelectorAll('main [id], footer[id]')].filter((e) => e.matches('section, article')).map((e) => e.id).slice(0, 9))) {
    await to(page, 0); await page.evaluate((i) => { location.hash = i; }, id); await nap(900); await page.evaluate(() => window.__look.rest());
    const y = await page.evaluate(() => Math.round(scrollY)), b = await shoot(page); pics.push([`link #${id} → ${(y / H).toFixed(2)}`, b.toString('base64')]);
  }
  await sheet(`gestures-${engine}-${size}-${lang}.jpg`, pics, `gestures · ${engine} ${size} ${lang}`, W > H ? 4 : 8, W > H ? 480 : 230);
  await cx.close();
}

// What plays by itself between two places: pictures as fast as they come, with their time. --passes 0>.06,.96>1.02
async function passes(browser, engine, size, lang) {
  const { cx, page } = await visit(browser, engine, size, lang, { scale: 1 }), [W, H] = size.split('x').map(Number), pics = [];
  for (const [a, b] of String(opt('passes', '0>.06,.96>1.02')).split(',').map((p) => p.split('>').map(Number))) {
    await to(page, Math.round(a * H)); await nap(400);
    await page.evaluate((y) => { scrollTo({ top: y, behavior: 'instant' }); }, Math.round(b * H)); const t0 = Date.now(), run = [];
    while (Date.now() - t0 < +opt('for', '1500')) { const t = Date.now() - t0; run.push([t, await shoot(page)]); }
    const kept = [run[0]]; for (const r of run.slice(1)) if ((await differ(kept.at(-1)[1], r[1])).part > .05) kept.push(r);
    pics.push(...kept.map(([t, x], i) => [`${i ? '' : `${a} → ${b} · `}${t} ms`, x.toString('base64')]));
  }
  const cols = W > H ? 4 : 8, w = W > H ? 480 : 240, per = cols * (W > H ? 6 : 4);
  for (let p = 0; p * per < pics.length; p++) await sheet(`plays-${engine}-${size}-${lang}-${p + 1}.jpg`, pics.slice(p * per, (p + 1) * per), `what plays · ${engine} ${size} ${lang}`, cols, w);
  await cx.close();
}

// How it runs: images per second, late ones, shifts, weight, first words on a slow line. Chrome only.
async function pace(browser, size, lang) {
  for (const slow of [1, 4]) {
    const { cx, page, at } = await visit(browser, 'chrome', size, lang, { scale: touchy(size) ? 3 : 2 }), cdp = await cx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
    const r = await page.evaluate(async (until) => {
      let shift = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) shift += e.value; }).observe({ type: 'layout-shift', buffered: true });
      const t = [], D = Math.min(document.scrollingElement.scrollHeight - innerHeight, until ? until * innerHeight : 1e9), T = Math.min(24000, 1500 * D / innerHeight); let p = 0, b = 0;
      await new Promise((done) => { const f = (n) => { if (p) t.push([n - p, scrollY / innerHeight]); else b = n; p = n; const k = Math.min(1, (n - b) / T); scrollTo({ top: D * k, behavior: 'instant' }); k < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
      const s = t.map((x) => x[0]).sort((a, b) => a - b); return { fps: +(1000 * s.length / s.reduce((a, b) => a + b)).toFixed(1), p99: +s[Math.floor(s.length * .99)].toFixed(1), late: t.filter((x) => x[0] > 25).map((x) => `${x[0].toFixed(0)} ms at ${x[1].toFixed(2)}`), shift: +shift.toFixed(4) };
    }, until && +until);
    note({ ...at, info: true }, `pace, processor ÷${slow}`, `${r.fps} images/s, 99 % under ${r.p99} ms, ${r.late.length} late`, r.late.slice(0, 14).join(', ')); if (r.shift > .001) note(at, 'layout shift', `${r.shift}`);
    await cx.close();
  }
  const { cx, page, at } = await visit(browser, 'chrome', size, lang, { settle: 0 }), cdp = await cx.newCDPSession(page); let bytes = 0; const kinds = {}, by = new Map();
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  cdp.on('Network.responseReceived', (e) => by.set(e.requestId, [e.type, e.response.url])); cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; const [k, u] = by.get(e.requestId) ?? ['?', '']; (kinds[k] ??= []).push([Math.round(e.encodedDataLength / 1024), u.split('/').pop().slice(0, 40)]); });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 85, downloadThroughput: 9e6 / 8, uploadThroughput: 4e6 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.evaluate(() => 0); await page.reload({ waitUntil: 'load' }); await nap(2500);
  const p = await page.evaluate(() => new Promise((r) => { const o = { fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? -1), load: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd) }; new PerformanceObserver((l) => { o.lcp = Math.round(l.getEntries().at(-1).startTime); o.what = l.getEntries().at(-1).element?.tagName; }).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => r(o), 300); })), first = bytes;
  await page.evaluate(async () => { const H = innerHeight; for (let y = 0; y < document.scrollingElement.scrollHeight; y += H * .8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 160)); } }); await nap(1500);
  note({ ...at, info: true }, '4G, processor ÷4', `first paint ${p.fcp} ms, largest ${p.lcp} ms (${p.what}), loaded ${p.load} ms`, `${Math.round(first / 1024)} KB for the first screen, ${Math.round(bytes / 1024)} KB for the whole page; ${Object.entries(kinds).map(([k, v]) => `${k}: ${v.map((x) => x.join(' ')).join(', ')}`).join(' · ').slice(0, 900)}`);
  await cx.close();
}

for (const engine of engines) {
  const browser = await open(engine);
  for (const size of sizes) for (const lang of langs) {
    try { if (doing.includes('shots')) await shots(browser, engine, size, lang); if (doing.includes('gestures')) await gestures(browser, engine, size, lang); if (doing.includes('passes')) await passes(browser, engine, size, lang); if (doing.includes('pace') && engine === 'chrome') await pace(browser, size, lang); } catch (e) { note({ engine, size, lang }, 'the instrument stopped', String(e.message).slice(0, 300)); }
    console.log(new Date().toTimeString().slice(0, 8), engine, size, lang, report.length);
  }
  await browser.close();
}
await desk.close();

// The same thing seen on several screens is one line.
const lines = new Map();
for (const f of report) { const k = `${f.kind} · ${f.what}${f.where ? ` · ${f.where}` : ''}`, l = lines.get(k) ?? { ...f, k, on: [] }; l.on.push(`${f.engine[0]}${f.size}${f.lang}${f.from !== undefined ? `@${f.from}${f.to > f.from ? `–${f.to}` : ''}` : ''}${f.extra ? ` (${f.extra})` : ''}`); lines.set(k, l); }
const all = [...lines.values()].sort((a, b) => (!!a.info - !!b.info) || a.kind.localeCompare(b.kind) || b.on.length - a.on.length);
const name = `report${opt('tag', '') ? `-${opt('tag', '')}` : ''}`;
writeFileSync(join(OUT, `${name}.json`), JSON.stringify(report, null, 1));
writeFileSync(join(OUT, `${name}.md`), all.map((l) => `- ${l.k}\n    ${l.on.slice(0, 10).join(' | ')}${l.on.length > 10 ? ` | and ${l.on.length - 10} more` : ''}`).join('\n') + '\n');
console.log(`${all.length} lines in ${join(OUT, `${name}.md`)}`);
process.exit(0);
