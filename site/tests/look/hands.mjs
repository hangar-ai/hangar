// What one does with the hands: the Tab key through the whole page, the pointer over and down on everything
// that can be pressed, the menu, a question, the year's prices; then the page without script, the words read
// aloud in their order, and what makes the page shift. Chrome only.
//
//   node hands.mjs <url> <out> [open]     open: only the menu, a question and the year
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const pw = await import(process.env.LOOK_PLAYWRIGHT ? pathToFileURL(process.env.LOOK_PLAYWRIGHT) : 'playwright');
const [URL0, OUT, ONLY] = process.argv.slice(2), says = [];
mkdirSync(OUT, { recursive: true });
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const desk = await browser.newPage();

async function sheet(file, pics, title, cols, w) {
  if (!pics.length) return;
  await desk.setViewportSize({ width: cols * (w + 10) + 10, height: 400 });
  await desk.setContent(`<body style="margin:0;background:#3a3a40"><div style="font:600 17px system-ui;color:#fff;padding:9px 12px 0">${title}</div><div style="display:grid;grid-template-columns:repeat(${cols},${w}px);gap:10px;padding:8px 10px 10px;align-items:start">${pics.map(([l, b]) => `<div style="font:13px/18px system-ui;color:#ffd27a">${l.replace(/</g, '&lt;')}<img style="display:block;max-width:${w}px" src="data:image/jpeg;base64,${b.toString('base64')}"></div>`).join('')}</div>`);
  await desk.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  writeFileSync(join(OUT, file), await desk.screenshot({ type: 'jpeg', quality: 88, fullPage: true }));
}

async function visit(path, width, height, more = {}) {
  const cx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: 'dark', locale: 'fr-FR', ...more }), page = await cx.newPage();
  await cx.route((u) => /^https?:/.test(u.protocol) && u.origin !== new URL(URL0).origin, (r) => r.abort('blockedbyclient'));
  await page.goto(URL0 + path, { waitUntil: 'load' }); await nap(1500);
  return { cx, page };
}
const shot = (page, clip) => page.screenshot({ type: 'jpeg', quality: 88, scale: 'css', ...(clip ? { clip } : {}) });
const pressable = 'a[href], button, summary, input, select, [role="button"], [tabindex="0"]';

if (ONLY !== 'open') for (const [name, path] of [['home', '?lang=fr'], ['features', 'features/?lang=fr']]) {
  // The Tab key, from the top to the end.
  const { cx, page } = await visit(path, 1440, 900), tabs = [];
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press('Tab'); await nap(260);
    const f = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(), s = getComputedStyle(e), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { t: (e.innerText || e.getAttribute('aria-label') || e.placeholder || e.id || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 34), r: [r.left, r.top, r.width, r.height].map(Math.round), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0, seen: !!h && (h === e || e.contains(h) || h.contains(e)), op: [...(function* (n) { while (n && n !== document) { yield +getComputedStyle(n).opacity; n = n.parentElement; } })(e)].reduce((a, b) => a * b, 1) }; });
    if (!f) { if (i) break; continue; }
    if (!f.ring) says.push(`${name} · Tab ${i + 1} · « ${f.t} » · no ring that a style tells`);
    if (!f.seen || f.op < .9 || f.r[1] < 0 || f.r[1] + f.r[3] > 900) says.push(`${name} · Tab ${i + 1} · « ${f.t} » · not to be seen when it has the focus (${f.r}, opacity ${f.op.toFixed(2)}${f.seen ? '' : ', covered'})`);
    const x = Math.max(0, Math.min(1440 - 360, f.r[0] + f.r[2] / 2 - 180)), y = Math.max(0, Math.min(900 - 150, f.r[1] + f.r[3] / 2 - 75));
    tabs.push([`${i + 1} · ${f.t}`, await shot(page, { x, y, width: 360, height: 150 })]);
  }
  for (let p = 0; p * 40 < tabs.length; p++) await sheet(`hands-tab-${name}-${p + 1}.jpg`, tabs.slice(p * 40, (p + 1) * 40), `the Tab key · ${name} · 1440 × 900`, 5, 360);
  await cx.close();

  // Over, and down: whatever can be pressed answers.
  const two = await visit(path, 1440, 900), over = [], n = await two.page.locator(pressable).count(), seen = new Set();
  for (let i = 0; i < n && over.length < 60; i++) {
    const e = two.page.locator(pressable).nth(i); if (!(await e.isVisible().catch(() => false))) continue;
    const kind = await e.evaluate((x) => `${x.tagName}.${x.className}|${x.parentElement?.className}`); if (seen.has(kind)) continue;
    await e.scrollIntoViewIfNeeded({ timeout: 900 }).catch(() => {}); await nap(700);
    const b = await e.boundingBox(); if (!b || b.y < 0 || b.y + b.height > 900) continue;
    const mid = [b.width > 600 ? b.x + b.width - 60 : b.x + b.width / 2, b.y + b.height / 2]; // a wide line answers at its end if (!(await e.evaluate((x, [u, v]) => { const h = document.elementFromPoint(u, v); return !!h && (h === x || x.contains(h)); }, mid))) continue;
    seen.add(kind);
    const clip = { x: Math.max(0, Math.min(1440 - 300, mid[0] - 150)), y: Math.max(0, Math.min(800, mid[1] - 50)), width: 300, height: 100 }, text = (await e.evaluate((x) => (x.innerText || x.getAttribute('aria-label') || x.tagName).trim().replace(/\s+/g, ' ').slice(0, 26)));
    await two.page.mouse.move(5, 895); await nap(320); const rest = await shot(two.page, clip);
    await two.page.mouse.move(...mid); await nap(420); const on = await shot(two.page, clip), cursor = await e.evaluate((x) => getComputedStyle(x).cursor);
    await two.page.mouse.down(); await nap(220); const down = await shot(two.page, clip); await two.page.mouse.move(5, 895); await two.page.mouse.up(); await nap(200);
    if (rest.equals(on)) says.push(`${name} · « ${text} » · nothing answers the pointer over it`);
    if (on.equals(down)) says.push(`${name} · « ${text} » · nothing answers the press`);
    if (cursor === 'auto' || cursor === 'default') says.push(`${name} · « ${text} » · the pointer stays an arrow (${cursor})`);
    over.push([`${text} · at rest`, rest], ['over', on], ['down', down]);
  }
  for (let p = 0; p * 60 < over.length; p++) await sheet(`hands-over-${name}-${p + 1}.jpg`, over.slice(p * 60, (p + 1) * 60), `at rest, over, down · ${name}`, 6, 300);
  await two.cx.close();
}

