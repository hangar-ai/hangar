# Activity

What each of your agents just did, in one table at the bottom of the window. One click keeps only what waits for you.

Needs the V4 preview, Hangar 3.4.11 or later.

![A table of times, agents and actions at the bottom of the window, with one line in orange where an agent asks for a permission](https://hangarai.dev/docs/img/recipes/activity.webp)

[Download the kit](https://hangarai.dev/docs/kits/activity.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

- **Activity · Show** opens it.
- **Asked you** keeps the questions and the permissions.

## The code

`activity/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "activity",
  "name": "Activity",
  "description": "What every agent of the project just did, in one table.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`activity/main.mjs`

```js
import { basename } from 'node:path'

const KEEP = 200

/** An agent's event as a sentence and a tone, or nothing when it is a detail. */
function say(event) {
  switch (event.kind) {
    case 'turn':
      if (event.phase === 'start') return ['Started a turn', 'default']
      if (event.reason === 'error') return [event.error || 'Its turn failed', 'danger']
      return [event.reason === 'aborted' ? 'Was stopped' : 'Finished its turn', 'ok']
    case 'edit': return [`Changed ${basename(event.file)}`, 'default']
    case 'permission': return event.waiting ? [`Asks to use ${event.tool ?? 'a tool'}`, 'warn'] : null
    case 'ask': return event.phase === 'start' ? ['Asks you a question', 'warn'] : null
    case 'limit': return [event.message ?? 'Reached a usage limit', 'danger']
    default: return null
  }
}

export async function activate(hangar) {
  const rows = []
  let asked = false
  let names = new Map()

  const cell = (text, extra) => ({ content: { type: 'text', text, wrap: 'truncate', ...extra } })
  const draw = () => {
    const shown = rows.filter(row => !asked || row.tone === 'warn')
    return {
      type: 'column', spacing: 8, padding: 8, height: 'fill', children: [
        { type: 'row', spacing: 6, children: [
          { type: 'filter', label: 'Everything', count: String(rows.length), pressed: !asked, onPress: 1 },
          { type: 'filter', label: 'Asked you', count: String(rows.filter(row => row.tone === 'warn').length),
            pressed: asked, onPress: 2 }
        ] },
        shown.length ? {
          type: 'table', id: 'events', height: 'fill',
          columns: [
            { title: 'Time', width: { px: 72 } },
            { title: 'Agent', width: { px: 140 } },
            { title: 'What', width: 'fill' }
          ],
          rows: shown.map(row => ({
            cells: [cell(row.time, { tone: 'muted', numeric: true }), cell(row.agent), cell(row.text, { tone: row.tone })]
          }))
        } : { type: 'empty', title: 'Nothing yet', text: 'What your agents do shows here.' }
      ]
    }
  }

  const view = await hangar.window.createView('events', 'Activity', 'bottomDock', draw(), async ({ handler }) => {
    asked = handler === 2
    await view.update(draw())
  })

  // Agents can say many things in a second. Draw once for all of them.
  let waiting
  const redraw = () => {
    waiting ??= setTimeout(() => {
      waiting = undefined
      view.update(draw()).catch(() => {})
    }, 200)
  }
  hangar.subscriptions.add({ dispose: () => clearTimeout(waiting) })

  hangar.on('agent.event', async ({ pane, event }) => {
    const said = say(event)
    if (!said) return
    const time = new Date().toTimeString().slice(0, 8)
    if (!names.has(pane)) {
      const { panes } = await hangar.panes.list()
      names = new Map(panes.map(({ id, name }) => [id, name]))
    }
    rows.unshift({ time, agent: names.get(pane) ?? 'A closed pane', text: said[0], tone: said[1] })
    rows.length = Math.min(rows.length, KEEP)
    redraw()
  })

  await hangar.commands.register('show', 'Activity · Show', () => view.show())
}
```

[Download the kit](https://hangarai.dev/docs/kits/activity.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

## How it works

- [`agent.event`](https://hangarai.dev/docs/reference/events.md#agent.event) gives what an agent does, as it does it. `say` keeps the few kinds a person cares about.
- An agent can do many things in a second. `redraw` waits 200 ms and draws once for all of them.
- The list stops at 200 rows, so the kit does not grow all day.
- `event.file` is a full path. `pane` is an ID: `panes.list` gives the name that goes with it.

## Make it yours

- Send yourself a notification when an agent asks: `hangar.window.notify`.
- Write each line to a file, and read your day in the evening.
