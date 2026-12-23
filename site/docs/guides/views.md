# Views and slots

You describe a tree of widgets. Hangar draws it with its own, in the person’s theme.

Needs the V4 preview, Hangar 3.4.11 or later.

## Draw a panel

`createView` takes a name, a title, a [slot](#slots) and a tree of [widgets](https://hangarai.dev/docs/reference/widgets.md). It gives you the view, which you update as often as you like.

`main.mjs`

```js
export async function activate(hangar) {
  let count = 0
  const draw = () => ({
    type: 'column', spacing: 12, padding: 12, children: [
      { type: 'header', title: 'Counter' },
      { type: 'text', text: `Pressed ${count} times`, tone: 'muted' },
      { type: 'button', label: 'Press me', kind: 'primary', onPress: 1 }
    ]
  })

  const view = await hangar.window.createView('counter', 'Counter', 'inspector', draw(), async event => {
    if (event.handler === 1) count++
    await view.update(draw())
  })
}
```

![The counter in the inspector, after three presses](https://hangarai.dev/docs/img/guides/counter.webp)

Send the whole tree each time. There is no style to write: a widget says what it is, `tone: 'muted'` or `kind: 'primary'`, and Hangar picks the colour.

## Answer the person

A widget that can be used takes a number, such as `onPress: 1`. When it is used, your listener gets that number and what was entered.

```js
const options = [{ value: 'open', label: 'Open' }, { value: 'done', label: 'Done' }]
let search = ''
let status = 'open'

const draw = () => ({
  type: 'column', spacing: 8, padding: 12, children: [
    { type: 'search', id: 'q', placeholder: 'Find a task', value: search, onInput: 1 },
    { type: 'select', options, selected: status, onSelect: 2 }
  ]
})
const view = await hangar.window.createView('find', 'Find', 'inspector', draw(), async ({ handler, value }) => {
  if (handler === 1) search = value.text
  if (handler === 2) status = value.text
  await view.update(draw())
})
```

- `value` is absent for a press. For the others it is an object with one key, listed with [each widget](https://hangarai.dev/docs/reference/widgets.md).
- A field always shows the `value` you give it. At each `onInput`, keep the text and update the view with it, as above. Without that update, what the person types is erased.
- Give an `id` to a field, a table, a tree or a scroll. Hangar keeps the caret, the sort and the position under it.

> **Note.** From Hangar 3.4.14, an error in your listener shows on screen under the kit’s name, and its whole trace is on the kit’s card in **Settings › Kits**, behind **Details**. In an earlier version it goes to the terminal Hangar was started from, and nowhere else. For what you expect to fail, a [`banner`](https://hangarai.dev/docs/reference/widgets.md#banner) in the view says more.

## Slots

The slot is where the view goes.

| Slot | Where | Good for |
| --- | --- | --- |
| `navigator` | The left panel, as a tab | A list to move through |
| `inspector` | The right panel, as a tab | Details beside the work |
| `bottomDock` | The bottom panel, as a tab | Wide things: a table, a log |
| `statusBarLeading` `statusBarTrailing` | The bar at the foot of the window | One short state |
| `titleBarLeading` `titleBarTrailing` | The bar at the top | One state or one button |
| `overlay` | A card over the top right corner | Something to answer now |

![Two kits in two slots: a branch in the title bar, a timer in the status bar](https://hangarai.dev/docs/img/guides/slots.webp)

`await view.show()` opens the panel and brings its tab to the front. It works for `navigator`, `inspector` and `bottomDock`, when the kit’s project is the one on screen.

A panel does not scroll by itself. Put what can grow inside a [`scroll`](https://hangarai.dev/docs/reference/widgets.md#scroll) or a [`page`](https://hangarai.dev/docs/reference/widgets.md#page).

## Replace a native view

A view can take the place of one of Hangar’s: the panes in the centre, the navigator, the board, a part of a bar. The native one keeps running underneath and comes back when yours goes.

```js
await hangar.commands.register('focus', 'Focus · Hide the panes', async () => {
  const view = await hangar.window.replaceView('focus', 'panes.canvas', {
    type: 'empty', title: 'One thing at a time', text: 'The agents keep working.',
    actions: [{ type: 'button', label: 'Back to the panes', onPress: 1 }]
  }, () => view.dispose())
})
```

`await hangar.window.listNativeViews()` gives the views you can replace. They are also [listed here](https://hangarai.dev/docs/reference/native.md#views). Settings and dialogs cannot be replaced.

One kit at a time can replace a view in a project. The second is refused with an error.

> **Warning.** Always leave a way back. A replaced `panes.canvas` hides the terminals until you dispose of the view or the kit is turned off.

## Remove a view

Every view has `dispose()`. Hangar also removes them all when the kit is turned off, reloaded or stops.
