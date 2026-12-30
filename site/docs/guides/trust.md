# Trust, life and limits of an extension

An extension is a program that runs on the person’s computer with all of their rights. Nothing holds it back. Say so, and deserve it.

Needs Hangar V4, 3.4.11 or later.

## What it can do

> **Warning.** An extension is not sandboxed. It can read any file of the person, use their logins, reach the network, run programs and change every setting of Hangar. Give the same trust to a kit’s extension as to a program you install.

It runs in a process of its own. That protects Hangar from a crash of the kit, and nothing else.

If a kit only has a page to show, write a [tab](https://hangarai.dev/docs/guides/tabs.md) instead. A tab is isolated, and the person sees and accepts [each permission](https://hangarai.dev/docs/guides/permissions.md) it asks for.

## What the person grants

**Trust and enable** is one grant, for one project on this computer. Enabling a kit for all projects does not grant its extension anywhere: each project asks.

The person has to trust it again when any of these changes:

- the installed version of the kit, or its commit,
- the `main` file or the `runtime` in its manifest,
- the folder of the project.

A kit [linked from a folder](https://hangarai.dev/docs/guides/publish.md#from-a-folder) is read live. Trust covers the edits to come, which is what you want for your own kit, and what to think about before you trust the folder of someone else.

An extension runs on the computer that has the project, and is trusted on that computer. For a project of another of your computers, **Settings › Kits** says whether it is trusted there. A server runs no kit.

## When it runs

| When | What Hangar does |
| --- | --- |
| Hangar starts, or the kit is trusted | Starts one process for each project the kit is trusted in, even when the project is not on screen |
| `activate` ends | The kit is ready. It has 30 seconds |
| **Reload extension** | Stops the process and starts a new one from the files on disk |
| The kit is disabled, updated or removed, or Hangar quits | Stops the process |
| The process crashes | Shows why on the kit’s card, and leaves it stopped until a reload |

Two projects mean two processes. They share nothing: use a file, or [memory](https://hangarai.dev/docs/guides/panes-board-memory.md#memory), when they must.

## Stop cleanly

Hangar removes everything the kit registered: commands, views, tools. What you started yourself is yours to stop.

```js
const timer = setInterval(() => hangar.publish('tick').catch(() => {}), 60_000)
hangar.subscriptions.add({ dispose: () => clearInterval(timer) })
```

You can also export `deactivate`. Both run when the kit stops, and have half a second before the process is killed. Hangar no longer answers at that point: only clean up what is local.

```js
import { createServer } from 'node:http'

let server

export async function activate(hangar) {
  server = createServer((request, response) => response.end(hangar.workspace.id))
  await new Promise(ready => server.listen(0, '127.0.0.1', ready))
}

export function deactivate() {
  server?.close()
}
```

## Files and packages

- `import` finds the files of your kit and what stands in its `node_modules`. Hangar installs nothing: a kit you share carries what it needs, or bundles it in one file.
- The process starts in the kit’s folder. The project’s is `hangar.workspace.cwd`.
- Do not write in the kit’s folder: an update replaces it.
- Standard output carries the conversation with Hangar. `console.log` is safe, since it goes to standard error. `process.stdout.write` is not.

## Good manners

- Say in your kit’s description what it changes, replaces or hides.
- Do nothing that costs or destroys without a click of the person.
- Keep secrets out of views, tasks and memory: agents read them.
- Tell the person when something fails. A view that stays empty says nothing.
