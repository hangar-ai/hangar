# Branch chip

The branch you are on and how many files changed, always in sight in the title bar.

Needs the V4 preview, Hangar 3.4.11 or later.

![The title bar with the branch checkout and its number of changed files](https://hangarai.dev/docs/img/recipes/branch-chip.webp)

[Download the kit](https://hangarai.dev/docs/kits/branch-chip.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

- A click opens Git.

## The code

`branch-chip/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "branch-chip",
  "name": "Branch chip",
  "description": "The Git branch and its changes, in the title bar.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`branch-chip/main.mjs`

```js
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

export async function activate(hangar) {
  const git = async (...args) =>
    (await run('git', args, { cwd: hangar.workspace.cwd })).stdout.trim()

  async function draw() {
    try {
      const branch = await git('branch', '--show-current') || await git('rev-parse', '--short', 'HEAD')
      const changed = (await git('status', '--porcelain')).split('\n').filter(Boolean).length
      return {
        type: 'button', kind: 'ghost', onPress: 1,
        label: changed ? `${branch} · ${changed} changed` : branch,
        tooltip: 'Open Git'
      }
    } catch {
      return { type: 'text', text: 'No Git here', tone: 'muted' }
    }
  }

  let shown = await draw()
  const view = await hangar.window.createView('branch', 'Branch', 'titleBarTrailing', shown, () =>
    hangar.commands.executeNative('board.open-git'))

  async function refresh() {
    const next = await draw()
    if (JSON.stringify(next) === JSON.stringify(shown)) return
    shown = next
    await view.update(next)
  }

  // An agent just changed a file, or ended its turn.
  hangar.on('agent.event', ({ event }) => {
    if (event.kind === 'edit' || (event.kind === 'turn' && event.phase === 'end')) return refresh()
  })
  // And what you do yourself, in a terminal.
  const timer = setInterval(() => refresh().catch(() => {}), 5000)
  hangar.subscriptions.add({ dispose: () => clearInterval(timer) })
}
```

[Download the kit](https://hangarai.dev/docs/kits/branch-chip.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

## How it works

- The slot `titleBarTrailing` gives a few pixels of height: one button is enough.
- It draws again when an agent changes a file or ends its turn, and every five seconds for what you do yourself.
- It sends a new view only when the text changed.
- `executeNative` runs a command of Hangar, here **Git**. [All of them](https://hangarai.dev/docs/reference/native.md#commands).

## Make it yours

- Show the last CI run instead, with `gh run list --limit 1 --json status`.
- Move it to the status bar: change the slot to `statusBarLeading`.
