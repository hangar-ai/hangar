# Hangar UI

A stylesheet and a small script for the page of a [tab](https://hangarai.dev/docs/guides/tabs.md), so that it looks like a part of Hangar, in the person’s theme and language.

> **Note.** This is for HTML tabs. An extension’s view does not need it: it is made of [widgets](https://hangarai.dev/docs/reference/widgets.md), and Hangar draws them.

```html
<link rel="stylesheet" href="/_hangar/kit.css" />
<script src="/_hangar/kit.js"></script>
<script src="/_hangar/kit-ui.js"></script>
```

| Address | What it is |
| --- | --- |
| `/_hangar/kit.css` | The colours, the sizes and the components. Enough for a page without behaviours. |
| `/_hangar/kit.js` | [`window.hangar`](https://hangarai.dev/docs/reference/tab-api.md). It keeps the page in Hangar’s theme. |
| `/_hangar/kit-ui.js` | The [behaviours](#behaviours), `hangar.ui`. Load it after `kit.js`. |

Hangar serves them itself. There is nothing to install.

## Rules worth following

- **A state is a small sign and a word**, never a coloured page.
- **One primary button** on a screen.
- **Nothing is ever blank.** Empty, loading, failed and refused each say what to do next.
- **Never write a colour.** Use a [token](#tokens): your page is then right in every theme.
- The page can be 288 pixels wide. Nothing scrolls sideways.
- Everything works with the keyboard. An icon alone has an `aria-label`.

## Layout

### Page

`kit-page` is the padded column most pages are. `kit-fill` is a page of full height, where only `kit-grow` scrolls, between two `kit-bar`.

```html
<div class="kit-bar">
  <div class="kit-search"><input type="search" placeholder="Search…" aria-label="Search" /></div>
  <button class="kit-btn kit-btn--small" type="button">Pause</button>
</div>
<div class="kit-grow"><p class="kit-page">The one part that scrolls.</p></div>
<div class="kit-bar kit-bar--foot"><span class="kit-mono">editor.log</span><span class="kit-num">122 lines</span></div>
```

![A search field and a button in a bar, a text, and a foot with a file name and a number of lines](https://hangarai.dev/docs/img/ui/page.webp)

`kit-stack` puts things one under the other, `kit-actions` puts buttons side by side.

### Header

```html
<header class="kit-header">
  <div class="kit-header__main">
    <h1 class="kit-header__title">Release 1.7.0</h1>
    <p class="kit-header__state"><span class="kit-state kit-state--failure">Failed</span> in 4 min 16 s</p>
  </div>
  <div class="kit-header__actions">
    <button class="kit-btn kit-btn--small kit-btn--primary" type="button">Run again</button>
  </div>
</header>
```

![A title, the state Failed with its sign, and a blue button Run again](https://hangarai.dev/docs/img/ui/header.webp)

### Section

```html
<section class="kit-section">
  <div class="kit-section__head">
    <h2 class="kit-section__title">Jobs</h2>
    <span class="kit-section__count">4</span>
    <div class="kit-section__actions"><button class="kit-btn kit-btn--small kit-btn--ghost" type="button">Expand</button></div>
  </div>
  <p class="kit-dim">Two passed, two are waiting.</p>
</section>
```

![A small title in capitals, a count and a button Expand](https://hangarai.dev/docs/img/ui/section.webp)

## Text and signs

### Text

```html
<p>Normal, <span class="kit-dim">second</span>, <span class="kit-muted">detail</span>, <span class="kit-small">small</span></p>
<p><span class="kit-mono">a4f90c1</span> <span class="kit-num">1,204</span> <span class="kit-code">gh auth login</span></p>
<p class="kit-truncate" title="The whole of a value too long for its place">The whole of a value too long for its place, cut with three dots at the end</p>
```

![Texts of several weights, a commit, a number, a command, and a line cut with three dots](https://hangarai.dev/docs/img/ui/text.webp)

`kit-wrap` lets a long address break. `kit-sr` is read aloud and not shown.

### State

```html
<div class="kit-actions">
  <span class="kit-state kit-state--running">Running</span>
  <span class="kit-state kit-state--success">Passed</span>
  <span class="kit-state kit-state--failure">Failed</span>
  <span class="kit-state kit-state--waiting">Queued</span>
  <span class="kit-state kit-state--neutral">Cancelled</span>
</div>
```

![Five states, each a sign of its own shape and colour, with its word](https://hangarai.dev/docs/img/ui/state.webp)

`kit-glyph` is the sign alone, `kit-dot` a smaller one, with the same endings. Give them `role="img"` and an `aria-label`.

### Icon

```html
<div class="kit-actions">
  <span class="kit-icon kit-icon--alert"></span>
  <span class="kit-icon kit-icon--check"></span>
  <span class="kit-icon kit-icon--chevron-down"></span>
  <span class="kit-icon kit-icon--close"></span>
  <span class="kit-icon kit-icon--copy"></span>
  <span class="kit-icon kit-icon--info"></span>
  <span class="kit-icon kit-icon--lock"></span>
  <span class="kit-icon kit-icon--more"></span>
  <span class="kit-icon kit-icon--plus"></span>
  <span class="kit-icon kit-icon--restart"></span>
  <span class="kit-icon kit-icon--search"></span>
</div>
```

![The eleven icons in a row](https://hangarai.dev/docs/img/ui/icon.webp)

They take the colour of the text around them.

### Chip

```html
<div class="kit-chips">
  <span class="kit-chip">rust</span>
  <button class="kit-filter" type="button" aria-pressed="true">Prints <span class="kit-filter__count">61</span></button>
  <button class="kit-filter" type="button" aria-pressed="false">Errors <span class="kit-filter__count kit-filter__count--danger">10</span></button>
</div>
```

![A grey chip, a filter that is on and a filter that is off, each with its count](https://hangarai.dev/docs/img/ui/chip.webp)

### Progress

```html
<div class="kit-stack">
  <div class="kit-progress" role="progressbar" aria-label="Steps" aria-valuenow="40" aria-valuemin="0" aria-valuemax="100">
    <div class="kit-progress__fill" style="width: 40%"></div>
  </div>
  <div class="kit-progress kit-progress--success" role="progressbar" aria-label="Steps"><div class="kit-progress__fill" style="width: 100%"></div></div>
  <div class="kit-progress kit-progress--failure" role="progressbar" aria-label="Steps"><div class="kit-progress__fill" style="width: 62%"></div></div>
  <div class="kit-progress kit-progress--stale" role="progressbar" aria-label="Last known"><div class="kit-progress__fill" style="width: 70%"></div></div>
</div>
```

![Four bars: blue at 40 %, green and full, red at 62 %, dashed at 70 %](https://hangarai.dev/docs/img/ui/progress.webp)

`kit-progress--indeterminate` moves when there is nothing to measure. `--stale` is the last thing known, that may no longer be true.

## Lists

### Rows

```html
<ul class="kit-rows">
  <li>
    <button class="kit-row is-selected" type="button">
      <span class="kit-row__lead"><span class="kit-glyph kit-glyph--failure" role="img" aria-label="Failed"></span></span>
      <span class="kit-row__main">
        <span class="kit-row__title">Tests on macOS</span>
        <span class="kit-row__sub">Failed at the step Build</span>
      </span>
      <span class="kit-row__end">4 min 16 s</span>
    </button>
  </li>
  <li>
    <button class="kit-row" type="button">
      <span class="kit-row__lead"><span class="kit-glyph kit-glyph--success" role="img" aria-label="Passed"></span></span>
      <span class="kit-row__main"><span class="kit-row__title">Tests on Linux</span></span>
      <span class="kit-row__end">2 min 3 s</span>
    </button>
  </li>
</ul>
```

![Two rows, the first one chosen, with a sign, a title, a second line and a duration](https://hangarai.dev/docs/img/ui/rows.webp)

A row that is a `button` or an `a` can be pressed. `kit-rows--group` draws the list as a box. `kit-row--wrap` lets the text take several lines.

### Pairs

```html
<dl class="kit-kv">
  <dt>Branch</dt>
  <dd>main</dd>
  <dt>Duration</dt>
  <dd>4 min 16 s</dd>
</dl>
```

![Branch: main. Duration: 4 min 16 s](https://hangarai.dev/docs/img/ui/pairs.webp)

### Code and log

```html
<div class="kit-log" tabindex="0" style="--kit-log-height: 200px">
  <div class="kit-log__line kit-log__line--head"><span class="kit-log__text">Tests</span></div>
  <div class="kit-log__line"><span class="kit-log__num">1</span><span class="kit-log__text">cart keeps its lines ... ok</span></div>
  <div class="kit-log__line kit-log__line--warning"><span class="kit-log__num">2</span><span class="kit-log__text">warning: unused variable</span></div>
  <div class="kit-log__line kit-log__line--error"><span class="kit-log__num">3</span><span class="kit-log__text">error: login refuses a used code</span></div>
</div>
```

![A log with a title, a normal line, a warning in orange and an error in red](https://hangarai.dev/docs/img/ui/log.webp)

For a few lines, `<pre class="kit-pre">`. For a real log, [`hangar.ui.log`](#hangar.ui.log) builds it.

## Controls

### Button

```html
<div class="kit-actions">
  <button class="kit-btn" type="button">Default</button>
  <button class="kit-btn kit-btn--primary" type="button">Primary</button>
  <button class="kit-btn kit-btn--danger" type="button">Delete</button>
  <button class="kit-btn kit-btn--ghost" type="button">Ghost</button>
  <button class="kit-btn kit-btn--small" type="button">Small</button>
  <button class="kit-btn kit-btn--icon" type="button" aria-label="Run again"><span class="kit-icon kit-icon--restart"></span></button>
  <button class="kit-btn" type="button" disabled>Not now</button>
</div>
```

![The seven buttons: default, primary in blue, delete in red, ghost, small, an icon, and one that is off](https://hangarai.dev/docs/img/ui/button.webp)

### Field

```html
<label class="kit-field">
  <span class="kit-field__label">Repository</span>
  <input class="kit-input" type="text" value="hangar" aria-invalid="true" />
  <span class="kit-field__error">Write it as owner/name.</span>
</label>
```

![A field with its label, a red edge and what is wrong under it](https://hangarai.dev/docs/img/ui/field.webp)

`kit-field__hint` is a line of help. `kit-input` also works on a `textarea`.

### Select and switch

```html
<div class="kit-stack">
  <span class="kit-select">
    <select aria-label="Branch"><option>main</option></select>
  </span>
  <label class="kit-switch">
    <input type="checkbox" role="switch" checked />
    <span class="kit-switch__track"></span>
    Follow the end of the log
  </label>
</div>
```

![A dropdown with main chosen, and a switch that is on](https://hangarai.dev/docs/img/ui/select.webp)

### Tabs

```html
<div class="kit-tabs" id="views" role="tablist" aria-label="View">
  <button class="kit-tab" id="tab-jobs" role="tab" type="button" aria-selected="true" aria-controls="panel-jobs">Jobs</button>
  <button class="kit-tab" id="tab-log" role="tab" type="button" aria-selected="false" aria-controls="panel-log">Log</button>
</div>
<div class="kit-tabpanel" id="panel-jobs" role="tabpanel" aria-labelledby="tab-jobs">Four jobs.</div>
<div class="kit-tabpanel" id="panel-log" role="tabpanel" aria-labelledby="tab-log" hidden>Nothing yet.</div>
```

![Two tabs, Jobs chosen, and its panel under them](https://hangarai.dev/docs/img/ui/tabs.webp)

[`hangar.ui.tabs`](#hangar.ui.tabs) makes them work.

## Messages

### Banner

```html
<div class="kit-stack">
  <p class="kit-banner"><span class="kit-banner__text">Refreshed every 30 seconds.</span></p>
  <p class="kit-banner kit-banner--warning"><span class="kit-banner__text">Showing 2,000 lines of 8,412.</span></p>
  <p class="kit-banner kit-banner--error" role="alert">
    <span class="kit-banner__text">gh did not answer. Check your connection.</span>
    <span class="kit-banner__action"><button class="kit-btn kit-btn--small" type="button">Try again</button></span>
  </p>
</div>
```

![Three banners: plain, a warning, and an error with a button Try again](https://hangarai.dev/docs/img/ui/banner.webp)

### Empty state

```html
<div class="kit-empty">
  <span class="kit-icon kit-icon--alert kit-empty__icon"></span>
  <p class="kit-empty__title">gh is not installed</p>
  <p class="kit-empty__text">This tab reads the CI with GitHub CLI. Install it, sign in, then try again.</p>
  <div class="kit-empty__actions"><button class="kit-btn kit-btn--small kit-btn--primary" type="button">Try again</button></div>
</div>
```

![An icon, what is missing, what to do, and a button Try again](https://hangarai.dev/docs/img/ui/empty.webp)

The same block says that nothing is there yet, that something is loading, or that a permission is missing.

## Behaviours

`hangar.ui`, from `kit-ui.js`, uses the classes above.

### `hangar.ui.confirm(button, options)`

Asks where the button is, in place of it. A promise of `true` or `false`. Cancel comes first and has the focus, so a double click never confirms.

```js
const remove = document.getElementById("remove");
remove.onclick = async () => {
  const sure = await hangar.ui.confirm(remove, { message: "Delete this run?", confirm: "Delete" });
  if (sure) console.log("deleted");
};
```

| Option | What it is |
| --- | --- |
| `message` | The question. |
| `confirm` `cancel` | The words of the two buttons. |
| `danger` | `false` for a blue button instead of a red one. |
| `signal` | An `AbortSignal` that takes the question back. The promise also has `cancel()`. |

### `hangar.ui.toast(message, options?)`

Says what just happened, at the foot of the page, for 4 seconds. An error stays until it is closed. Gives `{ close() }`.

```js
hangar.ui.toast("Run deleted.", {
  kind: "success",
  action: { label: "Undo", onClick: () => console.log("undone") },
});
```

`kind` is `info`, `success`, `warning` or `error`. `duration` is in milliseconds. Three show at once.

### `hangar.ui.menu(anchor, items, options?)`

Opens a menu under a button. The arrows, Enter and Escape work. Called again on the same button, it closes it.

```js
const more = document.getElementById("more");
more.onclick = () =>
  hangar.ui.menu(more, [
    { label: "Run again", onSelect: () => console.log("again") },
    { label: "Copy the link", hint: "Ctrl+C", onSelect: () => console.log("copied") },
    "-",
    { label: "Delete", danger: true, onSelect: () => console.log("deleted") },
  ]);
```

An item can also have `disabled` and `checked`. `{ align: "end" }` lines up the right edges.

### `hangar.ui.tabs(list, options?)`

Makes [tabs](#tabs) work, with the mouse and the arrows. `onChange` gets the ID of the chosen tab. Gives `{ select(id) }`.

```js
hangar.ui.tabs(document.getElementById("views"), { onChange: (id) => console.log(id) });
```

### `hangar.ui.copyButton(button, source)`

Makes a button copy a text, or what a function gives, and say so for a moment. `hangar.ui.copy(text)` only copies: a promise of whether it worked. It has to come from a click.

```js
hangar.ui.copyButton(document.getElementById("copy"), () => location.href);
```

### `hangar.ui.list(scroller, options)`

Shows a very long list: only what is near the view is in the page. `scroller` needs a height and `overflow: auto`.

```js
const lines = Array.from({ length: 100_000 }, (_, index) => `Line ${index + 1}`);
const list = hangar.ui.list(document.getElementById("scroller"), {
  count: lines.length,
  render: (index) => {
    const row = document.createElement("div");
    row.textContent = lines[index];
    return row;
  },
});
list.scrollTo(4500, { context: 3 });
```

After you add lines, `list.setCount(lines.length, { stick: true })` keeps a view that was at the end there. There are also `refresh()`, `toEnd()`, `element(index)` and `destroy()`.

### `hangar.ui.log(root, options)`

Builds a log that opens on its first error, or at its end when there is none, and counts the errors.

```js
const log = hangar.ui.log(document.getElementById("log"), {
  label: "Tests",
  lines: ["cart keeps its lines ... ok", { text: "login refuses a used code ... FAILED", kind: "error" }],
});
log.append(["1 failed, 1 passed"]);
```

A line is a text, or `{ text, kind, time }`, with `kind` among `error`, `warning` and `head`. Without a `kind`, Hangar guesses the errors from the words: give `isError` when you know better. `open: "start"` opens at the top. There are also `setLines`, `next`, `previous` and `errors`.

### `hangar.ui.i18n(words)`

Gives a function for the language Hangar is in. `_one` and `_other` follow the number `n`.

```js
const t = hangar.ui.i18n({
  en: { jobs_one: "{n} job", jobs_other: "{n} jobs" },
  fr: { jobs_one: "{n} job", jobs_other: "{n} jobs" },
});
console.log(t("jobs", { n: 2 }));
```

`hangar.ui.locale()` is `en` or `fr`.

### `hangar.ui.format`

Writes values the way Hangar does, in the person’s language.

| Call | English | French |
| --- | --- | --- |
| `format.duration(88_000)` | `1 min 28 s` | `1 min 28 s` |
| `format.since(at)` | `5 min ago` | `il y a 5 min` |
| `format.bytes(15_000)` | `15 KB` | `15 Ko` |
| `format.number(1204.5)` | `1,204.5` | `1 204,5` |
| `format.date(at)` | `Oct 31, 09:38 PM` | `31 oct., 21:38` |
| `format.clock(at, { seconds: true })` | `21:38:12` | `21:38:12` |

`at` is a `Date` or milliseconds.

## Tokens

Every colour and size is a CSS variable. Hangar gives them the values of the person’s theme.

| Colour | For |
| --- | --- |
| `--kit-bg` | The page |
| `--kit-surface` `--kit-raised` `--kit-float` | A group, a button, what floats |
| `--kit-field` `--kit-well` | Inside a field, behind code |
| `--kit-hover` `--kit-selected` | A row under the pointer, a chosen row |
| `--kit-text` `--kit-text-dim` | Text, and second lines |
| `--kit-text-muted` `--kit-text-faint` | Details, on plain surfaces only |
| `--kit-line` `--kit-border` | Between two rows, around a control |
| `--kit-accent` `--kit-on-accent` | A primary button, and its text |
| `--kit-accent-text` `--kit-accent-soft` | A link, a light tint |
| `--kit-ok` `--kit-warn` `--kit-danger` `--kit-neutral` | A state, as text |
| `--kit-ok-fill` `--kit-warn-fill` `--kit-neutral-fill` | A state, as a shape |
| `--kit-focus` | The ring of the focus |

| Size | For |
| --- | --- |
| `--kit-font` `--kit-mono` | Hangar’s font, and the terminals’ |
| `--kit-fs-title` `--kit-fs-body` `--kit-fs-small` `--kit-fs-code` | 15, 13, 11.5 and 11.5 px |
| `--kit-radius-sm` `--kit-radius` `--kit-radius-lg` | 5, 6 and 8 px |
| `--kit-space-4` `--kit-space-8` `--kit-space-16` | Named after their size, from 2 to 24 px |
| `--kit-scale` | The size the person chose for Hangar. The sizes above follow it |
