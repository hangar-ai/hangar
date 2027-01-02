// node --test site/tests/*.test.mjs   (Node + google-chrome or $CHROME, no server)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import test from "node:test";
import { browser } from "./chrome.mjs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const id = "a".repeat(22);

test("Public index pages have both languages", () => {
  for (const path of readdirSync(root, { recursive: true })) {
    if (!path.endsWith("index.html")) continue;
    if (path.startsWith("docs/fr/")) continue; // Only leads to the page, which has both (docs.test.mjs)
    const html = read(path);
    const count = (lang) => html.split('data-l="' + lang + '"').length - 1;
    assert.ok(count("en") > 0, path);
    assert.equal(count("fr"), count("en"), path);
  }
});

test("Every page holds the parts, the header, the footer and the stamps of today", () => {
  const script = new URL("../../scripts/site-assemble.mjs", import.meta.url);
  assert.match(execFileSync("node", [script.pathname, "--check"], { encoding: "utf8" }), /^in step/m);
});

test("The share page's one inline script is the one its policy lets run", () => {
  const [, script] = read("s/index.html").match(/<script>([^]*?)<\/script>/);
  const hash = createHash("sha256").update(script).digest("base64");
  assert.ok(read("../sws.toml").includes(`'sha256-${hash}'`));
});

