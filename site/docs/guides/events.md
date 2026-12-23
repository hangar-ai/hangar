# Events

Hangar says what just changed. Listen, then read what you need.

Needs the V4 preview, Hangar 3.4.11 or later.

## Listen

```js
async function count() {
  const { tasks } = await hangar.board.get()
  return tasks.filter(task => task.column === 'doing').length
}
const draw = async () => ({ type: 'text', text: `${await count()} in progress` })

const view = await hangar.window.createView('doing', 'In progress', 'statusBarLeading', await draw())
hangar.on('board.changed', async () => view.update(await draw()))
```

`board.changed`, `memory.changed` and `kits.changed` carry nothing: they say that something changed, and you read it again. The others carry what happened. [Every event](https://hangarai.dev/docs/reference/events.md).

`on` is the only method that is not asynchronous. It returns an object with `dispose()`, to stop listening.

## Agents

`agent.event` tells what every agent of the project does, as it does it. `event.kind` says what it is.

```js
hangar.on('agent.event', async ({ pane, event }) => {
  if (event.kind !== 'turn' || event.phase !== 'end') return
  const { panes } = await hangar.panes.list()
  const name = panes.find(one => one.id === pane)?.name ?? 'An agent'
  if (event.reason === 'error') await hangar.window.notify(`${name} stopped on an error`).catch(() => {})
})
```

`window.notify` fails when Hangar’s window is closed, hence the `catch`. Before Hangar 3.4.14, it also fails when the person is in another program.

| To know that an agent | Look for |
| --- | --- |
| Starts or ends a turn | `kind: 'turn'`, with `phase` |
| Waits for a permission | `kind: 'permission'`, with `waiting: true` |
| Asks the person a question | `kind: 'ask'`, with `phase: 'start'` |
| Changed a file | `kind: 'edit'`, with `file` |
| Uses a tool | `kind: 'tool'`, with `tool` and `input` |
| Reached a usage limit | `kind: 'limit'` |

What an agent reports depends on the agent. Do not count on every kind from every one. [All the kinds and their fields](https://hangarai.dev/docs/reference/events.md#agent.event).

## Between kits

A kit can speak to the others of its project. What it publishes reaches them under its own ID.

```js
hangar.on(`extension.${hangar.id}.shipped`, data =>
  hangar.window.notify(`${data.version} is out`).catch(() => {}))
await hangar.publish('shipped', { version: '2.4.0' })
```

Nobody answers an event. To ask another kit for something, run [one of its commands](https://hangarai.dev/docs/guides/commands.md#take-arguments-give-an-answer).

## Do little, or do it once

Agents can send many events in a second. If each one redraws your view, wait a moment and draw once for all.

```js
const seen = new Map()
const draw = () => ({
  type: 'list', items: [...seen].map(([title, count]) => ({ title, sub: `${count} changes` }))
})
const view = await hangar.window.createView('files', 'Files', 'inspector', draw())

let waiting
hangar.on('agent.event', ({ event }) => {
  if (event.kind !== 'edit') return
  seen.set(event.file, (seen.get(event.file) ?? 0) + 1)
  waiting ??= setTimeout(() => {
    waiting = null
    view.update(draw()).catch(() => {})
  }, 200)
})
```

A kit that does not keep up loses events rather than slowing Hangar down. It then receives `events.lost`, with how many. Read everything again.

```js
const refresh = () => hangar.board.get()
hangar.on('board.changed', refresh)
hangar.on('events.lost', refresh)
```
