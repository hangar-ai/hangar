// The documentation as a reader uses it: the search, the copy button, the
// phone's list of pages, in both languages, with the keyboard alone.
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { extname } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { browser } from "./chrome.mjs";

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".md": "text/markdown", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const site = fileURLToPath(new URL("../", import.meta.url));
const respond = ({ pathname }) => {
  try {
    const path = site + decodeURIComponent(pathname) + (pathname.endsWith("/") ? "index.html" : "");
    return statSync(path).isFile() && [TYPES[extname(path)] ?? "application/octet-stream", readFileSync(path)];
  } catch {
    return null;
  }
};

test("the documentation is searched, copied and walked through", async (t) => {
  const { visit, run, until, send } = await browser(t, respond);
  const press = async (key, code = 0) => {
    const text = key.length === 1 ? { text: key } : key === "Enter" ? { text: "\r" } : {};
    await send("Input.dispatchKeyEvent", { type: "keyDown", key, windowsVirtualKeyCode: code, ...text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key, windowsVirtualKeyCode: code });
  };

  await visit("/docs/guides/views/?lang=en");
  await press("/", 191);
  await until("document.querySelector('#docs-search').open && document.activeElement.id === 'docs-q'");
  await send("Input.insertText", { text: "registerTool" });
  await until("document.querySelectorAll('#docs-hits a').length > 0");
  await press("Enter", 13);
  await until("/\\/docs\\/(guides\\/mcp-tools|reference\\/api)\\//.test(location.pathname)");

  await visit("/docs/?lang=fr");
  await press("/", 191);
  await until("document.activeElement.id === 'docs-q'");
  await send("Input.insertText", { text: "evenements" }); // Without its accents
  await until("/Événements/.test(document.querySelector('#docs-hits').innerText)");
  await run("document.querySelector('#docs-q').select()");
  await send("Input.insertText", { text: "zzzz" });
  await until("!document.querySelector('#docs-none').hidden");
  await press("Escape", 27);
  await until("!document.querySelector('#docs-search').open");

  await visit("/docs/quickstart/?lang=fr");
  await run("Object.defineProperty(navigator, 'clipboard', { value: { write: async ([item]) => { window.copied = await (await item.getType('text/plain')).text(); } } })");
  await run("document.querySelector('[data-copy-page]').click()");
  await until("window.copied");
  assert.equal(await run("copied"), readFileSync(site + "docs/fr/quickstart.md", "utf8"));

  await run("document.querySelector('#docs-menu').focus()");
  await press("Enter", 13);
  await until("document.querySelector('#docs-nav').classList.contains('is-open')");
  await press("Escape", 27);
  await until("!document.querySelector('#docs-nav').classList.contains('is-open') && document.activeElement.id === 'docs-menu'");
  assert(await run("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), "nothing wider than the phone");
});

test("each French address opens the page in French, at its heading, and the next pages stay in French", async (t) => {
  const { visit, run, until } = await browser(t, respond);
  await visit("/docs/fr/guides/views/#slots");
  await until("location.pathname === '/docs/guides/views/' && location.hash === '#slots' && document.documentElement.lang === 'fr' && document.readyState === 'complete'");
  await visit("/docs/quickstart/");
  assert.equal(await run("document.documentElement.lang"), "fr");
  await visit("/docs/fr/");
  await until("location.pathname === '/docs/' && location.search === '?lang=fr' && document.readyState === 'complete'");
});

test("the documentation as an agent gets it: shown, copied, and kept from page to page", async (t) => {
  const { visit, run, until, send } = await browser(t, respond);
  const clipboard = "Object.defineProperty(navigator, 'clipboard', { value: { write: async ([item]) => { window.copied = await (await item.getType('text/plain')).text(); } } })";
  const copy = async (what) => {
    await run(`window.copied = null; document.querySelector('[data-copy="${what}"]').click()`);
    await until("window.copied");
    return run("copied");
  };
  const file = (name) => readFileSync(`${site}docs/${name}`, "utf8");

  await visit("/docs/guides/views/?lang=en");
  assert.equal(await run("getComputedStyle(document.querySelector('#docs-llm')).display"), "none");
  // With the keyboard: Tab leads to the switch, Enter turns it.
  await run("document.querySelector('[data-mode=llm]').focus()");
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", windowsVirtualKeyCode: 13 });
  await until("document.querySelector('#docs-md').textContent.length > 100");
  assert.equal(await run("document.querySelector('#docs-md').textContent"), file("guides/views.md"));
  assert.equal(await run("getComputedStyle(document.querySelector('.d-body')).display"), "none");
  assert.equal(await run("document.querySelector('[data-mode=llm]').getAttribute('aria-pressed')"), "true");
  await run(clipboard);
  assert.equal(await copy("page"), file("guides/views.md"));
  assert.equal(await copy("address"), "https://hangarai.dev/docs/guides/views.md");
  assert.match(await copy("prompt"), /^Download https:\/\/hangarai\.dev\/docs\/llms-full\.txt and read all of it, then write a Hangar kit in \.\/my-kit that $/);

  // Another page, in French, at one of its sections: the choice is still there.
  await visit("/docs/reference/api/?lang=fr#board");
  await until("document.querySelector('#docs-md').textContent.length > 100");
  assert.equal(await run("document.querySelector('#docs-md').textContent"), file("fr/reference/api.md"));
  await until("Math.abs([...document.querySelectorAll('#docs-md .h')].find(h => h.textContent === '## Tableau').getBoundingClientRect().top - 120) < 80");
  await run(clipboard);
  assert.equal(await copy("address"), "https://hangarai.dev/docs/fr/reference/api.md");
  // Each heading of the page has its line.
  assert.equal(await run("document.querySelectorAll('#docs-md .h').length - 1"), await run("document.querySelectorAll('.d-body :is(h2, h3, h4)[id]').length"));
  assert(await run("document.documentElement.scrollWidth <= document.documentElement.clientWidth"), "nothing wider than the phone");
  await run("document.querySelector('[data-mode=read]').click()");
  assert.notEqual(await run("getComputedStyle(document.querySelector('.d-body')).display"), "none");
  await visit("/docs/?lang=en");
  assert.equal(await run("getComputedStyle(document.querySelector('#docs-llm')).display"), "none");
});
