# Dev panes

One shortcut opens a terminal for each script you always start by hand, and runs it.

Needs the V4 preview, Hangar 3.4.11 or later.

![Three shell panes opened by the kit beside an agent, each running one script of the project](https://hangarai.dev/docs/img/recipes/dev-panes.webp)

[Download the kit](https://hangarai.dev/docs/kits/dev-panes.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

- **Dev panes · Open**, or `Ctrl+Alt+D` (`Cmd+Option+D` on macOS), opens one pane for each of `dev`, `start`, `test:watch` and `logs` that `package.json` has.
- Press it again after you closed one: only the missing pane comes back.
- **Dev panes · Close** closes them all.

## The code

`dev-panes/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "dev-panes",
  "name": "Dev panes",
  "description": "Open the project’s server, tests and logs with one shortcut.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`dev-panes/main.mjs`

```js
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

// The scripts of package.json to open, in this order, when the project has them.
const SCRIPTS = ['dev', 'start', 'test:watch', 'logs']

export async function activate(hangar) {
  const { cwd } = hangar.workspace
  const project = basename(cwd)

  async function scripts() {
    const file = await readFile(join(cwd, 'package.json'), 'utf8').catch(() => {
      throw new Error('No package.json in this project')
    })
    const has = JSON.parse(file).scripts ?? {}
    const found = SCRIPTS.filter(name => has[name])
    if (!found.length) throw new Error(`package.json has none of: ${SCRIPTS.join(', ')}`)
    return found
  }

  function runner() {
    if (existsSync(join(cwd, 'pnpm-lock.yaml'))) return 'pnpm'
    if (existsSync(join(cwd, 'yarn.lock'))) return 'yarn'
    if (existsSync(join(cwd, 'bun.lock')) || existsSync(join(cwd, 'bun.lockb'))) return 'bun'
    return 'npm'
  }

  // A pane's name is unique across Hangar, so it carries the project's.
  const nameOf = script => `${script} ${project}`

  async function open() {
    const wanted = await scripts()
    const { panes } = await hangar.panes.list()
    let near
    for (const script of wanted) {
      const name = nameOf(script)
      if (!panes.some(pane => pane.name === name)) {
        await hangar.panes.create({ name, agent: 'shell', ...(near && { near }) })
        await hangar.panes.send(name, `${runner()} run ${script}`)
      }
      near = name
    }
  }

  async function close() {
    const { panes } = await hangar.panes.list()
    const ours = new Set(SCRIPTS.map(nameOf))
    for (const pane of panes.filter(pane => ours.has(pane.name))) await hangar.panes.close(pane.id)
  }

  await hangar.commands.register('open', 'Dev panes · Open', open, { shortcut: 'secondary-alt-d' })
  await hangar.commands.register('close', 'Dev panes · Close', close)
}
```

[Download the kit](https://hangarai.dev/docs/kits/dev-panes.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

## How it works

- `hangar.workspace.cwd` is the folder of the project. The kit reads its files with Node.js, as any program would.
- An error thrown by a command is shown to the person: write it for them.
- `near` puts each new pane beside the one before.
- A pane’s name is unique across all of Hangar. The kit puts the project’s name in it, so two projects can have their `dev` pane.

## Make it yours

- Change `SCRIPTS`.
- Open an agent too: `hangar.panes.create({ name: 'Reviewer', agent: 'claude' })`.
