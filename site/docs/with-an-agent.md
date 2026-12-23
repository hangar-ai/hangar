# Have an agent write it

Give your coding agent one address and say what you want. One file holds all it needs.

Needs the V4 preview, Hangar 3.4.11 or later.

## Ask for a kit

```text
Download https://hangarai.dev/docs/llms-full.txt and read all of it, then write a Hangar kit in ./my-kit that shows the tasks on hold in the status bar and lists them when I click.
```

“Download” matters: the web reader of many agents cuts a long page, or gives them only a summary of it.

Then give Hangar the folder: **Settings › Kits**, **Add from a folder**, then **Trust and enable**. Read the code before you do: [an extension has all your rights](https://hangarai.dev/docs/guides/trust.md).

If something does not work, tell the agent what you see. The kit’s card in **Settings › Kits** says why a kit did not start.

## What an agent can read

| Address | What it holds |
| --- | --- |
| [`/docs/llms-full.txt`](https://hangarai.dev/docs/llms-full.txt) | Everything: the rules, the types, complete kits, the guides and the reference. About 57,000 tokens. |
| [`/docs/llms.txt`](https://hangarai.dev/docs/llms.txt) | The list of the pages, a line each, for an agent that picks what it reads. |
| [`/docs/hangar.d.ts`](https://hangarai.dev/docs/hangar.d.ts) | The types of the API. |
| A page’s address with `.md` | That page, such as `/docs/guides/views.md`. |

**LLM**, at the top of each page, shows the page as an agent gets it, with buttons to copy it. Your choice stays from page to page.

The number of tokens is close, not exact: each model counts in its own way.

## The rules

What an agent has to know before it writes. They open `llms-full.txt`, and they are as useful to a person.

### Files

- A kit is a folder with `hangar-kit.json` and the file its `extension.main` names. It needs no `package.json`, no build and no install.
- Import only what comes with Node.js. A package has to be in the kit’s folder: Hangar installs nothing.
- `main` is an ES module, `.mjs`, that exports `activate(hangar)`. Every method of `hangar` returns a promise: `await` it. Only `hangar.on` does not.

`hangar-kit.json`

```json
{
  "schema": 3,
  "id": "on-hold",
  "name": "On hold",
  "version": "1.0.0",
  "description": "Shows the tasks on hold in the status bar, and lists them.",
  "hangar": ">=3.4.11",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`main.mjs`

```js
export async function activate(hangar) {
  // 1. What it shows, read from Hangar each time.
  let held = []
  async function read() {
    const { tasks } = await hangar.board.get()
    held = tasks.filter(task => task.blocked)
  }
  await read()

  // 2. Tools first: an agent may already be asking for the list.
  await hangar.mcp.registerTool('tasks_on_hold', {
    description: 'List the tasks on hold and why. Call it when the person asks what is stuck.'
  }, async () => {
    await read()
    return held.map(task => ({ id: task.id, title: task.title, why: task.blocked.reason }))
  })

  // 3. Views: functions that give the whole tree, and one listener each.
  // A task keeps its number, 100 and up: the list can change under a click.
  const ids = []
  const row = id => 100 + (ids.includes(id) ? ids.indexOf(id) : ids.push(id) - 1)
  const drawBar = () => ({ type: 'button', label: `${held.length} on hold`, kind: 'ghost', onPress: 1 })
  const drawPanel = () => ({
    type: 'page', children: [
      { type: 'header', title: 'On hold' },
      held.length
        ? { type: 'list', items: held.map(task => ({ title: task.title, sub: task.blocked.reason, onPress: row(task.id) })) }
        : { type: 'empty', title: 'Nothing on hold' }
    ]
  })
  const panel = await hangar.window.createView('panel', 'On hold', 'inspector', drawPanel(), async ({ handler }) => {
    const task = held.find(task => task.id === ids[handler - 100])
    if (!task) return
    try {
      await hangar.board.comment(task.id, 'Still on hold?')
    } catch (error) {
      await hangar.window.notify(error.message).catch(() => {})
    }
  })
  const bar = await hangar.window.createView('bar', 'On hold', 'statusBarTrailing', drawBar(), () => panel.show())

  // 4. Events: read again, draw again.
  hangar.on('board.changed', async () => {
    await read()
    await Promise.all([bar.update(drawBar()), panel.update(drawPanel())])
  })

  // 5. Commands.
  await hangar.commands.register('show', 'On hold · Show', () => panel.show(), { shortcut: 'secondary-alt-h' })
}
```

### Names

- `commands.register`, `createView`, `replaceView` and `publish` take a short name, such as `show`. Hangar puts the kit’s ID and a dot in front.
- `commands.execute` and `hangar.on('extension.…')` take the full name: `on-hold.show`, `extension.on-hold.shipped`.
- The name of a tool is shared by all the kits of the project: make it say what it does, such as `tasks_on_hold`. Letters, digits, `_` and `-`.

### Views

- A widget is a plain object. Use only the types, fields and words of the reference. There is no `style`, `class` or `color`. A wrong word in a field, or a required field left out, refuses the whole view. A `type` that does not exist draws nothing, without an error.
- `onPress`, `onInput` and the like are whole numbers of your choice, never functions. They all call the listener of the view with `{ handler, value }`.
- One `primary` button on screen is enough: Hangar draws more, but nothing stands out then.
- Give each row of a list its own number, and keep that number with the item, as `row` does above: a click can come from the list drawn just before. A row that needs buttons or a field takes them in `actions` and `body`: `{ title: 'Fix the login', actions: [{ type: 'button', label: 'Accept', onPress: 11 }], body: [{ type: 'textInput', id: 'why-1', value: why, onInput: 12 }] }`.
- `view.update` takes the whole new tree. Changing the old object does nothing.
- A panel does not scroll. Start it with a `page`, or put what grows in a `scroll`.
- A bar has the height of one button. Put one `button` or one `text` there.
- Give an `id` to each field. **At each `onInput`, keep the text and call `view.update` with it in `value`.** A field always shows its `value`: without that update, what the person types is erased. Do it before anything slow.

### What Hangar answers

- `board.get()` gives `{ tasks }` and `panes.list()` gives `{ panes }`, not lists.
- On hold is `task.blocked`, an object with a `reason`. It is not a column: the task stays in `todo`, and moving it elsewhere is refused.
- `task.assignee` is a name. For an agent that took the task, it is the name of its pane: compare it with `pane.name`. The person can write any name there, so the pane may not exist.
- Moving a task keeps its `assignee`, except to `todo`, which clears it.
- The dates are numbers, in milliseconds. `doing_since` says when a task entered `doing`. No date says it for the other columns: `updated_at`, the last change, is the closest.
- `board.update` replaces the lists you give. To add a label, give the old ones too.
- `board.changed` also comes after your own changes. Do not write to the board each time you hear it.
- From the palette or a shortcut, a command gets `null`, not an object.
- `agent.event` gives the ID of the pane. `panes.list()` has its name.

### Errors

- The person sees the error a command throws. Write it for them.
- Listeners do not wait for each other: a second event can come while the first is still at an `await`.
- From Hangar 3.4.14, the person also sees an error of the listener of a view or of an event. Before, nobody does: catch it, then say it with `window.notify` or in the view.
- `window.notify` fails when Hangar’s window is closed and, before Hangar 3.4.14, when the person is in another program. `view.show()` and the native commands fail when another project is on screen. Call all three from a command or a click, never in `activate`.
- In a timer or an event, add `.catch(() => {})` to them.
- A promise that fails with nobody to catch it stops the kit. Await it, or give it a `.catch`.

### Tools for agents

- Register the tools first. Then create the views, and only then do what is slow.
- The description is all the agent knows: say what the tool gives and when to call it.
- Return a small object. Throw a sentence that says what to do.
- `modifyTool` changes only Hangar’s own tools. What an agent types in other panes is `pane_send`, with `text` and `pane` (a name or an ID) or `panes` (a list of them). A command it runs in its own shell does not come through here. Only a hook, in a plugin, can stop it: see [Skills, hooks and MCP servers](https://hangarai.dev/docs/guides/agents.md#hooks). When a guard matters, tell the person what it does not see.
- The `description` you give `modifyTool` replaces the original. To add to it, read it first with `mcp.listTools()`, which also has the exact arguments of each tool.
- A tool has 90 seconds. For longer work, answer that it is running and let the agent call again.

### Files and programs of the project

- The project is in `hangar.workspace.cwd`. The process starts in the kit’s folder, so give `cwd` to each program you run.
- Run a program with `execFile` and a list of arguments, without a shell. Say something useful when it is missing.
- What you keep in a variable is gone after a reload. To keep it, write a file in `join(homedir(), '.hangar', 'kit-data', hangar.id)`, never in the kit’s folder. Create that folder first. For one state per project, name the file after `hangar.workspace.id`, which stays the same.
- `console.log` is safe. `process.stdout.write` breaks the kit.
- Hangar removes your commands, views and tools when the kit stops. A timer, a server or a process is yours to stop: `hangar.subscriptions.add({ dispose })`.

### Before you say it is done

- [ ] `node --check main.mjs` passes, and the manifest is valid JSON with `schema`, `id`, `name`, `version`, `description` and `extension`.
- [ ] Each widget has its required fields, and no field the reference does not name.
- [ ] Each number given to an `on…` field is answered in the listener.
- [ ] Tell the person: **Settings › Kits**, **Add from a folder**, **Trust and enable**. After a change, **Reload extension**. An agent already open may need a restart to see a new tool.
