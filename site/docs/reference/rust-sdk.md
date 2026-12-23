# Rust SDK

What `hangar_kit_sdk` gives a [native tab](https://hangarai.dev/docs/guides/native-tabs.md). Its source is at [hangar-ai/kit-sdk](https://github.com/hangar-ai/kit-sdk).

`use hangar_kit_sdk::prelude::*;` brings in what a tab usually needs. `export_kit!(MyTab);`, once in the crate, gives the module what Hangar looks for.

## The `Kit` trait

| Member | What it does |
| --- | --- |
| `type Message` | What `update` is told. It is cloned at each press: keep it small. |
| `init(start, cx)` | Makes the state, and the first calls. |
| `update(&mut self, message, cx)` | Answers one message. |
| `view(&self)` | Draws the whole page. |
| `subscriptions(&self)` | What it wants to hear. Nothing when absent. |

### `Start`

| Field | What it is |
| --- | --- |
| `abi` | The version of the contract, `1`. |
| `hangar` | Hangar’s version. |
| `kit` | Its `id`, `name` and `version`. |
| `tab` | Its `id`, its `params`, and its `caller`: the pane that asked for it, if any. |
| `theme` | `scheme`, `dark` or `light`, and `locale`, `en` or `fr`. |
| `permissions` | What the person accepted, when the tab started. |
| `visible` | Whether the tab is on screen. |
| `utc_offset` | The person’s time zone when the tab started, in minutes east of UTC. |

## Calls

```rust
Message::Save => {
    let note = api::DataWrite {
        path: "note.txt".into(),
        text: self.text.clone(),
    };
    cx.call(note, Message::Saved);
}
```

`cx.call(request, message)` asks, and `message` makes yours from the answer, a `Result`. The requests, in `api`, are the methods of the [tab API](https://hangarai.dev/docs/reference/tab-api.md#methods), with the same permissions, limits and errors:

| Request | Method | Answer |
| --- | --- | --- |
| `PanesList` | `panes.list` | `Vec<Pane>` |
| `PanesSend { pane, text }` | `panes.send` | `Queued` |
| `WorkspaceInfo` | `workspace.info` | `Workspace` |
| `FilesRead { path }` | `files.read` | `String` |
| `FilesReadBinary { path }` | `files.readBinary` | `BinaryFile` |
| `FilesList { path, pattern }` | `files.list` | `FileListing` |
| `FilesWrite { path, text, expected }` | `files.write` | `Done` |
| `FilesWriteBinary { path, base64 }` | `files.writeBinary` | `Done` |
| `DataRead { path }` | `data.read` | `DataText` |
| `DataWrite { path, text }` | `data.write` | `Done` |
| `LoopbackFetch { port, path, method, body, timeout_ms }` | `loopback.fetch` | `LoopbackAnswer` |
| `CommandRun { name, args }` | `command.run` | `CommandAnswer` |
| `PreviewShow { path }` | `preview.show` | `Shown` |
| `Notify { title, body }` | `notify` | `()` |
| `TabParams` | `tab.params` | `TabParamsAnswer` |
| `TabSetTitle { title }` | `tab.setTitle` | `Done` |
| `TabSetBadge { state, text }` | `tab.setBadge` | `Done` |

Seven more exist only for a native tab:

| Request | Needs | What it does |
| --- | --- | --- |
| `Toast { message, kind, action }` | – | A message at the foot of the tab, for 4 seconds. An error stays. Answers `ToastClosed`: whether its `action` was pressed. 30 a minute. |
| `Confirm { message, confirm, cancel, danger }` | – | A question in place of the page. Answers a `bool`. One at a time: a second one is `busy`. |
| `CopyText { text }` | – | Fills the clipboard, 1 MB at most. Only from a click or a key. |
| `FilesPick { title, extensions }` | `files.read` | The system’s file chooser. Only from a click or a key. Answers `Picked`: a `path` in the project, or a `held` picture of 10 MB at most from elsewhere. |
| `PasteImage` | – | The picture of the clipboard, `held` by the tab. Only from a click or a key. |
| `CanvasExport { path, width, height, … }` | `files.write` | Writes a canvas as a new `.png` of the project. `CanvasExport::of(&canvas, path)` takes what a canvas shows. |
| `ImageSize { source }` | that of the source | The width and height of a picture, in pixels. |

A tab holds 8 pictures at most, until it stops. The oldest goes first.

`error.is(KitError::DENIED)` compares the code of a refusal. The codes are [those of a tab](https://hangarai.dev/docs/reference/tab-api.md#errors).

## `Context`

What `init` and `update` get as `cx`. All of it happens once they return.

| Method | What it does |
| --- | --- |
| `call(request, message)` | Calls Hangar. |
| `call_quietly(request)` | Calls Hangar, and only logs a refusal. |
| `call_raw(method, params, message)` | Calls a method by its name, in JSON: one this SDK does not know yet. |
| `toast(kind, message)` | Says what just happened. |
| `confirm(question, message)` | Asks the person. A refused call is a no. |
| `copy(text)` | Fills the clipboard, from a click or a key. |
| `after(key, delay, message)` | Sends one message later, 100 ms at least. The same key starts the wait again. |
| `cancel(key)` | Drops that wait. |
| `focus(id)` | Puts the keyboard in a field. |
| `scroll_to_line(id, line)` | Shows a line of a log, from 0. |
| `scroll_to(id, y)`, `scroll_to_end(id)` | Moves a `scroll`. |
| `cursor_to(id, line, column)` | Moves the cursor of a text area, from 1. |
| `now()` | The time, in milliseconds since 1970, UTC. |
| `utc_offset()` | The person’s time zone when the tab started, in minutes. |
| `is_gesture()` | Whether this update answers a click or a key. |

To save once the person stops typing:

```rust
cx.after("save", Duration::from_millis(1500), Message::Save);
```

To ask before you erase something:

```rust
let question = api::Confirm {
    message: "Erase the note?".into(),
    confirm: Some("Erase".into()),
    cancel: None,
    danger: true,
};
cx.confirm(question, Message::Erased);
```

## `Subscriptions`

```rust
Subscriptions::none()
    .shortcut("mod+s", Message::Save)
    .theme(Message::Theme)
```

| Method | What it hears |
| --- | --- |
| `every(id, period, message)` | A timer, 100 ms at the shortest. |
| `panes_changed(message)` | A pane opened, closed or changed. Needs `panes.read`. |
| `tab_params(message)` | The tab was asked for again, or a `singleton` got new params. |
| `theme(message)` | The theme or the language changed. |
| `visibility(message)` | The tab came on screen, or left it. |
| `shortcut(keys, message)` | Keys pressed in the tab. |
| `event(name, message)` | An event by its name, in JSON. |

`mod` is Ctrl, or Cmd on macOS. Write `mod+shift+z`, `alt+left`, `escape` or `f5`: a character, or one of `enter`, `escape`, `tab`, `space`, `backspace`, `delete`, `up`, `down`, `left`, `right`, `pageup`, `pagedown`, `home`, `end` and `f1` to `f12`. A key that a field uses stays the field’s.

## Widgets

Each function makes a [widget](https://hangarai.dev/docs/reference/widgets.md), and each other field of the widget is a method of the same name in `snake_case`: `button("Save").primary().small()`. `col![…]`, `row![…]` and `page![…]` take children of different kinds. End with `.into()` to get an `Element`.

| Function | Widget |
| --- | --- |
| `column(children)` | [`column`](https://hangarai.dev/docs/reference/widgets.md#column) |
| `row(children)` | [`row`](https://hangarai.dev/docs/reference/widgets.md#row) |
| `grid(children)` | [`grid`](https://hangarai.dev/docs/reference/widgets.md#grid) |
| `scroll(child)` | [`scroll`](https://hangarai.dev/docs/reference/widgets.md#scroll) |
| `split(first, second)` | [`split`](https://hangarai.dev/docs/reference/widgets.md#split) |
| `container(child)` | [`container`](https://hangarai.dev/docs/reference/widgets.md#container) |
| `page(children)` | [`page`](https://hangarai.dev/docs/reference/widgets.md#page) |
| `bar(children)` | [`bar`](https://hangarai.dev/docs/reference/widgets.md#bar) |
| `space()` | [`space`](https://hangarai.dev/docs/reference/widgets.md#space) |
| `fill()` | [`space`](https://hangarai.dev/docs/reference/widgets.md#space) |
| `divider()` | [`divider`](https://hangarai.dev/docs/reference/widgets.md#divider) |
| `tooltip(child, text)` | [`tooltip`](https://hangarai.dev/docs/reference/widgets.md#tooltip) |
| `text(text)` | [`text`](https://hangarai.dev/docs/reference/widgets.md#text) |
| `spans(spans)` | [`spans`](https://hangarai.dev/docs/reference/widgets.md#spans) |
| `span(text)` | [`spans`](https://hangarai.dev/docs/reference/widgets.md#spans) |
| `pre(text)` | [`pre`](https://hangarai.dev/docs/reference/widgets.md#pre) |
| `log_lines(lines)` | [`log`](https://hangarai.dev/docs/reference/widgets.md#log) |
| `log_line(text)` | [`log`](https://hangarai.dev/docs/reference/widgets.md#log) |
| `key_value(pairs)` | [`keyValue`](https://hangarai.dev/docs/reference/widgets.md#keyvalue) |
| `header(title)` | [`header`](https://hangarai.dev/docs/reference/widgets.md#header) |
| `section(title, children)` | [`section`](https://hangarai.dev/docs/reference/widgets.md#section) |
| `list(items)` | [`list`](https://hangarai.dev/docs/reference/widgets.md#list) |
| `item(title)` | [`list`](https://hangarai.dev/docs/reference/widgets.md#list) |
| `table(columns, rows)` | [`table`](https://hangarai.dev/docs/reference/widgets.md#table) |
| `table_column(title)` | [`table`](https://hangarai.dev/docs/reference/widgets.md#table) |
| `table_row(cells)` | [`table`](https://hangarai.dev/docs/reference/widgets.md#table) |
| `cell(content)` | [`table`](https://hangarai.dev/docs/reference/widgets.md#table) |
| `tree(id, nodes)` | [`tree`](https://hangarai.dev/docs/reference/widgets.md#tree) |
| `tree_node(id, label)` | [`tree`](https://hangarai.dev/docs/reference/widgets.md#tree) |
| `tabs(tabs, selected)` | [`tabs`](https://hangarai.dev/docs/reference/widgets.md#tabs) |
| `tab_item(id, label)` | [`tabs`](https://hangarai.dev/docs/reference/widgets.md#tabs) |
| `empty(title)` | [`empty`](https://hangarai.dev/docs/reference/widgets.md#empty) |
| `loading(title)` | [`empty`](https://hangarai.dev/docs/reference/widgets.md#empty) |
| `failed(title)` | [`empty`](https://hangarai.dev/docs/reference/widgets.md#empty) |
| `denied(title)` | [`empty`](https://hangarai.dev/docs/reference/widgets.md#empty) |
| `banner(kind, text)` | [`banner`](https://hangarai.dev/docs/reference/widgets.md#banner) |
| `button(label)` | [`button`](https://hangarai.dev/docs/reference/widgets.md#button) |
| `icon_button(icon, name)` | [`button`](https://hangarai.dev/docs/reference/widgets.md#button) |
| `link(label)` | [`link`](https://hangarai.dev/docs/reference/widgets.md#link) |
| `menu(items)` | [`menu`](https://hangarai.dev/docs/reference/widgets.md#menu) |
| `menu_item(id, label)` | [`menu`](https://hangarai.dev/docs/reference/widgets.md#menu) |
| `separator()` | [`menu`](https://hangarai.dev/docs/reference/widgets.md#menu) |
| `text_input(placeholder, value)` | [`textInput`](https://hangarai.dev/docs/reference/widgets.md#textinput) |
| `text_area(id, value)` | [`textArea`](https://hangarai.dev/docs/reference/widgets.md#textarea) |
| `search(placeholder, value)` | [`search`](https://hangarai.dev/docs/reference/widgets.md#search) |
| `select(options, selected)` | [`select`](https://hangarai.dev/docs/reference/widgets.md#select) |
| `select_option(value, label)` | [`select`](https://hangarai.dev/docs/reference/widgets.md#select), [`radio`](https://hangarai.dev/docs/reference/widgets.md#radio) |
| `radio(options, selected)` | [`radio`](https://hangarai.dev/docs/reference/widgets.md#radio) |
| `checkbox(label, checked)` | [`checkbox`](https://hangarai.dev/docs/reference/widgets.md#checkbox) |
| `switch(label, on)` | [`switch`](https://hangarai.dev/docs/reference/widgets.md#switch) |
| `filter(label, pressed)` | [`filter`](https://hangarai.dev/docs/reference/widgets.md#filter) |
| `chip(label)` | [`chip`](https://hangarai.dev/docs/reference/widgets.md#chip) |
| `state_label(status, label)` | [`state`](https://hangarai.dev/docs/reference/widgets.md#state) |
| `glyph(status, label)` | [`glyph`](https://hangarai.dev/docs/reference/widgets.md#glyph) |
| `progress(value)` | [`progress`](https://hangarai.dev/docs/reference/widgets.md#progress) |
| `icon(icon)` | [`icon`](https://hangarai.dev/docs/reference/widgets.md#icon) |
| `kit_image(path)` | [`image`](https://hangarai.dev/docs/reference/widgets.md#image) |
| `data_image(path)` | [`image`](https://hangarai.dev/docs/reference/widgets.md#image) |
| `file_image(path)` | [`image`](https://hangarai.dev/docs/reference/widgets.md#image) |
| `held_image(id)` | [`image`](https://hangarai.dev/docs/reference/widgets.md#image) |
| `canvas(id, width, height)` | [`canvas`](https://hangarai.dev/docs/reference/widgets.md#canvas) |
| `swatch(ink, label)` | [`swatch`](https://hangarai.dev/docs/reference/widgets.md#swatch) |
| `line_mark(line, kind)` | [`textArea`](https://hangarai.dev/docs/reference/widgets.md#textarea) |
| `sparkline(values)` | [`sparkline`](https://hangarai.dev/docs/reference/widgets.md#sparkline) |
| `bars(bars)` | [`bars`](https://hangarai.dev/docs/reference/widgets.md#bars) |
| `bar_item(label, value)` | [`bars`](https://hangarai.dev/docs/reference/widgets.md#bars) |

### What a widget sends

| Method | On | Gives |
| --- | --- | --- |
| `on_press(message)`, `on_press_maybe(option)` | Button, link, row of a list, filter, span, swatch | Your message. `None` draws it disabled. |
| `on_input(f)` | Text input, text area, search | The whole text. |
| `on_submit(message)` | Text input, search | Your message, on Enter. |
| `on_clear(message)` | Search | Your message, from its clear button. |
| `on_toggle(f)` | Checkbox, switch | The new state. |
| `on_select(f)` | Select, radio, tabs, menu, tree | The value or the id chosen. |
| `on_open(message)` | Menu | Your message, when it opens. |
| `on_row(f)`, `on_sort(f)` | Table | The index of a row, or the order asked for. |
| `on_range(f)` | Log given in parts | The lines to give next, with `.window(first, total)`. |
| `on_draw(f)`, `on_point(f)`, `on_fit(f)` | Canvas | The mark drawn, the point pressed, the scale. |

`element.map(f)` turns the messages of a part into those of a larger page.

## Words and formats

```rust
let strings = Strings::new(&start.theme.locale)
    .add(
        "en",
        &[
            ("title", "Note"),
            ("chars_one", "{n} character"),
            ("chars_other", "{n} characters"),
        ],
    )
    .add(
        "fr",
        &[
            ("title", "Note"),
            ("chars_one", "{n} caractère"),
            ("chars_other", "{n} caractères"),
        ],
    );
```

`Strings` holds the words of the tab. A key that a language lacks is taken in English.

| Function | What it gives |
| --- | --- |
| `t(key)` | The words. |
| `tv(key, vars)` | The words, `{name}` filled in. |
| `tn(key, n, vars)` | `key_one` or `key_other`, by the number. |
| `set_locale(locale)`, `locale()` | The language to speak. |
| `format::number(value, decimals, locale)` | `1,204.5` |
| `format::duration(ms, locale)` | `2 min 5 s` |
| `format::bytes(size, locale)` | `15 KB` |
| `format::since(at, now, offset, locale)` | `5 min ago` |
| `format::clock(at, offset, seconds)` | `21:14` |
| `format::date(at, now, offset, locale)` | `Oct 31, 09:14 PM` |
| `format::local_time(at, offset)` | The parts of a date, in the person’s time zone. |
| `format::parse_iso(text)` | A date such as `2026-10-31T21:14:56Z`, in milliseconds. |

`console::debug`, `info`, `warn` and `error` write to the log of the tab. Hangar keeps 200 lines and shows the last ones when the tab stops. Never log a secret.

## Tests

```rust
#[test]
fn a_note_is_saved_once_the_person_stops_typing() {
    let mut tab = Harness::<Notes>::new(testing::start().grant(["data.read", "data.write"]));
    tab.reply_to(
        "data.read",
        Err(KitError::new(KitError::NOT_FOUND, "no such file")),
    );
    tab.type_into("note", "Ship it");
    assert!(tab.shows("7 characters") && tab.waits("save"));
    tab.elapse("save");
    let sent = tab.reply_to("data.write", Ok(json!({})));
    assert_eq!(sent.params["text"], "Ship it");
}
```

`Harness`, in `hangar_kit_sdk::testing`, panics when a button or a call is not there.

| Method | What it does |
| --- | --- |
| `Harness::new(start)` | Starts the tab. `testing::start()` takes `.grant([…])`, `.param(name, value)`, `.locale(…)`, `.utc_offset(…)` and `.caller(…)`, with `StartExt`. |
| `shows(text)`, `texts()`, `view()` | What the page says. |
| `press(label)`, `type_into(name, text)`, `toggle(label, on)`, `choose(name, value)`, `open_menu(name)` | Uses a widget, as the person would. |
| `draw(id, mark)`, `point(id, point)` | Draws on a canvas, or presses it. |
| `range(id, start, end)` | Scrolls a log to lines it does not have. |
| `shortcut(keys)` | Presses a shortcut. |
| `calls()`, `methods()` | The calls that wait for an answer. |
| `reply_to(method, answer)`, `reply(id, answer)` | Answers one. |
| `timer(id)`, `elapse(key)`, `waits(key)` | Fires a timer or an `after`, or says whether it waits. |
| `event(name, data)` | Sends an event. |
| `subscriptions()`, `take_operations()` | What the tab hears, and what it asked of the page. |
| `ui(handler, value)`, `ui_from(view, handler, value)` | Uses a handler by its number. |
| `kit()` | The state of the tab. |
| `testing::set_now(ms)`, `testing::take_logs()` | Sets the clock, reads the log. |

## Limits

| What | Limit |
| --- | --- |
| The module | 64 MB |
| Memory | 128 MB for a tab |
| `init` | 1 second |
| `update`, `view` | 250 ms each |
| A message, either way | 4 MB |
| Calls that wait | 16 |
| Timers, `after` included | 16, every 100 ms at the shortest |
| The log | 200 lines of 4 KB |
| An exported canvas | 8,192 a side, 5,000 marks, 200,000 points |

A tab whose updates and views keep Hangar busy more than half of the time, past a burst of 1.5 seconds, is stopped too.

There is no file, no network, no thread, no clock and no environment in the module. It all goes through a call.

## Without the SDK

Any language that makes a WebAssembly module can write a tab. Messages are JSON in UTF-8.

| Export | Type | What it does |
| --- | --- | --- |
| `memory` | memory | Its memory: one, 32-bit. |
| `hangar_abi_version` | `() -> i32` | `1`. Called first. |
| `hangar_alloc` | `(len: i32) -> i32` | Room for a message of Hangar’s. |
| `hangar_init` | `(ptr: i32, len: i32) -> i64` | A start in, an output out. |
| `hangar_update` | `(ptr: i32, len: i32) -> i64` | An input in, an output out. |
| `hangar_view` | `() -> i64` | The page. |

| Import, from `hangar` | Type | What it does |
| --- | --- | --- |
| `log` | `(level: i32, ptr: i32, len: i32)` | A line of the log: 0 debug, 1 info, 2 warn, 3 error, 4 panic. |
| `now` | `() -> i64` | Milliseconds since 1970, UTC. |

An `i64` answer is `ptr << 32 | len`. Hangar copies it before its next call. What Hangar writes belongs to the module, which frees it.

The start:

```json
{
  "abi": 1,
  "hangar": "3.4.11",
  "kit": { "id": "team-native", "name": "Team", "version": "1.0.0" },
  "tab": { "id": "team", "params": {}, "caller": null },
  "theme": { "scheme": "dark", "locale": "en" },
  "permissions": ["panes.read", "panes.send"],
  "visible": true,
  "utcOffset": 60
}
```

The inputs. Ignore a `type` you do not know.

```json
{ "type": "ui", "view": 7, "handler": 3, "value": { "text": "hello" } }
```

```json
{ "type": "reply", "id": 12, "result": [] }
```

```json
{ "type": "reply", "id": 13, "error": { "code": "denied", "message": "this tab was not granted panes.send" } }
```

```json
{ "type": "timer", "id": "poll" }
```

```json
{ "type": "event", "name": "panes.changed", "data": {} }
```

```json
{ "type": "shortcut", "keys": "mod+s" }
```

An output. Leave out what does not change.

```json
{
  "calls": [{ "id": 12, "method": "panes.list", "params": {} }],
  "subscriptions": {
    "events": ["panes.changed"],
    "timers": [{ "id": "poll", "everyMs": 1000 }],
    "shortcuts": ["mod+s"]
  },
  "operations": [
    { "type": "focus", "id": "note" },
    { "type": "scrollTo", "id": "job", "line": 340 },
    { "type": "cursorTo", "id": "editor", "line": 12, "column": 1 }
  ]
}
```

A page. `seq` comes back in `view` with what the person does, and a handler is a number of yours.

```json
{
  "seq": 7,
  "root": { "type": "page", "children": [{ "type": "header", "title": "Team" }] }
}
```
