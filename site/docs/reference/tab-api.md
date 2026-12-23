# Tab API

What the page of a [tab](https://hangarai.dev/docs/guides/tabs.md) can ask Hangar, through `window.hangar`.

`/_hangar/kit.js` gives the page this object. It is all there is: a tab has no network and no storage of its own.

| Member | What it does |
| --- | --- |
| `hangar.call(method, params?)` | Calls a method. A promise of its result, or an `Error` with a `code`. |
| `hangar.on(event, handler)` | Listens to an event. Gives a function that stops listening. |
| `hangar.ui` | [Hangar UI’s behaviours](https://hangarai.dev/docs/reference/hangar-ui.md#behaviours), once `/_hangar/kit-ui.js` is loaded. |
| `hangar.version` | `1`. |

```js
try {
  const panes = await hangar.call("panes.list");
  console.log(panes.map((pane) => pane.name));
} catch (error) {
  if (error.code === "denied") console.log("The project did not grant panes.read.");
  else throw error;
}
```

A call with no answer fails after 30 seconds with the code `timeout`: 130 for `command.run`. A tab can have 16 calls waiting at once.

## Methods

### `workspace.info()`

Needs `workspace.read`. Gives `{ id, name, folder }`: the project the tab is in. `folder` is its full path.

### `panes.list()`

Needs `panes.read`. Gives a list of the project’s panes, in their order.

| Field | Value | What it is |
| --- | --- | --- |
| `name` | text | Its name, what `panes.send` takes. |
| `agent` | text | `claude`, `codex`, another agent’s name, or `shell`. |
| `role` | text or null | `orchestrator`, `worker` or `manager`. |
| `state` | text or null | `working`, `waiting` for an answer, `yours` when it is done and not looked at yet, or `idle`. |
| `canSend` | true or false | Whether `panes.send` reaches it now. |

### `panes.send({ pane, text })`

Needs `panes.send`. Gives `{ queued: true, pane }`.

Leaves a message for an agent of the project, by the name of its pane. The agent gets it when it is free, marked as coming from your kit and never as typed by the person: it cannot approve anything for them. `text` is 1 to 20,000 characters. 10 a minute.

### `files.read({ path })`

Needs `files.read`. Gives the text of a file of the project.

`path` is relative to the project, without `..`. UTF-8, 1 MB at most. Nothing under `.git` is ever reached. A hidden file is refused, unless the tab [also has `files.write`](https://hangarai.dev/docs/guides/permissions.md#permissions-of-a-tab).

### `files.readBinary({ path })`

Needs `files.read`. Gives `{ base64, mime }`, for an image or a PDF of 10 MB at most: `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.avif`, `.bmp`, `.ico`, `.svg` or `.pdf`. Show it with a `data:` address.

### `files.list({ path?, pattern? })`

Needs `files.read`. Gives `{ files: [{ path, size, modified }], truncated }`: the files under a folder, all the way down, hidden ones included.

- 2,000 files at most, the nearest first. `truncated` says there were more.
- It does not go into `.git`, `node_modules`, `target` and `dist`, unless you ask for that folder by name. `.git` stays closed.
- `pattern` is a glob: `*` for any characters but a slash, `?` for one, `**/` for any folders. Without a slash, it is compared with the name of the file: `.env*`. With one, with its path: `config/**/*.json`.
- `modified` is in milliseconds.

### `files.write({ path, text, expected? })`

Needs `files.write`. Gives `{}`. Writes a whole text file of 1 MB at most, and makes its folders. 10 a minute.

Give `expected`, the text you last read. If an agent changed the file since, the call fails with `conflict` and nothing is written.

```js
const path = "notes/plan.md";
const before = await hangar.call("files.read", { path });
try {
  await hangar.call("files.write", { path, text: before + "\n- Try it on a phone", expected: before });
} catch (error) {
  if (error.code !== "conflict") throw error;
  console.log("The file changed meanwhile: read it again.");
}
```

### `files.writeBinary({ path, base64 })`

Needs `files.write`. Gives `{}`. Adds a new image, `.png`, `.jpg`, `.jpeg` or `.webp`, 10 MB at most. It never replaces a file: that is a `conflict`. It counts in the 10 a minute of `files.write`.

### `data.read({ path })`

Needs `data.read`. Gives `{ text }` from the kit’s own folder, or fails with `not_found`. 1 MB at most.

### `data.write({ path, text })`

Needs `data.write`. Gives `{}`. Writes a whole text file of 1 MB at most in the kit’s own folder, 100 MB in all. 10 a minute.

The folder is `~/.hangar/kit-data/<kit id>`. It is the same for every project, and stays when the kit is removed. A hook of the kit finds it at `$HANGAR_KITS_DATA/<kit id>`.

### `command.run({ name, args? })`

Needs `command:<name>`. Gives `{ exitCode, stdout, stderr, timedOut, truncated }`. Runs [a command the kit declares](#declared-commands).

An exit code other than 0 is an answer, not a failure. `stdout` and `stderr` keep 1 MB each. 4 commands of a kit can run at once.

### `loopback.fetch({ port, path, method?, body?, timeoutMs? })`

Needs `loopback:<port>`, for a port from 1024 to 65535. Gives `{ status, text }` from a server of this computer.

| Param | Value | What it is |
| --- | --- | --- |
| `port` | number, required | The port, on `127.0.0.1`. |
| `path` | text, required | Starts with `/`, already encoded, with its query. |
| `method` | text | `GET` or `POST`. `GET` when absent. |
| `body` | text | For a `POST`. Sent as JSON, 2 MB at most. |
| `timeoutMs` | number | 1 to 15,000. 5,000 when absent. |

Nothing there, or too late, is the code `unreachable`: an everyday state, when an editor is closed. Redirects are not followed. The answer can be 2 MB.

### `preview.show({ path })`

Needs `preview.show`. Gives `{ opened: true, path }`. Opens a file of the project beside the terminals, or loads it again when it is open.

### `notify({ title, body? })`

Needs `notify`. Sends a notification of the system. `title` is 120 characters at most, `body` 1,000. 5 a minute.

### `tab.params()`

No permission. Gives `{ params, caller }`: what the tab was opened with, and who opened it, `{ pane }` for an agent or `null` for the person.

### `tab.setTitle({ title })`

No permission. Its name, 40 characters at most. 120 a minute.

### `tab.setBadge({ state, text? })`

No permission. A small sign beside its name. `state` is `running`, `success`, `failure`, `neutral`, or `null` to take it away. `text` is 12 characters at most. 120 a minute.

It goes away when the page loads again: set it at the start.

## Events

| Event | Needs | When | Value |
| --- | --- | --- | --- |
| `panes.changed` | `panes.read` | A pane opened, closed, changed its name or its state | `{}`: call `panes.list` again |
| `tab.params` | nothing | A `singleton` tab got new params, or someone asked for the tab again | `{ params, caller }` |
| `theme` | nothing | The page loaded, or the theme, the language or the size changed | `{ scheme, locale, tokens }`. `kit.js` applies it for you |

There is no event for files: ask again from time to time, when `document.hidden` is false.

## Errors

| `error.code` | When |
| --- | --- |
| `denied` | The tab does not have the permission, for this port or this command. Or the pane’s agent cannot get messages now. |
| `invalid` | The params are not what the method takes. |
| `not_found` | No such pane or file, or the program of a command is not installed. |
| `conflict` | The file changed since it was read, or something is already there. Nothing was written. |
| `unsupported` | `files.readBinary` on something else than an image or a PDF. |
| `rate_limited` | Over a limit of this page. Try again later. |
| `unreachable` | Nothing answers on that port. |
| `bad_args` | An argument of a command is missing, or does not follow its rule. |
| `busy` | 4 commands of the kit are already running. |
| `unavailable` | Hangar cannot do it now, or the page is not open as a tab. |
| `failed` | It was tried, and failed. The message says why. |
| `timeout` | Hangar did not answer. |
| `unknown` | No such method. |

## Declared commands

A tab can use the programs of the computer, such as `gh` or `docker`, if the kit names the exact command first. The person reads it before they accept.

`hangar-kit.json`

```json
{
  "schema": 1,
  "id": "ci",
  "name": "CI",
  "description": "The state of a CI run, read with gh.",
  "version": "1.0.0",
  "commands": {
    "ci-run": {
      "description": "The state of a CI run.",
      "run": ["gh", "run", "view", "{run}", "--json", "status,conclusion"],
      "args": { "run": { "pattern": "[0-9]+", "description": "The number of the run" } },
      "timeoutSeconds": 20
    }
  },
  "tabs": [
    { "id": "ci", "title": "CI", "entry": "ci.html", "permissions": ["command:ci-run"] }
  ]
}
```

```js
const { exitCode, stdout, stderr } = await hangar.call("command.run", { name: "ci-run", args: { run: "4122" } });
if (exitCode === 0) console.log(JSON.parse(stdout).status);
else console.log(stderr);
```

- There is **no shell**. Each item of `run` is one argument, so a value with `;` or `$(…)` is only text.
- A value has to follow the whole `pattern`, and cannot start with `-`: it never becomes an option.
- The program is looked for on the `PATH`. A path is refused. The command starts in the folder of the project, with the person’s environment and logins.
- `{kitDir}` is the folder of the kit, for a script of yours: `["node", "{kitDir}/tools/audit.js"]`.
- On Windows, a `.cmd` or a `.bat` is refused, and `npm`, `pnpm` and `npx` are such files. Run `node` on a script of yours instead.
- Past `timeoutSeconds`, the program is killed with what it started, and `timedOut` is true.

## Without `kit.js`

Under it are plain messages. The page posts a question to `window.parent`, and gets an answer with the same `id`.

```json
{ "hangar": 1, "id": "7", "method": "panes.list", "params": {} }
```

```json
{ "hangar": 1, "id": "7", "result": [] }
```

```json
{ "hangar": 1, "id": "7", "error": { "code": "denied", "message": "this tab was not granted panes.read" } }
```

```json
{ "hangar": 1, "event": "panes.changed", "data": {} }
```
