# Tabs

A tab is a page of your kit, beside the terminals. It is isolated from the computer, and reaches Hangar through a few methods, each with its permission.

> **Note.** A tab is an HTML page. It opens in Hangar v3, the default app. The V4 preview does not show HTML tabs. From Hangar 3.4.14, its **Kits** menu says so beside them. To draw in V4, write a [view](https://hangarai.dev/docs/guides/views.md) or a [native tab](https://hangarai.dev/docs/guides/native-tabs.md).

## A first tab

Two files are enough. This kit lists the agents of the project and asks one where it is at.

`hangar-kit.json`

```json
{
  "schema": 1,
  "id": "team",
  "name": "Team",
  "description": "Who works on this project, and a button to ask how it goes.",
  "version": "1.0.0",
  "tabs": [
    {
      "id": "team",
      "title": "Team",
      "entry": "team.html",
      "permissions": ["panes.read", "panes.send"]
    }
  ]
}
```

`team.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Team</title>
    <link rel="stylesheet" href="/_hangar/kit.css" />
    <script src="/_hangar/kit.js"></script>
  </head>
  <body>
    <main class="kit-page">
      <ul id="team" class="kit-rows kit-rows--group"></ul>
      <p id="empty" class="kit-empty" hidden>No agent in this project yet.</p>
    </main>
    <script>
      const { call, on } = window.hangar;

      async function show() {
        const agents = (await call("panes.list")).filter((pane) => pane.agent !== "shell");
        document.getElementById("empty").hidden = agents.length > 0;
        document.getElementById("team").replaceChildren(...agents.map(row));
      }

      function row(pane) {
        const item = document.createElement("li");
        item.className = "kit-row";
        const name = document.createElement("span");
        name.className = "kit-row__main";
        name.textContent = `${pane.name} · ${pane.state ?? pane.agent}`;
        const ask = document.createElement("button");
        ask.className = "kit-btn kit-btn--small";
        ask.textContent = "How is it going?";
        ask.disabled = !pane.canSend;
        ask.onclick = () => call("panes.send", { pane: pane.name, text: "In one sentence: where are you at?" });
        item.append(name, ask);
        return item;
      }

      on("panes.changed", show);
      show();
    </script>
  </body>
</html>
```

In Hangar, open **Settings › Kits**, add the folder, then enable the kit on a project. Hangar shows what the tab asks for, and the person accepts it. The tab then opens from the **Kits** menu of the project or from the palette.

- `kit.js` gives the page `window.hangar`: `call` for a [method](https://hangarai.dev/docs/reference/tab-api.md#methods), `on` for an [event](https://hangarai.dev/docs/reference/tab-api.md#events).
- `kit.css` gives it Hangar’s look, in the person’s theme. [All its classes](https://hangarai.dev/docs/reference/hangar-ui.md).
- Reload the tab from its bar after you change a file.

## What the page can and cannot do

- It has **no network**. `fetch`, images and scripts from elsewhere are refused. Data comes through [`command.run`](https://hangarai.dev/docs/reference/tab-api.md#declared-commands) or [`loopback.fetch`](https://hangarai.dev/docs/reference/tab-api.md#loopback.fetch).
- It has **no storage** of its own: no `localStorage`, no cookies. Keep things with [`data.write`](https://hangarai.dev/docs/reference/tab-api.md#data.write).
- It opens no window and no `alert`. Inline scripts, modules and WebAssembly run. `eval` does not.
- Name your files with relative addresses. The only absolute ones are Hangar’s, under `/_hangar/`.
- It stays one page. If it goes to another document, Hangar closes it until the person reloads the tab.

## Give it params

A tab can take values from whoever opens it, such as the number of a CI run. Declare them:

```json
{
  "id": "run",
  "title": "CI run",
  "entry": "run.html",
  "permissions": [],
  "params": {
    "run": { "description": "The number of the run", "pattern": "[0-9]+" }
  }
}
```

The page asks for them with `tab.params`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>CI run</title>
    <link rel="stylesheet" href="/_hangar/kit.css" />
    <script src="/_hangar/kit.js"></script>
  </head>
  <body>
    <main class="kit-page"><h1 id="title" class="kit-header__title"></h1></main>
    <script>
      async function show({ params }) {
        const title = params.run ? `Run ${params.run}` : "Which run?";
        document.getElementById("title").textContent = title;
        await window.hangar.call("tab.setTitle", { title });
      }
      window.hangar.on("tab.params", show);
      window.hangar.call("tab.params").then(show);
    </script>
  </body>
</html>
```

The person opens a tab without params: always have something to show for none. One tab opens for each set of params. With `"singleton": true`, there is a single tab, and the page hears `tab.params` when they change.

## Open it from an agent

An agent sees the tabs of the project with `kit_tab_list`, with the description of each param, and opens one with `kit_tab_open`. Your page knows who asked: `caller` in `tab.params` is `{ pane }`, or `null` for the person. Answer with `panes.send`.

A [hook](https://hangarai.dev/docs/guides/agents.md#open-a-tab-from-a-hook) can open one too.

## Or write it in Rust

A [native tab](https://hangarai.dev/docs/guides/native-tabs.md) is Rust compiled to WebAssembly. Hangar draws it with its own widgets, in V4 and in v3, with the same permissions and methods.
