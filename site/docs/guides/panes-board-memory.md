# Panes, board and memory

What a person does in Hangar, a kit can do too. It always works on its own project, on screen or not.

Needs the V4 preview, Hangar 3.4.11 or later.

## Panes

A pane is a terminal: a shell, or an agent in it.

```js
await hangar.commands.register('server', 'Dev · Open the server', async () => {
  const { panes } = await hangar.panes.list()
  if (panes.some(pane => pane.name === 'server')) return
  const { pane } = await hangar.panes.create({ name: 'server', agent: 'shell' })
  await hangar.panes.send(pane.id, 'npm run dev')
})
```

Methods take a pane by its name or its ID. A name is unique in the whole of Hangar, not only in your project, so check before you create one, and keep the ID.

### Talk to an agent

```js
await hangar.commands.register('review', 'Agents · Ask for a review', async () => {
  const { pane } = await hangar.panes.create({
    agent: 'codex', prompt: 'Review the changes on this branch. List only real bugs.'
  })
  await hangar.window.notify(`${pane.name} is reading`)
})
```

`prompt` is an agent’s first message. Later ones go through `panes.send`. They reach the agent at its next step, even in the middle of a turn, marked as not typed by the person.

`panes.list` says what each agent is doing, in `activity`:

| `activity` | The agent |
| --- | --- |
| `working` | is in the middle of a turn |
| `waiting` | waits for the person, for a permission or an answer |
| `yours` | has finished its turn, and the person has not looked yet |
| `idle` | has nothing to do |
| `null` | is a shell, or Hangar cannot tell |

### Read a terminal

```js
const { text } = await hangar.panes.read('Shell', { lines: 20 })
const address = text.match(/http:\/\/localhost:\d+/)?.[0]
if (address) await hangar.window.notify(`The server is at ${address}`)
```

It gives the last lines of the terminal as plain text, 60 when you do not say. To know when an agent has finished, [listen to its events](https://hangarai.dev/docs/guides/events.md#agents) rather than reading its terminal again and again.

## Board

The board belongs to the project. The person, the agents and every kit share it.

```js
const task = await hangar.board.create({
  title: 'Renew the certificate',
  description: 'It ends on the 30th.',
  labels: ['ops'],
  priority: 3
})
await hangar.board.comment(task.id, 'The new one is ordered.')
await hangar.board.update(task.id, { column: 'doing', assignee: 'Ada' })
```

`assignee` is a name: the pane’s, when an agent took the task. A task goes through `todo`, `doing`, `review` and `done`, and loses its `assignee` when it goes back to `todo`. A higher `priority` is more urgent.

`update` replaces the lists you give, such as `labels`. To add a label, give the old ones with it.

```js
const { tasks } = await hangar.board.get()
for (const task of tasks.filter(task => task.column === 'review' && !task.labels.includes('to-read'))) {
  await hangar.board.update(task.id, { labels: [...task.labels, 'to-read'] })
}
```

## Memory

Memory holds short facts that agents search at the start of their work. Write what is true for long, and rarely.

```js
const facts = await hangar.memory.list()
if (!facts.some(fact => fact.title === 'How to release')) {
  await hangar.memory.write({
    title: 'How to release',
    content: 'Run npm run release on main. It asks for the version and pushes the tag.',
    tags: ['release']
  })
}
```

`scope: 'global'` shares a fact with every project of the person. Leave it out as a rule.

## Your kit’s own state

The memory is for facts, not for your kit’s settings. Keep those in a file under `~/.hangar/kit-data/<kit id>`, one for each project. An update never touches that folder, but it can replace the one the kit is in.

```js
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

export async function activate(hangar) {
  const folder = join(homedir(), '.hangar', 'kit-data', hangar.id)
  const file = join(folder, `${hangar.workspace.id}.json`)
  const state = await readFile(file, 'utf8').then(JSON.parse).catch(() => ({ quiet: false }))

  await hangar.commands.register('quiet', 'Alerts · On or off', async () => {
    state.quiet = !state.quiet
    await mkdir(folder, { recursive: true })
    await writeFile(file, JSON.stringify(state))
    await hangar.window.notify(state.quiet ? 'Alerts are off' : 'Alerts are on')
  })
}
```

## Anything else

`hangar.control` runs [any operation](https://hangarai.dev/docs/reference/operations.md) an agent has as a tool: show a file beside the terminals, a 3D model, an image.

```js
import { join } from 'node:path'

export async function activate(hangar) {
  await hangar.commands.register('report', 'Report · Show', () =>
    hangar.control('preview_show', { path: join(hangar.workspace.cwd, 'report.html') }))
}
```
