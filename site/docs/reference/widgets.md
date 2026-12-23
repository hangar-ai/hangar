# Widgets

What a [view](https://hangarai.dev/docs/guides/views.md) is made of. You give a tree of plain objects, and Hangar draws it with its own controls, in the person’s theme.

Needs the V4 preview, Hangar 3.4.11 or later.

Each picture below is the example under it, drawn by Hangar.

- A field marked “required” has to be there. The others say what they are when you leave them out.
- A field that starts with `on` takes a number of your choice. When the person acts, your listener gets `{ handler, value }` with that number: see [Views](https://hangarai.dev/docs/guides/views.md#answer-the-person).
- A `type` Hangar does not know draws nothing, so a kit written for a later Hangar still opens. A field with a wrong value refuses the whole view, and says which one.

## Layout

### `column`

Widgets from top to bottom. Most views start with one.

![The column widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/column.webp)

```js
{
  type: 'column', spacing: 8, children: [
    { type: 'text', text: 'Release 2.4', weight: 'semibold' },
    { type: 'text', text: '3 tasks left before the build', tone: 'muted' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `children` | widgets | The widgets inside, in order. |
| `spacing` | number | The gap between two children, in pixels. |
| `padding` | [Padding](#padding) | Room inside the edges. |
| `align` | [Align](#align), `start` when absent | Where the children sit from left to right. |
| `width` | [Length](#length) | How wide it is. |
| `height` | [Length](#length) | How tall it is. |

### `row`

Widgets from left to right.

![The row widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/row.webp)

```js
{
  type: 'row', spacing: 8, align: 'center', children: [
    { type: 'glyph', status: 'running', label: 'Running' },
    { type: 'text', text: 'Build the installer' },
    { type: 'space', width: 'fill' },
    { type: 'button', label: 'Stop', onPress: 1 }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `children` | widgets | The widgets inside, in order. |
| `spacing` | number | The gap between two children, in pixels. |
| `padding` | [Padding](#padding) | Room inside the edges. |
| `align` | [Align](#align), `start` when absent | Where the children sit from top to bottom. `center` suits a line of controls. |
| `wrap` | true or false | Children that do not fit go to the next line. |
| `width` | [Length](#length) | How wide it is. |
| `height` | [Length](#length) | How tall it is. |

### `grid`

Widgets in rows of equal columns. Give a number of columns, or the least width of one and as many as fit are drawn.

![The grid widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/grid.webp)

```js
{
  type: 'grid', minWidth: 120, spacing: 8, children: [
    { type: 'container', surface: 'card', border: true, radius: 8, padding: 12, child: { type: 'text', text: 'Todo · 7' } },
    { type: 'container', surface: 'card', border: true, radius: 8, padding: 12, child: { type: 'text', text: 'Doing · 3' } },
    { type: 'container', surface: 'card', border: true, radius: 8, padding: 12, child: { type: 'text', text: 'Done · 24' } }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `children` | widgets | The widgets inside, in order. |
| `columns` | number | How many columns. |
| `minWidth` | number | The least width of a column, in pixels. Used when `columns` is absent. |
| `spacing` | number | The gap between two children, in pixels. |

### `scroll`

A part that scrolls. The dock and the inspector do not scroll a view for you: put what can grow inside one.

![The scroll widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/scroll.webp)

```js
{
  type: 'scroll', id: 'names', height: { px: 96 }, child: {
    type: 'column', spacing: 6, children: [
      'auth.rs', 'billing.rs', 'cache.rs', 'delivery.rs', 'events.rs', 'files.rs', 'graph.rs'
    ].map(text => ({ type: 'text', text, mono: true }))
  }
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `id` | text | Its own name in the view, so that Hangar keeps its state between two updates. |
| `child` | widget, required | The widget inside. |
| `axis` | [Axis](#axis), `vertical` when absent | The direction it scrolls in. |
| `width` | [Length](#length) | How wide it is. |
| `height` | [Length](#length) | How tall it is. `fill` when absent. |
| `stickToEnd` | true or false | Stays at the end as content is added, like a log. |

### `split`

Two parts that share the room.

![The split widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/split.webp)

```js
{
  type: 'split', axis: 'horizontal', ratio: 0.35,
  first: { type: 'text', text: 'Files' },
  second: { type: 'text', text: 'What the chosen file holds', tone: 'muted' }
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `first` | widget, required | The first part. |
| `second` | widget, required | The other part. |
| `axis` | [Axis](#axis), `vertical` when absent | `horizontal` puts them side by side, `vertical` one above the other. |
| `ratio` | number | The first part’s share, from 0.1 to 0.9. 0.5 when absent. |

### `container`

One widget on a surface, with padding, a border and round corners.

![The container widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/container.webp)

```js
{
  type: 'container', surface: 'card', border: true, radius: 8, padding: 14,
  child: { type: 'text', text: 'The night build passed in 4 min 12 s.' }
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `child` | widget, required | The widget inside. |
| `padding` | [Padding](#padding) | Room inside the edges. |
| `surface` | [Surface](#surface), `none` when absent | What it is drawn on. |
| `border` | true or false | A hairline around it. |
| `radius` | number | Its corners, in pixels. |
| `width` | [Length](#length) | How wide it is. |
| `height` | [Length](#length) | How tall it is. |
| `alignX` | [Align](#align), `start` when absent | Where the widget sits from left to right. |
| `alignY` | [Align](#align), `start` when absent | Where the widget sits from top to bottom. |

### `page`

The padded column of a whole panel, which scrolls as one. The shortest way to a tidy dock view.

![The page widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/page.webp)

```js
{
  type: 'page', children: [
    { type: 'header', title: 'Release 2.4' },
    { type: 'text', text: 'Three tasks left before the build.', tone: 'muted' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `children` | widgets | The widgets inside, in order. |
| `fill` | true or false | The page keeps the height of its panel and does not scroll: put a `scroll` in it. |

### `bar`

A line of controls at the top of a page, or at its foot.

![The bar widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/bar.webp)

```js
{
  type: 'bar', children: [
    { type: 'filter', label: 'Open', count: '7', pressed: true, onPress: 1 },
    { type: 'filter', label: 'Mine', count: '2', onPress: 2 },
    { type: 'space', width: 'fill' },
    { type: 'button', label: 'New task', kind: 'primary', onPress: 3 }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `children` | widgets | The widgets inside, in order. |
| `foot` | true or false | Drawn as the foot of the page, its line above. |

### `space`

Empty room. With `fill` it pushes what follows to the end.

![The space widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/space.webp)

```js
{
  type: 'row', children: [
    { type: 'text', text: 'Left' },
    { type: 'space', width: 'fill' },
    { type: 'text', text: 'Right' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `width` | [Length](#length) | How wide it is. |
| `height` | [Length](#length) | How tall it is. |

### `divider`

A hairline between two parts.

![The divider widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/divider.webp)

```js
{
  type: 'column', spacing: 8, children: [
    { type: 'text', text: 'Above' },
    { type: 'divider' },
    { type: 'text', text: 'Below' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `vertical` | true or false | From top to bottom, between the parts of a row. |

### `tooltip`

A widget with words that show when the pointer rests on it.

![The tooltip widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/tooltip.webp)

```js
{
  type: 'tooltip', text: 'Last green build on main',
  child: { type: 'chip', label: 'a41f9c2', tone: 'ok' }
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `child` | widget, required | The widget inside. |
| `text` | text, required | The words shown. |

## Text

### `text`

Words in one style.

![The text widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/text.webp)

```js
{
  type: 'column', spacing: 6, children: [
    { type: 'text', text: 'Ready to ship', size: 'title', weight: 'semibold' },
    { type: 'text', text: 'Every check passed on the last commit.' },
    { type: 'text', text: 'npm run release', code: true }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `text` | text, required | The text. |
| `size` | [TextSize](#text-size), `body` when absent | Its step in the type scale. |
| `tone` | [Tone](#tone), `default` when absent | What its colour means. |
| `weight` | [Weight](#weight), `normal` when absent | How bold it is. |
| `mono` | true or false | In the terminal’s font. |
| `numeric` | true or false | A number: digits of one width, at the end of its box. |
| `code` | true or false | A command to type, on a well. |
| `wrap` | [Wrap](#wrap), `word` when absent | What a text too long for its width does. |
| `align` | [Align](#align), `start` when absent | Where the text sits in its box. |

### `spans`

Several styles on the same line. A span with `onPress` is a link.

![The spans widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/spans.webp)

```js
{
  type: 'spans', spans: [
    { text: 'Ada', weight: 'semibold' },
    { text: ' moved ' },
    { text: 'Fix the login form', tone: 'accent', onPress: 1 },
    { text: ' to Done' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `spans` | list | The pieces: `{ text, tone?, weight?, mono?, onPress? }`. |
| `size` | [TextSize](#text-size), `body` when absent | Its step in the type scale. |
| `wrap` | [Wrap](#wrap), `word` when absent | What a line too long for its width does. |

### `pre`

Preformatted text that scrolls inside itself.

![The pre widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/pre.webp)

```js
{
  type: 'pre', height: 116,
  text: 'error[E0308]: mismatched types\n  --> src/api.rs:42:9\n   |\n42 |     Ok(count)\n   |        ^^^^^ expected u64, found usize'
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `text` | text, required | The text. |
| `height` | number | How tall it grows before it scrolls, in pixels. 240 when absent. |

### `log`

Lines with their number and kind, drawn as they come into view: tens of thousands scroll like ten.

![The log widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/log.webp)

```js
{
  type: 'log', id: 'build', height: 104, atEnd: true, lines: [
    { number: 1, kind: 'head', text: 'cargo test -p api' },
    { number: 2, text: 'running 48 tests' },
    { number: 3, kind: 'warning', text: 'warning: unused variable: retries' },
    { number: 4, kind: 'error', text: 'test pages_are_cut_at_the_limit ... FAILED' },
    { number: 5, text: 'test result: 47 passed; 1 failed' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `id` | text | Its own name in the view, so that Hangar keeps its state between two updates. |
| `lines` | list | The lines: `{ text, kind?, number?, current? }`. `current` draws one as chosen. |
| `height` | number | How tall it grows before it scrolls, in pixels. 240 when absent. |
| `atEnd` | true or false | Opens at its end and stays there. |
| `total` | number | How many lines the whole log has, when you give only some. |
| `first` | number | The place in the whole log of the first line you give, from 0. |
| `onRange` | handler | Called when lines you did not give come into view, with `value.range`, `{ start, end }`: the lines to give next. |

### `keyValue`

Names and values in two columns.

![The keyValue widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/keyvalue.webp)

```js
{
  type: 'keyValue', pairs: [
    { key: 'Branch', value: { type: 'text', text: 'release/2.4', mono: true } },
    { key: 'Checks', value: { type: 'state', status: 'success', label: 'Passed' } },
    { key: 'Size', value: { type: 'text', text: '18.4 MB' } }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `pairs` | list | The lines: `{ key, value }`, where `value` is a widget. |

## Parts of a page

### `header`

The title of a view, a line of state under it, actions at the end.

![The header widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/header.webp)

```js
{
  type: 'header', title: 'Release 2.4',
  state: [{ type: 'state', status: 'running', label: 'Building' }],
  actions: [{ type: 'button', label: 'Refresh', kind: 'ghost', onPress: 1 }]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `lead` | widgets | Widgets before the title, a back button for instance. |
| `title` | text, required | Its title. |
| `state` | widgets | The line under the title. |
| `actions` | widgets | Controls at the end, buttons as a rule. |

### `section`

A titled part of a page, with a count and actions.

![The section widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/section.webp)

```js
{
  type: 'section', title: 'In progress', count: '2', children: [
    { type: 'text', text: 'Fix the login form' },
    { type: 'text', text: 'Write the changelog' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `title` | text, required | Its title. |
| `count` | text | A count beside the title, as text. |
| `actions` | widgets | Controls at the end, buttons as a rule. |
| `children` | widgets | The widgets inside, in order. |

### `list`

Rows with a glyph, a title, a second line and a value at the end.

![The list widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/list.webp)

```js
{
  type: 'list', group: true, items: [
    { lead: { type: 'glyph', status: 'running', label: 'Running' }, title: 'Fix the login form',
      sub: 'Ada · 12 min', end: { type: 'text', text: '64%' }, onPress: 1 },
    { lead: { type: 'glyph', status: 'waiting', label: 'Waiting' }, title: 'Write the changelog',
      sub: 'Grace · needs an answer', onPress: 2 },
    { lead: { type: 'glyph', status: 'success', label: 'Done' }, title: 'Cache the avatars',
      sub: 'Linus', end: { type: 'text', text: '1 h' }, onPress: 3 }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `items` | list | The rows. [Their fields](#list-items) are below. |
| `group` | true or false | Draws the rows as one box split by hairlines. |

#### The rows of a list

| Field | Value | What it does |
| --- | --- | --- |
| `lead` | widget | A widget before the title. |
| `title` | text, required | Its title. |
| `sub` | text | A second line. |
| `end` | widget | A widget at the end, a value as a rule. |
| `actions` | widgets | Controls after the value. |
| `body` | widgets | Widgets under the title and its second line. |
| `selected` | true or false | Drawn as chosen. |
| `wrap` | true or false | The title and the second line wrap instead of being cut. |
| `mono` | true or false | The title in the terminal’s font. |
| `tooltip` | text | Words shown on hover. |
| `onPress` | handler | Makes the row a button. No value. |

### `table`

Columns, rows, and a sort by a column. A click on a `sortable` header sorts the rows by the `key` of their cells: give every cell of that column a `key`.

![The table widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/table.webp)

```js
{
  type: 'table', id: 'tests', height: { px: 132 },
  columns: [
    { title: 'Suite', sortable: true },
    { title: 'Tests', align: 'end', width: { px: 72 }, sortable: true },
    { title: 'Time', align: 'end', width: { px: 72 } }
  ],
  rows: [['api', 48, '1.2 s'], ['billing', 31, '0.8 s'], ['ui', 112, '6.4 s']].map(([suite, tests, time]) => ({
    cells: [
      { content: { type: 'text', text: suite }, key: suite },
      { content: { type: 'text', text: String(tests), numeric: true }, key: tests },
      { content: { type: 'text', text: time, numeric: true } }
    ]
  }))
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `id` | text | Its own name in the view, so that Hangar keeps its state between two updates. |
| `columns` | list, required | The columns: `{ title, align?, width?, sortable? }`. |
| `rows` | list | The rows: `{ cells: [{ content, key? }] }`. `content` is a widget, `key` a text or a number. |
| `sort` | object | The order to start with: `{ column, descending? }`, the column counted from 0. |
| `selected` | number | The chosen row, by its place in `rows`. |
| `height` | [Length](#length) | How tall it is, in `px`. 240 pixels otherwise. |
| `onSort` | handler | You sort instead of Hangar: called with `value.sort`, `{ column, descending }`. |
| `onRow` | handler | Called with `value.index`, the row’s place in `rows`. |

### `tree`

Nodes that open and close. Hangar remembers which are open.

![The tree widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/tree.webp)

```js
{
  type: 'tree', id: 'files', selected: 'src/api.rs', onSelect: 1, nodes: [
    { id: 'src', label: 'src', icon: 'folder', open: true, children: [
      { id: 'src/api.rs', label: 'api.rs' },
      { id: 'src/main.rs', label: 'main.rs' }
    ] },
    { id: 'Cargo.toml', label: 'Cargo.toml' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `id` | text, required | Its own name in the view, so that Hangar keeps its state between two updates. |
| `nodes` | list | The nodes: `{ id, label, icon?, open?, children? }`. `open` is how a node first shows. |
| `selected` | text | The `id` of the chosen node. |
| `onSelect` | handler | Called with `value.text`, the node’s `id`. |

### `tabs`

A row of tabs. Draw the panel of the chosen one under it yourself.

![The tabs widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/tabs.webp)

```js
{
  type: 'tabs', selected: 'open', onSelect: 1, tabs: [
    { id: 'open', label: 'Open', count: '7' },
    { id: 'review', label: 'In review', count: '2' },
    { id: 'done', label: 'Done' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `tabs` | list, required | The tabs: `{ id, label, count? }`. |
| `selected` | text, required | The `id` of the chosen tab. |
| `onSelect` | handler | Called with `value.text`, the tab’s `id`. |

### `empty`

What a part shows when it has nothing to show: empty, loading, failed or not allowed.

![The empty widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/empty.webp)

```js
{
  type: 'empty', title: 'No task in progress', text: 'Move one to Doing and it shows here.',
  actions: [{ type: 'button', label: 'Open the board', onPress: 1 }]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `kind` | [EmptyKind](#empty-kind), `empty` when absent | Which of the four it is. |
| `icon` | [icon](#icon-names) | An icon in place of the kind’s own. |
| `title` | text, required | Its title. |
| `text` | text | What happened, or what to do. |
| `actions` | widgets | Buttons under the text. |
| `children` | widgets | Widgets between the text and the buttons. |

### `banner`

A line that stays until things change. For what only just happened, use `window.notify`.

![The banner widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/banner.webp)

```js
{
  type: 'banner', kind: 'warning', title: 'Two tests are slow',
  text: 'The ui suite takes twice as long as last week.',
  actions: [{ type: 'button', label: 'Show', onPress: 1 }]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `title` | text | In bold, before the text. |
| `text` | text, required | The text. |
| `kind` | [Notice](#notice), `info` when absent | Its colour and its icon. |
| `actions` | widgets | Controls at the end, buttons as a rule. |

## Controls

### `button`

A button with words, an icon, or both. Without `onPress` it is drawn disabled. One `primary` a view.

![The button widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/button.webp)

```js
{
  type: 'row', spacing: 8, align: 'center', children: [
    { type: 'button', label: 'Ship it', kind: 'primary', onPress: 1 },
    { type: 'button', label: 'Later', onPress: 2 },
    { type: 'button', label: 'Discard', kind: 'danger', onPress: 3 },
    { type: 'button', label: 'Details', kind: 'ghost', onPress: 4 },
    { type: 'button', label: 'Not now' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `label` | text | Its words. |
| `icon` | [icon](#icon-names) | An icon before the words. |
| `kind` | [ButtonKind](#button-kind), `default` when absent | Its look. |
| `small` | true or false | Drawn smaller, from Hangar 3.4.14. |
| `tooltip` | text | Words shown on hover. Always give one to a button that is only an icon. |
| `onPress` | handler | Called on a press. No value. |

### `link`

Words that act like a button.

![The link widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/link.webp)

```js
{ type: 'link', label: 'Show the 12 older runs', onPress: 1 }
```

| Field | Value | What it does |
| --- | --- | --- |
| `label` | text, required | Its words. |
| `onPress` | handler | Called on a press. No value. |

### `menu`

A button that opens a list of actions.

![The menu widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/menu.webp)

```js
{
  type: 'menu', id: 'more', label: 'Actions', onSelect: 1, items: [
    { item: { id: 'rerun', label: 'Run again', hint: 'Ctrl+R' } },
    { item: { id: 'log', label: 'Open the log' } },
    'separator',
    { item: { id: 'delete', label: 'Delete', danger: true } }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `id` | text | Its own name in the view, so that Hangar keeps its state between two updates. |
| `label` | text | Its words. Without them the button is three dots. |
| `icon` | [icon](#icon-names) | An icon before the words. |
| `kind` | [ButtonKind](#button-kind), `default` when absent | Its look, as a button’s. |
| `small` | true or false | Drawn smaller, from Hangar 3.4.14. |
| `items` | list, required | The actions: `{ item: { id, label, hint?, danger?, disabled?, checked? } }`, or `'separator'`. |
| `onSelect` | handler | Called with `value.text`, the `id` of the action. |
| `onOpen` | handler | Called when it opens. No value. |

### `textInput`

One line of text to type.

![The textInput widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/textinput.webp)

```js
{
  type: 'textInput', id: 'focus', label: 'Focus', value: 'Ship the login form',
  placeholder: 'What matters today?', hint: 'Your agents can read it.', onInput: 1, onSubmit: 2
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `id` | text | Its own name in the view, so that Hangar keeps its state between two updates. |
| `value` | text | The text it shows. Give the new one back in your next update. |
| `placeholder` | text | Shown while the field is empty. |
| `label` | text | Words above the field. |
| `hint` | text | A line of help under it. |
| `error` | text | What is wrong with the value. Draws the field as invalid. |
| `secure` | true or false | Dots in place of the text. |
| `mono` | true or false | In the terminal’s font. |
| `width` | [Length](#length) | How wide it is. |
| `onInput` | handler | Called on each change with `value.text`, the whole text. |
| `onSubmit` | handler | Called on Enter with `value.text`. |

### `textArea`

Several lines of text to type.

![The textArea widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/textarea.webp)

```js
{
  type: 'textArea', id: 'note', label: 'Note for the team', height: 84, onInput: 1,
  value: 'The avatar cache is in.\nNext: the login form, then the changelog.'
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `id` | text, required | Its own name in the view, so that Hangar keeps its state between two updates. |
| `value` | text | The text it shows. Give the new one back in your next update. |
| `placeholder` | text | Shown while the field is empty, from Hangar 3.4.14. |
| `label` | text | Words above the field. |
| `hint` | text | A line of help under it. |
| `error` | text | What is wrong with the value. Draws the field as invalid. |
| `height` | number | Its height, in pixels. |
| `fill` | true or false | Takes the height left, in a `page` with `fill`. |
| `mono` | true or false | In the terminal’s font. |
| `lineNumbers` | true or false | The number of each line beside it, from Hangar 3.4.14. Long lines then scroll and do not wrap. |
| `marks` | list | Lines to point out, from Hangar 3.4.14: `{ line, kind?, label? }`, the first being 1. A bar in the colour of `kind` stands beside the number, and `label` shows when the pointer rests on the line. |
| `onInput` | handler | Called on each change with `value.text`, the whole text. |

### `search`

A search field, with a button that clears it.

![The search widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/search.webp)

```js
{ type: 'search', id: 'q', placeholder: 'Find a task', value: 'login', onInput: 1 }
```

| Field | Value | What it does |
| --- | --- | --- |
| `id` | text | Its own name in the view, so that Hangar keeps its state between two updates. |
| `value` | text | The text it shows. Give the new one back in your next update. |
| `placeholder` | text | Shown while the field is empty. |
| `onInput` | handler | Called on each change with `value.text`, the whole text. |
| `onSubmit` | handler | Called on Enter with `value.text`. |
| `onClear` | handler | Called when the field becomes empty. No value. |

### `select`

One value among many, in a list that opens.

![The select widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/select.webp)

```js
{
  type: 'select', label: 'Branch', selected: 'main', onSelect: 1, options: [
    { value: 'main', label: 'main' },
    { value: 'release', label: 'release/2.4' },
    { value: 'old', label: 'release/2.3', disabled: true }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `options` | list, required | The choices: `{ value, label, disabled? }`. |
| `selected` | text | The `value` of the chosen option. |
| `placeholder` | text | Shown while nothing is chosen. |
| `label` | text | Words above the field. |
| `width` | [Length](#length) | How wide it is, from Hangar 3.4.14. Wide enough to read when absent. |
| `onSelect` | handler | Called with `value.text`, the `value` of the option. |

### `radio`

One value among two to five, all in sight.

![The radio widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/radio.webp)

```js
{
  type: 'radio', label: 'Run the tests', selected: 'save', onSelect: 1, options: [
    { value: 'save', label: 'On each save' },
    { value: 'done', label: 'When a task is done' },
    { value: 'never', label: 'Only when I ask' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `options` | list, required | The choices: `{ value, label, disabled? }`. |
| `selected` | text | The `value` of the chosen option. |
| `label` | text | Words above the field. |
| `horizontal` | true or false | Side by side. |
| `onSelect` | handler | Called with `value.text`, the `value` of the option. |

### `checkbox`

A box to tick.

![The checkbox widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/checkbox.webp)

```js
{ type: 'checkbox', label: 'Include drafts', checked: true, onToggle: 1 }
```

| Field | Value | What it does |
| --- | --- | --- |
| `label` | text, required | Its words. |
| `checked` | true or false | Ticked. |
| `onToggle` | handler | Called with `value.bool`, the new state. |

### `switch`

On or off, for a setting that applies at once.

![The switch widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/switch.webp)

```js
{ type: 'switch', label: 'Follow the branch', on: true, onToggle: 1 }
```

| Field | Value | What it does |
| --- | --- | --- |
| `label` | text, required | Its words. |
| `on` | true or false | On. |
| `onToggle` | handler | Called with `value.bool`, the new state. |

### `filter`

A chip that is a toggle, with a count.

![The filter widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/filter.webp)

```js
{
  type: 'row', spacing: 6, children: [
    { type: 'filter', label: 'All', count: '31', pressed: true, onPress: 1 },
    { type: 'filter', label: 'Failed', count: '2', countTone: 'danger', onPress: 2 }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `label` | text, required | Its words. |
| `count` | text | A count after the words, as text. |
| `countTone` | [Tone](#tone), `default` when absent | What the colour of the count means. |
| `pressed` | true or false | Drawn as active. Flip it in your next update. |
| `onPress` | handler | Called on a press. No value. |

### `swatch`

A square of colour to choose.

![The swatch widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/swatch.webp)

```js
{
  type: 'row', spacing: 6, children: ['red', 'orange', 'green', 'blue', 'purple'].map((ink, i) => (
    { type: 'swatch', ink, label: ink, selected: ink === 'blue', onPress: i + 1 }
  ))
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `ink` | [Ink](#ink), required | A name (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `purple`, `magenta`, `gray`, `black`, `white`) or a colour, `'#e5484d'`. |
| `label` | text, required | Its name, shown on hover. |
| `selected` | true or false | Drawn with a ring. |
| `onPress` | handler | Called on a press. No value. |

## States

### `chip`

A short word: a label, a count, a version.

![The chip widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/chip.webp)

```js
{
  type: 'row', spacing: 6, children: [
    { type: 'chip', label: 'backend' },
    { type: 'chip', label: 'passed', tone: 'ok' },
    { type: 'chip', label: '2 failed', tone: 'danger' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `label` | text, required | Its words. |
| `tone` | [Tone](#tone), `default` when absent | What its colour means. |

### `state`

A state, as a glyph and a word.

![The state widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/state.webp)

```js
{
  type: 'row', spacing: 16, children: [
    { type: 'state', status: 'running', label: 'Building' },
    { type: 'state', status: 'waiting', label: 'Needs you' },
    { type: 'state', status: 'success', label: 'Passed' },
    { type: 'state', status: 'failure', label: 'Failed' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `status` | [Status](#status), required | Which state. |
| `label` | text, required | Its words. |

### `glyph`

The glyph of a state alone, at the head of a row.

![The glyph widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/glyph.webp)

```js
{
  type: 'row', spacing: 12, align: 'center', children: [
    { type: 'glyph', status: 'running', label: 'Running' },
    { type: 'glyph', status: 'waiting', label: 'Waiting' },
    { type: 'glyph', status: 'success', label: 'Passed' },
    { type: 'glyph', status: 'failure', label: 'Failed' },
    { type: 'glyph', status: 'neutral', label: 'Not started' },
    { type: 'glyph', status: 'success', label: 'Online', dot: true }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `status` | [Status](#status), required | Which state. |
| `label` | text, required | Its name, shown on hover. |
| `dot` | true or false | Its smallest form, a dot. |

### `progress`

How far something got.

![The progress widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/progress.webp)

```js
{ type: 'progress', value: 0.64, label: '31 of 48 tests' }
```

| Field | Value | What it does |
| --- | --- | --- |
| `value` | number | From 0 to 1. Leave it out when there is nothing to measure. |
| `kind` | [ProgressKind](#progress-kind), `normal` when absent | Its colour. |
| `label` | text | Words with the bar. |

### `icon`

One of Hangar’s icons.

![The icon widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/icon.webp)

```js
{
  type: 'row', spacing: 14, align: 'center', children: [
    { type: 'icon', icon: 'folder', size: 18 },
    { type: 'icon', icon: 'check', tone: 'ok', size: 18 },
    { type: 'icon', icon: 'alert', tone: 'warn', size: 18 }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `icon` | [icon](#icon-names), required | [Its name](#icon-names). |
| `tone` | [Tone](#tone), `default` when absent | What its colour means. |
| `size` | number | Its size, in pixels. 14 when absent. |

## Pictures and charts

### `image`

A picture, PNG, JPEG, GIF, WebP or SVG, 10 MB at most. In an extension’s view, it is drawn from Hangar 3.4.14: before, `description` stands in its place. It is read once while it is on screen: give a picture that changes another name.

![The image widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/image.webp)

```js
{
  type: 'image', source: { kit: 'assets/map.png' }, height: { px: 72 },
  description: 'A map of the modules and who works on each'
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `source` | object, required | `{ kit: 'path' }`, a file of the kit, `{ data: 'path' }`, one of its data, or `{ file: 'path' }`, one of the project. Native tabs also take `held`. |
| `width` | [Length](#length) | How wide it is. |
| `height` | [Length](#length) | How tall it is. |
| `fit` | [Fit](#fit), `contain` when absent | How the picture fills its box. `scaleDown` is drawn as `contain`. |
| `description` | text | What it shows, in words. |

### `sparkline`

A line of values, for a trend at a glance.

![The sparkline widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/sparkline.webp)

```js
{
  type: 'sparkline', values: [12, 14, 13, 18, 17, 22, 21, 26, 24, 31], tone: 'accent', fill: true,
  label: 'Tasks done a day'
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `values` | numbers, required | The values, in order. |
| `tone` | [Tone](#tone), `default` when absent | What its colour means. |
| `height` | number | Its height, in pixels. V4 draws at least 64. |
| `min` | number | The bottom of the scale. The least value when absent. |
| `max` | number | The top of the scale. The greatest value when absent. |
| `fill` | true or false | Tints the area under the line. |
| `label` | text | What it shows, on hover. |

### `bars`

A bar for each value.

![The bars widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/bars.webp)

```js
{
  type: 'bars', bars: [
    { label: 'api', value: 1.2, text: '1.2 s' },
    { label: 'billing', value: 0.8, text: '0.8 s' },
    { label: 'ui', value: 6.4, text: '6.4 s', tone: 'warn' }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `bars` | list, required | The bars: `{ label, value, text?, tone? }`. Give `text`: V4 writes nothing without it. |
| `max` | number | The top of the scale. The greatest value when absent. |
| `axis` | [Axis](#axis) | `horizontal` when absent. |
| `height` | number | The height of a `vertical` chart, in pixels. |

### `canvas`

Shapes at positions you choose, in units of your own. A person can draw on it with a tool.

![The canvas widget of the example below, drawn by Hangar](https://hangarai.dev/docs/img/widgets/canvas.webp)

```js
{
  type: 'canvas', id: 'plan', width: 360, height: 96, marks: [
    { type: 'rect', x: 4, y: 24, w: 92, h: 44, ink: 'blue', width: 2 },
    { type: 'line', from: { x: 96, y: 46 }, to: { x: 156, y: 46 }, arrow: true, ink: 'gray', width: 2 },
    { type: 'rect', x: 160, y: 24, w: 92, h: 44, ink: 'green', width: 2 },
    { type: 'line', from: { x: 252, y: 46 }, to: { x: 304, y: 46 }, arrow: true, ink: 'gray', width: 2 },
    { type: 'ellipse', x: 308, y: 24, w: 44, h: 44, ink: 'purple', width: 2 }
  ]
}
```

| Field | Value | What it does |
| --- | --- | --- |
| `id` | text, required | Its own name in the view, so that Hangar keeps its state between two updates. |
| `width` | number, required | Its width, in its own units. |
| `height` | number, required | Its height, in its own units. |
| `background` | object | A picture under the marks, as the `source` of an `image`. From Hangar 3.4.14 in an extension’s view. |
| `marks` | list | [What is drawn](#canvas-marks), in order. |
| `zoom` | number | Pixels for one unit. Without it, the canvas fits its width. |
| `fitHeight` | number | The greatest height it fits in without `zoom`. 480 when absent. |
| `tool` | [Tool](#tool) | What a drag draws. Without one, a press is a point. |
| `ink` | [Ink](#ink), `red` when absent | The colour of what a drag draws. |
| `stroke` | number | The line’s width of what a drag draws, in units. |
| `description` | text | What it shows, on hover. |
| `onDraw` | handler | Called with `value.mark`, the shape just drawn. |
| `onPoint` | handler | Called with `value.point`, `{ x, y }`. |
| `onFit` | handler | Without `zoom`, called with `value.number`, the scale it is drawn at, each time that changes. From Hangar 3.4.14. |

#### The marks of a canvas

| Field | Value | What it does |
| --- | --- | --- |
| `type` | object, required | The shape, with its own fields beside it: `line` has `from`, `to` and `arrow?`. `rect` and `ellipse` have `x`, `y`, `w` and `h`. `path` has `points`. `circle` has `center` and `r`. `text` has `at`, `text`, `size`, `bold?` and `align?`. A point is `{ x, y }`. |
| `ink` | [Ink](#ink), `red` when absent | The colour of its line. |
| `width` | number | The width of its line, in units. |
| `fill` | [Ink](#ink) | The colour inside. |

## Values

The words a field can hold. The first one is what a field means when it is left out, unless its widget says otherwise.

### Length

How wide or tall something is. `'fill'` takes the room left, `'shrink'` what the content needs, `{ px: 120 }` that many pixels, `{ portion: 2 }` a share of the room.

### Padding

Room inside the edges. `8` on every side, `[4, 8]` for top and bottom then left and right, or `[1, 2, 3, 4]` for top, right, bottom, left.

### Align

Where something sits. `start` `center` `end`

### Axis

A direction. `vertical` `horizontal` `both`

### TextSize

The type scale. `body` `title` `row` `control` `small` `code` `meta` `label` `chip`

![Every TextSize, drawn by Hangar with its name](https://hangarai.dev/docs/img/widgets/values-text-size.webp)

### Tone

What a colour means. `default` `dim` `muted` `faint` `accent` `ok` `warn` `danger` `neutral`

![Every Tone, drawn by Hangar with its name](https://hangarai.dev/docs/img/widgets/values-tone.webp)

### Weight

How bold. `normal` `medium` `semibold` `bold`

### Wrap

A text too long for its width. `word` `truncate`

### Status

A state. `neutral` `running` `success` `failure` `waiting`

![Every Status, drawn by Hangar with its name](https://hangarai.dev/docs/img/widgets/values-status.webp)

### Surface

What a container is drawn on. `none` `card` `raised` `float` `field` `well` `selected` `accent` `danger`

![Every Surface, drawn by Hangar with its name](https://hangarai.dev/docs/img/widgets/values-surface.webp)

### ButtonKind

A button’s look. `default` `primary` `danger` `ghost`

### Notice

The kind of a banner. `info` `success` `warning` `error`

### EmptyKind

Why a part shows nothing. `empty` `loading` `error` `denied`

### ProgressKind

The state of a progress bar. `normal` `stale` `success` `failure`

### LineKind

A line of a log. `normal` `error` `warning` `head` `added` `removed`

### Fit

How a picture fills its box. `contain` `cover` `fill` `scaleDown`

### Tool

What a drag draws on a canvas. `line` `arrow` `rect` `ellipse` `free` `point`

### Ink

A colour of your own. A name (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `purple`, `magenta`, `gray`, `black`, `white`) or `'#e5484d'`.

### Icons

`alert` `check` `chevron-down` `close` `copy` `info` `lock` `more` `plus` `restart` `search` `updown` `arrow-left` `arrow-right` `arrow-up-right` `chevron-left` `chevron-right` `chevron-up` `minus` `pencil` `trash` `folder` `link` `send` `download` `play` `pause` `stop` `clock` `filter` `undo` `expand` `collapse`

Before Hangar 3.4.14, V4 draws `filter` as `search`, and `arrow-up-right` as `link`.

![Every icon, drawn by Hangar with its name](https://hangarai.dev/docs/img/widgets/values-icons.webp)