// What opens: the menu, a question, the year.
const open = [];
for (const [w, h] of [[390, 844], [820, 1180]]) {
  const { cx, page } = await visit('?lang=fr', w, h, { hasTouch: true, isMobile: true });
  const menu = page.locator('.bar__menu'); await menu.click({ timeout: 2000 }).catch((e) => says.push(`menu at ${w}: ${String(e.message).slice(0, 90)}`)); await nap(700); open.push([`menu ${w} × ${h}`, await shot(page)]);
  await page.keyboard.press('Escape'); await nap(500); open.push(['after Escape', await shot(page)]);
  const q = page.locator('#faq summary').first(); await q.scrollIntoViewIfNeeded(); await nap(400); await q.click(); await nap(700); open.push(['a question', await shot(page)]);
  const year = page.locator('.price__head .seg button').last(); await year.scrollIntoViewIfNeeded(); await nap(300); await year.click(); await nap(700); await page.locator('.plan').nth(1).scrollIntoViewIfNeeded(); await nap(300); open.push(['by the year', await shot(page)]);
  await cx.close();
}
await sheet('hands-open.jpg', open, 'what opens', 8, 300);
if (ONLY === 'open') { console.log(says.join('\n')); await browser.close(); process.exit(0); }

// Without script.
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const { cx, page } = await visit('?lang=fr', w, h, { javaScriptEnabled: false }); writeFileSync(join(OUT, `noscript-${w}.jpg`), await page.screenshot({ type: 'jpeg', quality: 80, fullPage: true, scale: 'css' })); await cx.close();
}

// As it is read aloud: the titles in their order, and what has no name.
const { cx: cz, page: pz } = await visit('?lang=fr', 1440, 900);
const heads = await pz.evaluate(() => [...document.querySelectorAll('h1,h2,h3,h4')].filter((e) => !e.closest('[aria-hidden="true"]')).map((e) => `${e.tagName} ${e.innerText.trim().replace(/\s+/g, ' ') || e.textContent.trim().replace(/\s+/g, ' ')}`));
const nameless = await pz.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => !(e.innerText || e.textContent).trim() && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby') && !e.labels?.length).map((e) => e.outerHTML.slice(0, 120)), pressable);
const hiddenFocus = await pz.evaluate((q) => [...document.querySelectorAll('[aria-hidden="true"]')].flatMap((e) => [...e.querySelectorAll(q)]).filter((e) => e.tabIndex >= 0 && !e.closest('[inert]') && e.checkVisibility()).map((e) => e.outerHTML.slice(0, 120)), pressable);
await cz.close();

// What shifts.
const { cx: cs, page: ps } = await visit('?lang=fr', 1440, 900);
const shifts = await ps.evaluate(async () => {
  const out = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) out.push(`${e.value.toFixed(4)} at scroll ${Math.round(scrollY)}, ${Math.round(e.startTime)} ms: ${e.sources.slice(0, 4).map((s) => `${s.node?.id ? `#${s.node.id}` : `${s.node?.nodeName?.toLowerCase()}.${s.node?.className ?? ''}`} ${Math.round(s.previousRect.left)},${Math.round(s.previousRect.top)} → ${Math.round(s.currentRect.left)},${Math.round(s.currentRect.top)}`).join(' | ')}`); }).observe({ type: 'layout-shift', buffered: true });
  for (let y = 0; y < document.scrollingElement.scrollHeight; y += 45) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 24)); }
  return out;
});
await cs.close(); await browser.close();
writeFileSync(join(OUT, 'report-hands.md'), ['## What the hands find', ...says.map((s) => `- ${s}`), '', '## Titles, as read', ...heads.map((s) => `- ${s}`), '', '## Without a name', ...nameless.map((s) => `- ${s}`), '', '## Focus inside what is hidden from the ear', ...hiddenFocus.map((s) => `- ${s}`), '', '## What shifts', ...shifts.map((s) => `- ${s}`), ''].join('\n'));