test("R33-08 both storage tables cover production keys", () => {
  const keys = new Set();
  for (const path of readdirSync(root, { recursive: true })) {
    if (
      !/\.(html|js)$/.test(path) ||
      path === "account/mock.js" ||
      /^docs\/.+\.html$/.test(path) || // They write about hangar.ui.*, a kit's API; docs.js alone stores
      /^(vendor|assets\/model-viewer)\//.test(path)
    )
      continue;
    const src = read(path);
    for (const [, key] of src.matchAll(/['"](hangar\.[a-z.]+)['"]/g)) {
      if (key !== "hangar.api") keys.add(key); // Loopback only
    }
  }
  assert.ok(keys.has("hangar.invite"));
  const section = read("privacy.html").split('id="cookies"')[1];
  for (const lang of ["en", "fr"]) {
    const table = section.split('<table data-l="' + lang + '"')[1].split("</table>")[0];
    for (const key of keys) assert.ok(table.includes("<code>" + key + "</code>"), lang + " " + key);
  }
});

// Keep the site's mock account, injecting refusals only at the API boundary.
const mock = `
const createMock = HangarMock.create;
HangarMock.create = options => {
  const api = createMock(options);
  window.fixture = api;
  const account = api.account;
  api.account = async () => {
    const summary = await account();
    summary.account.display_name = "🚀Léa Martin";
    return summary;
  };
  const refuse = (status, code) => () => Promise.reject(new HangarAccount.ApiError(status, code));
  api.enterprise.transferOwnership = refuse(409, "wrong_state");
  api.enterprise.deleteOrg = refuse(403, "forbidden");
  api.enterprise.createOrg = refuse(409, "conflict");
  api.enterprise.createInvite = refuse(0, "network");
  const checkout = api.checkout;
  api.checkout = body => {
    sessionStorage.setItem("asked", JSON.stringify(body));
    const fault = new URLSearchParams(location.search).get("fault");
    return fault ? Promise.reject(new HangarAccount.ApiError(409, fault)) : checkout(body);
  };
  api.referralVisit = async code => ({code, name: new URLSearchParams(location.search).get("name")});
  return api;
};
`;

test("Offline site", async (t) => {
  let home = read("index.html");
  let entry = "replay.html";
  const { visit, run, until } = await browser(t, (url) => {
    if (url.hostname !== "site.test") return;
    if (url.pathname === "/") return home && ["text/html", home];
    if (url.pathname === "/s/" + id) {
      const share = {
        id,
        entry,
        kind: "page",
        title: "Demo",
        content_base: "https://share.hangarai.dev/" + id + "/",
        expires_at: "2030-01-01",
      };
      return [
        "text/html",
        read("s/index.html").replace(
          "<head>",
          `<head><script>window.fetch = async () => Response.json(${JSON.stringify(share)})</script>`,
        ),
      ];
    }
    const path = url.pathname.slice(1).replace(/\/$/, "/index.html");
    if (path === "account/mock.js") return ["text/javascript", read(path) + mock];
    const type = { html: "text/html", css: "text/css", js: "text/javascript", woff2: "font/woff2" }[
      path.split(".").pop()
    ];
    const file = new URL(path, root);
    if (type && file.href.startsWith(root.href) && existsSync(file)) return [type, readFileSync(file)];
  });

  await t.test("Home: prices by the month or the year, one question open from a link, both languages", async () => {
    await visit("/?lang=fr#faq-codex");
    await until("document.querySelector('#faq-codex').open");
    const shown = `[...document.querySelectorAll('.plan__amount')].filter(e => e.offsetWidth).map(e => e.innerText.replace(/\\s/g, ''))`;
    assert.deepEqual(await run(shown), ["0€", "20€", "39€"]);
    await run("document.querySelector('.period button:last-child').click()");
    assert.deepEqual(await run(shown), ["0€", "192€", "374€"]);
    assert.equal(await run("document.documentElement.lang"), "fr");
    await run("HangarLang.set('en')");
    assert.deepEqual(await run(shown), ["€0", "€192", "€374"]);
    assert.equal(await run("document.querySelectorAll('h1').length"), 1);
    assert.equal(await run("document.documentElement.scrollWidth <= innerWidth"), true);
  });

  await t.test("R33-01 checkout actions and organization field respect hidden", async () => {
    for (const [fault, retry, account] of [
      ["already_subscribed", false, true],
      ["account_suspended", false, false],
      ["network", true, false],
    ]) {
      await visit("/buy/?mock=1&product=pro_monthly&fault=" + fault);
      await until("!document.querySelector('#v-error').hidden");
      assert.deepEqual(
        await run(
          `["retry","error-account"].map(id=>getComputedStyle(document.getElementById(id)).display !== "none")`,
        ),
        [retry, account],
        fault,
      );
    }
    for (const org of ["", "&org_id=demo"]) {
      await visit("/buy/?product=enterprise_cloud_monthly" + org);
      assert.equal(
        await run("getComputedStyle(document.querySelector('#ent-org-field')).display"),
        org ? "none" : "grid",
      );
    }
  });

  await t.test("Signed out, a purchase goes through every way to sign in, and comes back to its checkout", async () => {
    const asked = () => run(`JSON.parse(sessionStorage.getItem("asked"))`);
    const press = async (selector) => {
      await until(`document.querySelector(${JSON.stringify(selector)})`);
      await run(`document.querySelector(${JSON.stringify(selector)}).click()`);
    };
    for (const way of ["google", "apple", "github"]) {
      await visit("/buy/?mock=1&lang=en&product=pro_yearly");
      await until("location.pathname === '/account/' && document.querySelector('.way')");
      assert.equal(await run("document.querySelectorAll('.way').length"), 3);
      assert.equal(await run("document.querySelector('.signin__title').textContent"), "Sign in to buy");
      assert.match(await run("document.querySelector('.signin__what').textContent"), /Pro, yearly/);
      await run("sessionStorage.removeItem('asked')");
      await press(".way--" + way);
      await until("sessionStorage.getItem('asked')");
      assert.deepEqual(await asked(), { product: "pro_yearly", return: "buy" }, way);
      await run("sessionStorage.clear()");
    }
    // An organization's keeps its seats and its name, and a refusal at the provider loses nothing.
    await visit("/buy/?mock=1&lang=en&signin=denied&product=enterprise_cloud_monthly&seats=7&org_name=Acme");
    await until("!document.querySelector('#v-enterprise').hidden");
    await run("document.querySelector('#ent-form').requestSubmit()");
    await until("location.hash === '#organization' && document.querySelector('.way--google')");
    await press(".way--google");
    await until("document.querySelector('.signin .notice') && document.querySelector('.way--apple')");
    assert.equal(await run("document.querySelector('.signin__title').textContent"), "Sign in to buy");
    await run("sessionStorage.removeItem('asked'); fixture.signIns.startUrl = (way, state, challenge) => { sessionStorage.setItem('kept', sessionStorage.getItem('hangar.signin')); return '#'; }");
    await press(".way--apple");
    await until("sessionStorage.getItem('kept')");
    assert.deepEqual(await run("JSON.parse(sessionStorage.getItem('kept')).buy"), {
      product: "enterprise_cloud_monthly",
      extra: { quantity: 7, org_name: "Acme" },
    });
    await run("sessionStorage.clear()");
  });

  await t.test("An organization is shown only the devices its own sign-in opened", async () => {
    await visit("/account/?mock=enterprise&lang=en#organization");
    const devices = `Array.from(document.querySelectorAll('.ent button')).find((b) => b.innerText === "Devices (3)")`;
    await until("document.querySelector('.ent-bar')");
    await run(`Array.from(document.querySelectorAll('.ent-subnav__btn')).find((b) => /^Members/.test(b.innerText)).click()`);
    await until(devices);
    await run(devices + ".click()");
    await until("document.querySelector('.ent-device .chip')");
    assert.deepEqual(await run("Array.from(document.querySelectorAll('.ent-device .chip'), (c) => c.innerText)"), [
      "SSO",
      "SSO",
      "SSO",
    ]);
  });

  await t.test("Credits say what one buys in a unit people count, and name each feature", async () => {
    const text = (selector) =>
      run(
        `Array.from(document.querySelectorAll("${selector}"), (e) => e.textContent.replace(/\\s+/g, " "))`,
      );
    for (const [lang, buys, names] of [
      ["en", "1 credit ≈ 1.5 min of dictation", ["Cloud Builds", "Hosted nodes", "Dictation"]],
      ["fr", "1 crédit ≈ 1,5 min de dictée", ["Cloud Builds", "Nœuds hébergés", "Dictée"]],
    ]) {
      await visit("/account/?mock=enterprise&lang=" + lang + "#plan");
      await until("document.querySelector('.credits .spent__list')");
      assert.deepEqual(await text(".credits .panel__aside"), [buys]);
      const named = await text(".spent__list li > span:first-child");
      assert.deepEqual(named, [...names, "Images, standard"]);
      const [builds, , dictation] = await text(".spent__n");
      assert.match(builds, /^5\D046[.,]8 cr/, "a credit is no unit of credits");
      assert.match(dictation, / min · /);
    }
  });

  await t.test("An account whose trial was used is promised none, and shown the plans", async () => {
    const panel = "document.querySelector('.lic')";
    for (const [as, lang, says, never] of [
      ["trial_used", "fr", /L’essai a déjà été utilisé/, /essai gratuit de 14 jours/],
      ["trial_used", "en", /trial has already been used/, /14-day free trial/],
      ["none", "en", /14-day free trial/, /already been used/],
    ]) {
      await visit("/account/?mock=1&as=" + as + "&lang=" + lang);
      await run("sessionStorage.setItem('hangar.mock.session', '1')");
      await visit("/account/?mock=1&as=" + as + "&lang=" + lang + "#plan");
      await until(panel + "?.innerText");
      const text = await run(panel + ".innerText");
      assert.match(text, says);
      assert.doesNotMatch(text, never);
      assert.match(text, /Pro/, "the plans are there");
    }
    await run("sessionStorage.removeItem('hangar.mock.session')");
  });

  await t.test("A refused card is said, with one button and nothing to buy, as long as the subscription exists", async () => {
    const panel = "document.querySelector('.lic')";
    for (const [as, lang, title, button] of [
      ["monthly", "en", "The payment was refused", "Update my card"],
      ["refused", "en", "The payment was refused", "Update my card"],
      ["refused_free", "en", "The payment was refused", "Update my card"],
      ["refused", "fr", "Le paiement a été refusé", "Mettre ma carte à jour"],
    ]) {
      await visit("/account/?mock=1&as=" + as + "&lang=" + lang);
      await run("sessionStorage.setItem('hangar.mock.session', '1')");
      await visit("/account/?mock=1&as=" + as + "&lang=" + lang + "#plan");
      await until(panel + "?.innerText");
      assert.ok((await run(panel + ".innerText")).includes(title), as);
      assert.deepEqual(
        await run("[...document.querySelectorAll('.lic button')].map((b) => b.innerText.trim())"),
        [button],
        as,
      );
    }
    await run("sessionStorage.removeItem('hangar.mock.session')");
  });

  await t.test("R33-02 Enterprise refusals appear once inside the open form", async () => {
    await visit("/account/?mock=enterprise&lang=en#organization");
    await until("document.querySelector('.ent-bar')");
    for (const [label, selector, value, message] of [
      ["Transfer ownership", "#tr-target", null, /current state/],
      ["Delete organization", "#del-slug", "acme", /organization role/],
      ["Create organization", "#cr-name", "Demo", /already taken/],
      ["Invite member", "#inv-email", "member@example.test", /account server/],
    ]) {
      await run(
        `Array.from(document.querySelectorAll('.ent button')).find(b=>b.textContent.trim() === "${label}").click()`,
      );
      await until(`document.querySelector("${selector}")`);
      await run(`{
        const field = document.querySelector("${selector}");
        field.value = ${JSON.stringify(value)} ?? field.options[1].value;
        field.dispatchEvent(new Event(field.tagName === "SELECT" ? "change" : "input"));
        document.querySelector("form.ent-modal").requestSubmit();
      }`);
      await until("document.querySelector('.ent-modal [role=alert]')?.innerText.trim()");
      assert.match(await run("document.querySelector('.ent-modal [role=alert]').innerText"), message);
      assert.ok(await run("document.querySelector('.ent-modal [role=alert]').offsetHeight"));
      assert.equal(await run("document.querySelectorAll('.ent [role=alert]').length"), 1, label);
      await run("document.querySelector('.ent-modal__head button').click()");
      assert.equal(await run("document.querySelector('.ent [role=alert]')"), null);
    }
  });

  await t.test("R33-04/05 real download title, patch version and offline link", async () => {
    const path = "/account/?mock=enterprise&lang=fr#computers";
    const version = home.match(/id="download-title".*?(\d+\.\d+(?:\.\d+)?)/)[1];
    for (const expected of [version, "12.34.56"]) {
      await visit(path);
      await until("document.querySelector('.downloads .panel__aside')");
      assert.equal(
        await run("document.querySelector('.downloads .panel__aside').innerText"),
        "Version " + expected,
      );
      home = home.replace(/<h2 [^>]*id="download-title".*?<\/h2>/, (title) =>
        title.replaceAll(version, "12.34.56"),
      );
    }
    home = null;
    await visit(path);
    const link = `document.querySelector('.downloads a[href="../#download"]')`;
    await until(link);
    assert.equal(await run(link + ".innerText"), "Voir les téléchargements");
    await run("HangarLang.set('en')");
    assert.equal(await run(link + ".innerText"), "Go to downloads");
    home = read("index.html");
  });

  await t.test("R33-03 unsuccessful sign-out is retryable, 401 and success clear the session", async () => {
    await visit("/account/?mock=enterprise&lang=en#computers");
    await until("document.querySelector('#nav-signout')");
    assert.equal(await run("document.querySelector('.avatar--initials').textContent"), "🚀M");
    for (const [status, code] of [
      [0, "network"],
      [503, "unavailable"],
      [401, "unauthorized"],
    ]) {
      await run(`fixture.signOut = () => Promise.reject(new HangarAccount.ApiError(${status}, "${code}"));
        document.querySelector('#nav-signout').click()`);
      if (status === 401) break;
      assert.equal(await run("localStorage.getItem('hangar.account.seen')"), "1");
      assert.equal(await run("document.querySelector('#nav-signout').hasAttribute('aria-busy')"), false);
      assert.match(
        await run("document.querySelector('#toast:not([hidden])').innerText"),
        status === 0 ? /account server/ : /confirm sign-out.*Try again/,
      );
    }
    await until("document.querySelector('#signin-title')");
    assert.equal(await run("document.querySelector('#toast').hidden"), true);
    assert.equal(await run("localStorage.getItem('hangar.account.seen')"), null);
    await visit("/account/?mock=enterprise&lang=en#computers");
    await until("document.querySelector('#nav-signout')");
    await run("document.querySelector('#nav-signout').click()");
    await until("document.querySelector('#signin-title')");
    assert.equal(await run("document.querySelector('#toast').hidden"), true);
    assert.equal(await run("localStorage.getItem('hangar.account.seen')"), null);
  });

  await t.test("R33-06 mobile language, controls and installation steps", async () => {
    await visit("/mobile/?lang=fr");
    for (const [lang, action] of [
      ["fr", "Ouvrir l’app web"],
      ["en", "Open the web app"],
    ]) {
      if (lang === "en") {
        await run("document.querySelector('.bar__menu').click()");
        await until("document.querySelector('#sheet [data-set-lang=en]').offsetHeight");
        await run("document.querySelector('#sheet [data-set-lang=en]').click()");
      }
      assert.equal(await run("document.documentElement.lang"), lang);
      assert.ok((await run("document.querySelector('main').innerText")).includes(action));
      assert.equal(await run("document.querySelectorAll('main article').length"), 2);
      assert.equal(
        await run("Array.from(document.querySelectorAll('main li')).filter(li=>li.offsetHeight).length"),
        3,
      );
      assert.equal(await run("document.querySelector('main').scrollWidth <= innerWidth"), true);
    }
  });

  await t.test("R33-07 only a replay gets a language fragment and a new frame", async () => {
    for (entry of ["replay.html", "index.html"]) {
      await visit("/s/" + id + "?lang=fr");
      await until("document.querySelector('#share-stage iframe')");
      const replay = entry === "replay.html";
      await run("window.original = document.querySelector('#share-stage iframe')");
      assert.equal(await run("new URL(original.src).hash"), replay ? "#lang=fr" : "");
      await run("HangarLang.set('en')");
      assert.equal(await run("original.isConnected"), !replay);
      assert.equal(
        await run("new URL(document.querySelector('#share-stage iframe').src).hash"),
        replay ? "#lang=en" : "",
      );
      assert.equal(
        await run("document.querySelector('#share-stage iframe').getAttribute('sandbox')"),
        "allow-scripts allow-popups",
      );
    }
  });

  await t.test("R33-09 whole code points for the initial and the 40th character", async () => {
    for (const name of ["🚀Léa", "a".repeat(39) + "🚀Z"]) {
      await visit("/r/?mock=1&c=demo&name=" + encodeURIComponent(name));
      await until("document.querySelector('#invite-initial.has-initial')");
      assert.equal(
        await run("document.querySelector('#invite-initial').textContent"),
        Array.from(name)[0].toUpperCase(),
      );
      assert.equal(
        await run("document.querySelector('[data-slot=name]').textContent"),
        Array.from(name).slice(0, 40).join(""),
      );
    }
  });
});
