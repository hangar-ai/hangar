# Quickstart

You will write Focus, a kit that holds one line: what matters today. You type it, your agents can read it.

Needs Hangar V4, 3.4.11 or later.

## Before you start

- **Node.js 18 or later**, on your `PATH`. Hangar starts your code with it.
- **Hangar V4**, the version we recommend and the one a new install opens. If you are in the classic window, open **Settings › Hangar version** and choose **Restart in Hangar V4**. Your projects, tasks and settings are the same there, and the classic window stays one click away.
- **A project on this computer**, open in Hangar. An extension runs on the computer that has the project, and not on a server.

## 1. A command

Make a folder named `focus`, wherever you like, with two files.

`hangar-kit.json`

```json
{
  "schema": 3,
  "id": "focus",
  "name": "Focus",
  "description": "Keep what matters today in sight, yours and your agents’.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`main.mjs`

```js
export async function activate(hangar) {
  await hangar.commands.register('show', 'Focus · Show', () =>
    hangar.window.notify('Nothing to focus on yet'))
}
```

The manifest says which file to run. Hangar calls its `activate` once, with an object that holds everything a kit can do.

Now give it to Hangar:

1. Open the settings with `Ctrl+,`, or `Cmd+,` on macOS, and choose **Kits**. **Manage kits** in the palette, `Ctrl+Shift+P` or `Cmd+Shift+P`, goes there too.
2. Choose **Add from a folder**, then your `focus` folder. It is linked, not copied.
3. The card of the kit says what an extension can do on your computer. This one is yours: choose **Trust and enable**.

![The Kits page of the settings, with the card of Focus and its Trust and enable button](https://hangarai.dev/docs/img/quickstart/trust.webp)

The card now says **Enabled**. Close the settings, open the palette, type `focus` and press Enter. The message shows in the top right corner of the window.

![The command in the palette](https://hangarai.dev/docs/img/quickstart/command.webp)

## 2. A view

Replace what `main.mjs` holds.

`main.mjs`

```js
export async function activate(hangar) {
  let focus = ''

  const draw = () => ({
    type: 'column', spacing: 12, padding: 12, children: [
      { type: 'header', title: 'Focus' },
      { type: 'textInput', id: 'focus', value: focus, placeholder: 'What matters today?', onInput: 1 },
      { type: 'text', text: focus ? 'Your agents can read it.' : 'Write one thing.', tone: 'muted' }
    ]
  })

  const view = await hangar.window.createView('panel', 'Focus', 'inspector', draw(), async event => {
    if (event.handler === 1) focus = event.value.text
    await view.update(draw())
  })

  await hangar.commands.register('show', 'Focus · Show', () => view.show(), {
    shortcut: 'secondary-alt-f'
  })
}
```

Save, then choose **Reload extension** on the card of the kit. Press `Ctrl+Alt+F`, or `Cmd+Option+F` on macOS: the panel opens on the right. Type in it.

![The panel of Focus on the right of the window, with a line typed in it](https://hangarai.dev/docs/img/quickstart/view.webp)

- `draw` returns a tree of [widgets](https://hangarai.dev/docs/reference/widgets.md). You never write a colour or a font.
- `onInput: 1` is a number you choose. It comes back in `event.handler` when the person types, with the text in `event.value`.
- `view.update` draws the new tree. The caret stays where it was.

## 3. An MCP tool

Your agents already talk to Hangar’s MCP server. Add a tool to it, at the end of `activate`. Here is the whole file.

`main.mjs`

```js
export async function activate(hangar) {
  let focus = ''

  const draw = () => ({
    type: 'column', spacing: 12, padding: 12, children: [
      { type: 'header', title: 'Focus' },
      { type: 'textInput', id: 'focus', value: focus, placeholder: 'What matters today?', onInput: 1 },
      { type: 'text', text: focus ? 'Your agents can read it.' : 'Write one thing.', tone: 'muted' }
    ]
  })

  const view = await hangar.window.createView('panel', 'Focus', 'inspector', draw(), async event => {
    if (event.handler === 1) focus = event.value.text
    await view.update(draw())
  })

  await hangar.commands.register('show', 'Focus · Show', () => view.show(), {
    shortcut: 'secondary-alt-f'
  })

  await hangar.mcp.registerTool('current_focus', {
    description: 'Read what the person wants to get done today. Call it before you choose what to work on.'
  }, () => ({ focus: focus || null }))
}
```

Choose **Reload extension** once more and type your focus again: it lives in memory, so a reload empties it. Then ask an agent of this project what your focus is. If it does not see the tool, restart its pane: some agents read the list of tools only when they start.

![An agent that reads the focus with the current_focus tool](https://hangarai.dev/docs/img/quickstart/tool.webp)

[Download the kit](https://hangarai.dev/docs/kits/focus.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

## When something goes wrong

- **The kit does not start.** The reason shows in red on its card.
- **A command fails.** What it threw shows in a message in the top right corner.
- **A view or an event fails.** The same, from Hangar 3.4.14. The whole trace of the last error is on the kit’s card, behind **Details**.
- **What you write with `console.log`** goes to the terminal Hangar was started from. Start it from one while you write a kit.

## Next

- Read [Commands](https://hangarai.dev/docs/guides/commands.md), [Views](https://hangarai.dev/docs/guides/views.md) and [MCP tools](https://hangarai.dev/docs/guides/mcp-tools.md) for what else each can do.
- Start from a [recipe](https://hangarai.dev/docs/recipes.md) that looks like what you want.
- Know what [Trust and enable](https://hangarai.dev/docs/guides/trust.md) means before you give a kit to someone.
