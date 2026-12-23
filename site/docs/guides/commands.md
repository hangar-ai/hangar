# Commands and shortcuts

A command is a line of the palette. It can have a shortcut, take arguments, give an answer, and take the place of one of Hangar’s.

Needs the V4 preview, Hangar 3.4.11 or later.

## Add a command

```js
await hangar.commands.register('clean', 'Board · Delete what is done', async () => {
  const { tasks } = await hangar.board.get()
  const done = tasks.filter(task => task.column === 'done')
  for (const task of done) await hangar.board.delete(task.id)
  await hangar.window.notify(`${done.length} tasks deleted`)
})
```

![The palette with the commands of a kit](https://hangarai.dev/docs/img/guides/palette.webp)

The first argument is the command’s name in your kit. Everywhere else it is known by its full ID, `<kit id>.clean`. The second is what the palette shows: start it with what it acts on, as Hangar does, so that a search finds it.

If the function throws, the person sees the error in a message, under the kit’s name. From Hangar 3.4.14, its whole trace is on the kit’s card in **Settings › Kits**, behind **Details**.

## Give it a shortcut

```js
await hangar.commands.register('shell', 'Panes · Open a shell', () =>
  hangar.panes.create({ agent: 'shell', focus: true }), { shortcut: 'secondary-alt-n' })
```

Write the modifiers then the key, joined with `-`. `secondary` is Command on macOS and Ctrl elsewhere. The others are `ctrl`, `alt`, `shift` and `cmd`. A shortcut has one keystroke and needs at least `ctrl`, `alt`, `cmd` or `secondary`: the letters alone belong to the terminals.

A shortcut another kit already uses in this project is refused, and `register` throws. Yours wins over Hangar’s own when they are the same, so look at **Settings › Shortcuts** first.

## Take arguments, give an answer

A kit can call the commands of another kit of the same project. What your function returns is the answer.

```js
await hangar.commands.register('count', 'Board · Count the tasks', async args => {
  const { tasks } = await hangar.board.get()
  return tasks.filter(task => !args?.column || task.column === args.column).length
})

const doing = await hangar.commands.execute(`${hangar.id}.count`, { column: 'doing' })
```

From the palette or a shortcut, `args` is `null`. Arguments and answers are JSON. A command has 30 seconds to answer.

## Run a native command

```js
await hangar.commands.register('tidy', 'Panes · Tidy, then show the board', async () => {
  await hangar.commands.executeNative('panes.tidy')
  await hangar.commands.executeNative('board.open')
})
```

These are [all the native commands](https://hangarai.dev/docs/reference/native.md#commands). They act on what is on screen, so your kit’s project has to be the one the person looks at. If not, the call throws `Workspace is not active`.

## Replace a native command

`replaces` puts your command where Hangar’s was: in the palette, on its shortcut and on its buttons.

```js
await hangar.commands.register('close', 'Panes · Close, unless an agent is at work', async () => {
  const { panes } = await hangar.panes.list()
  const busy = panes.filter(pane => pane.activity === 'working')
  if (busy.length) return hangar.window.notify(`${busy[0].name} is still at work`)
  await hangar.commands.executeNative('panes.close')
}, { replaces: 'panes.close' })
```

`executeNative` always runs Hangar’s own, so your command can end with the original. `execute` would call you again.

One kit at a time can replace a command in a project.

## Remove a command

`register` returns an object with a `dispose()`. You rarely need it: Hangar removes the commands of a kit when the kit stops.

```js
const party = await hangar.commands.register('party', 'Only today', () => hangar.window.notify('Shipped!'))
setTimeout(() => party.dispose(), 1000)
```
