# Standup

What is on hold, in progress, to review and done since yesterday. You see it in the inspector, and your agents can ask for it.

Needs the V4 preview, Hangar 3.4.11 or later.

![The Standup panel: one task on hold with its reason, tasks in progress with who holds them, and what was done since yesterday](https://hangarai.dev/docs/img/recipes/standup.webp)

[Download the kit](https://hangarai.dev/docs/kits/standup.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

- **Standup · Show** in the palette, or `Ctrl+Alt+S` (`Cmd+Option+S` on macOS), opens it.
- Ask an agent “what happened since yesterday?”: it calls the tool `standup`.

## The code

`standup/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "standup",
  "name": "Standup",
  "description": "What is in progress, on hold and done since yesterday.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`standup/main.mjs`

```js
const DAY = 24 * 60 * 60 * 1000

export async function activate(hangar) {
  async function read() {
    const { tasks } = await hangar.board.get()
    return {
      doing: tasks.filter(task => task.column === 'doing'),
      hold: tasks.filter(task => task.blocked),
      review: tasks.filter(task => task.column === 'review'),
      done: tasks.filter(task => task.column === 'done' && Date.now() - task.updated_at < DAY)
    }
  }

  const row = (task, status, label, sub) => ({
    lead: { type: 'glyph', status, label },
    title: task.title,
    ...(sub && { sub }),
    ...(status === 'running' && task.progress && {
      end: { type: 'text', text: `${task.progress.percent}%`, tone: 'muted', numeric: true }
    })
  })
  const section = (title, items) => items.length
    ? [{ type: 'section', title, count: String(items.length), children: [{ type: 'list', items }] }]
    : []

  async function draw() {
    const { doing, hold, review, done } = await read()
    const sections = [
      ...section('On hold', hold.map(task => row(task, 'waiting', 'On hold', task.blocked.reason))),
      ...section('In progress', doing.map(task => row(task, 'running', 'In progress',
        [task.assignee, task.progress?.note].filter(Boolean).join(' · ')))),
      ...section('To review', review.map(task => row(task, 'neutral', 'To review', task.assignee))),
      ...section('Done since yesterday', done.map(task => row(task, 'success', 'Done', task.assignee)))
    ]
    return {
      type: 'page', children: [
        { type: 'header', title: 'Standup', actions: [
          { type: 'button', label: 'Open the board', kind: 'ghost', onPress: 1 }
        ] },
        ...(sections.length ? sections : [
          { type: 'empty', title: 'A quiet day', text: 'Nothing in progress, and nothing done since yesterday.' }
        ])
      ]
    }
  }

  const view = await hangar.window.createView('today', 'Standup', 'inspector', await draw(), async () => {
    await hangar.commands.executeNative('board.open')
  })
  hangar.on('board.changed', async () => view.update(await draw()))
  // "Since yesterday" moves on even when the board does not.
  const timer = setInterval(async () => view.update(await draw()).catch(() => {}), 10 * 60 * 1000)
  hangar.subscriptions.add({ dispose: () => clearInterval(timer) })

  await hangar.commands.register('show', 'Standup · Show', () => view.show(), { shortcut: 'secondary-alt-s' })

  const brief = task => ({ title: task.title, who: task.assignee, why: task.blocked?.reason })
  await hangar.mcp.registerTool('standup', {
    description: 'What is on hold, in progress, to review and done since yesterday in this project.'
  }, async () => Object.fromEntries(
    Object.entries(await read()).map(([name, tasks]) => [name, tasks.map(brief)])
  ))
}
```

[Download the kit](https://hangarai.dev/docs/kits/standup.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

## How it works

- `read` sorts the tasks once. The view and the tool both use it, so they always agree.
- `draw` gives the whole view each time. Hangar works out what changed on screen.
- `board.changed` says that something moved, not what: the kit reads the board again.
- The tool answers a small object, not whole tasks. An agent pays for every word it reads.

## Make it yours

- Change `DAY` to look at the last week.
- Add a button that opens a pane on a task: see [Panes, board and memory](https://hangarai.dev/docs/guides/panes-board-memory.md).
