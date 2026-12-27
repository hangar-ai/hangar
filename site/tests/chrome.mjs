// Like scripts/site-shots, use Chrome's DevTools protocol with Node alone.
// Use a pipe instead of a port. Fulfil requests from memory, never the network.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export async function browser(t, respond) {
  const profile = mkdtempSync(join(tmpdir(), "hangar-site-"));
  const child = spawn(
    process.env.CHROME || "google-chrome",
    [
      "--headless",
      "--no-first-run",
      "--disable-background-networking",
      "--disable-sync",
      "--disable-component-update",
      "--host-resolver-rules=MAP * ~NOTFOUND",
      "--no-proxy-server",
      "--remote-debugging-pipe",
      "--user-data-dir=" + profile,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] },
  );
  const closed = once(child, "close");
  t.after(async () => {
    child.kill();
    await closed.finally(() => rmSync(profile, { recursive: true, force: true, maxRetries: 3 }));
  });

  let id = 0,
    buffer = "",
    sessionId;
  const pending = new Map();
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timed out: " + method)), 10000);
      pending.set(++id, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      });
      child.stdio[3].write(JSON.stringify({ id, sessionId, method, params }) + "\0");
    });
  }

  // An answer to a request the page made. Chrome never replies about one the page
  // has left behind (a navigation, the end of the test): nothing waits for it.
  function tell(method, params) {
    if (child.exitCode === null && !child.killed)
      child.stdio[3].write(JSON.stringify({ id: ++id, sessionId, method, params }) + "\0");
  }

  child.stdio[4].setEncoding("utf8").on("data", (chunk) => {
    const messages = (buffer + chunk).split("\0");
    buffer = messages.pop();
    for (const raw of messages) {
      const msg = JSON.parse(raw);
      if (pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      } else if (msg.method === "Fetch.requestPaused") {
        const { requestId, request } = msg.params;
        const response = respond(new URL(request.url));
        if (!response) {
          tell("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" });
          continue;
        }
        const [type, body] = response;
        tell("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: type }],
          body: Buffer.from(body).toString("base64"),
        });
      }
    }
  });

  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  ({ sessionId } = await send("Target.attachToTarget", { targetId, flatten: true }));
  await send("Fetch.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 375,
    height: 812,
    mobile: false,
    deviceScaleFactor: 1,
  });
  async function run(expression) {
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  }
  // A page may lead to another while it is waited on: the wait goes on there.
  async function until(expression, turns = 5) {
    try {
      await look(expression);
    } catch (error) {
      if (!turns || !/navigated|context was destroyed/i.test(error.message)) throw error;
      await until(expression, turns - 1);
    }
  }
  async function look(expression) {
    await run(`new Promise((resolve,reject) => {
      const end = performance.now() + 5000;
      function check() {
        // Between two pages there is a moment without a root element: nothing to read yet.
        if (document.documentElement && (${expression})) resolve(true);
        else if (performance.now() > end) reject(Error(${JSON.stringify(expression)} + " on " + location.href + ": " + document.body?.innerText.slice(0,500)));
        else setTimeout(check, 30);
      }
      check();
    })`);
  }
  let visitId = 0;
  async function visit(path) {
    // Repeated visits, even with the same #tab, need a fresh document.
    const dest = new URL(path, "https://site.test");
    dest.searchParams.set("visit", String(++visitId));
    const url = dest.href;
    await send("Page.navigate", { url });
    await until(`location.href === ${JSON.stringify(url)} && document.readyState === "complete"`);
  }
  return { visit, run, until, send };
}
