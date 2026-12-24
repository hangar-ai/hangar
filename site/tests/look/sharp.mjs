// How sharp it is: the same details at ×1, ×2 and ×3, each shown at its own points, one under the other.
//
//   node sharp.mjs <url> <out>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const pw = await import(process.env.LOOK_PLAYWRIGHT ? pathToFileURL(process.env.LOOK_PLAYWRIGHT) : 'playwright');
const [URL0, OUT] = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] });
const nap = (ms) => new Promise((r) => setTimeout(r, ms));

// where to look: [name, screens scrolled, x, y, width, height] in points, or a selector instead of a place
const LOOKS = {
  '1440x900': [['the header', 0, 40, 10, 460, 60], ['the headline', 0, 420, 270, 600, 190], ['the four names', 2.2, '.st-chat', 0, 0, 620, 420], ['the question', 3.45, '#st-ask, .st-phone', 0, 0, 330, 420], ['the cup', 5.2, '.st-shop', 0, 0, 330, 480], ['the ten lines', 7, 60, 90, 1300, 420]],
  '390x844': [['the header', 0, 0, 0, 390, 70], ['the four names', 2.2, 0, 340, 390, 440], ['the cup', 5.2, 0, 380, 390, 440]],
};
for (const [size, looks] of Object.entries(LOOKS)) {
  const [width, height] = size.split('x').map(Number), pics = [];
  for (const scale of [1, 2, 3]) {
    const cx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: 'dark', locale: 'fr-FR' }), page = await cx.newPage();
    await cx.route((u) => /^https?:/.test(u.protocol) && u.origin !== new URL(URL0).origin, (r) => r.abort('blockedbyclient'));
    await page.goto(`${URL0}?lang=fr`, { waitUntil: 'load' }); await nap(1500);
    for (const look of looks) {
      const [name, at] = look; await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), at * height); await nap(2200);
      let [x, y, w, h] = look.slice(2);
      if (typeof x === 'string') { const r = await page.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((n) => n.checkVisibility() && n.getBoundingClientRect().width > 80); const b = e?.getBoundingClientRect(); return b && [b.left, b.top]; }, x); [, , , w, h] = look.slice(2); if (!r) { [x, y] = [width - w - 40, 200]; } else [x, y] = r; }
      x = Math.max(0, Math.min(width - w, x)); y = Math.max(0, Math.min(height - h, y));
      pics.push([look, `${name} ×${scale}`, await page.screenshot({ type: 'png', scale: 'device', clip: { x, y, width: w, height: h } }), w * scale]);
    }
    await cx.close();
  }
  for (const look of looks) {
    const desk = await browser.newPage({ viewport: { width: 1960, height: 400 }, deviceScaleFactor: 1 });
    // each at the same width: what a person sees with the eye at the same distance, enlarged to ×3
    const mine = pics.filter((p) => p[0] === look), full = Math.min(960, Math.max(...mine.map((p) => p[3])));
    await desk.setContent(`<body style="margin:0;background:#3a3a40;color:#ffd27a;font:13px/20px system-ui">${mine.map(([, l, b]) => `<div style="display:inline-block;margin:8px;vertical-align:top">${l}<img style="display:block;width:${full}px;image-rendering:pixelated" src="data:image/png;base64,${b.toString('base64')}"></div>`).join('')}`);
    await desk.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    writeFileSync(join(OUT, `sharp-${size}-${look[0].replace(/\W+/g, '-')}.jpg`), await desk.screenshot({ type: 'jpeg', quality: 90, fullPage: true })); await desk.close();
  }
}
await browser.close();
