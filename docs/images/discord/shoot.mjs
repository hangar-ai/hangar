// Draws the scenes of scenes.js, as Discord does, on a phone and on a
// computer, into the PNGs beside it: `node docs/images/discord/shoot.mjs
// [name…]`. Needs Chrome alone (CHROME, else google-chrome); six pages are
// drawn side by side. The link-*.png are V4's own window
// (`discord_captures`, crates/hangar-gpui-settings/src/pages/discord/tests.rs).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.HANGAR_PORT_BASE ?? 21120) + 5;
const { scenes } = new Function(`${readFileSync(join(here, 'scenes.js'), 'utf8')}; return SCENES`)();
const asked = process.argv.slice(2);
const wanted = (name) => !asked.length || asked.includes(name);
const shots = [
  ...Object.keys(scenes).filter(wanted).flatMap((name) => [
    { url: `draw.html?scene=${name}&w=phone`, name: `${name}-phone`, width: 390 },
    { url: `draw.html?scene=${name}&w=desk`, name: `${name}-desk`, width: 1180 },
  ]),
];

const profile = mkdtempSync(join(tmpdir(), 'hangar-shoot-'));
const chrome = spawn(process.env.CHROME ?? 'google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const api = (path, method = 'GET') => fetch(`http://127.0.0.1:${port}/json/${path}`, { method }).then((r) => r.json());
for (let n = 0; n < 200; n++) {
  if (await api('version').catch(() => null)) break;
  await wait(50);
}

async function tab() {
  const { webSocketDebuggerUrl } = await api('new?about:blank', 'PUT');
  const ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise((open) => (ws.onopen = open));
  let id = 0;
  const waits = new Map();
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); waits.get(m.id)?.(m.result); };
  const call = (method, params = {}) => new Promise((done) => { waits.set(++id, done); ws.send(JSON.stringify({ id, method, params })); });
  for (let shot; (shot = shots.shift()); ) {
    await call('Emulation.setDeviceMetricsOverride', { width: shot.width, height: 900, deviceScaleFactor: 2, mobile: false });
    await call('Page.navigate', { url: `file://${here}/${shot.url}` });
    let box;
    for (let n = 0; n < 100 && !box?.height; n++) {
      await wait(30);
      const { result } = await call('Runtime.evaluate', { awaitPromise: true, expression: `document.fonts.ready.then(() => location.search && document.querySelector('#frame > *') ? JSON.stringify(document.getElementById('frame').getBoundingClientRect()) : '{}')` });
      box = JSON.parse(result?.value ?? '{}');
    }
    const { data } = await call('Page.captureScreenshot', { clip: { x: 0, y: 0, width: box.width, height: box.height, scale: 1 }, captureBeyondViewport: true });
    writeFileSync(join(here, `${shot.name}.png`), Buffer.from(data, 'base64'));
  }
  ws.close();
}
const count = shots.length;
await Promise.all(Array.from({ length: 6 }, tab));
console.log(`${count} pictures`);
chrome.kill();
await new Promise((gone) => chrome.on('exit', gone));
rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
