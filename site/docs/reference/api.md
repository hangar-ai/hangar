# Extension API

The object your `activate` receives. We call it `hangar`. Every method is asynchronous and rejects with an `Error` whose message says what went wrong.

Needs the V4 preview, Hangar 3.4.11 or later.

```ts
export async function activate(hangar: ExtensionContext): Promise<void>
export async function deactivate(): Promise<void> // optional
```

`main` exports `activate` by name, or as a method of its default export. Hangar waits up to 30 seconds for it to finish.

The types of this page are in [hangar.d.ts](https://hangarai.dev/docs/hangar.d.ts).

## The kit

| Field | Type | What it is |
| --- | --- | --- |
| `hangar.api` | number | `1`, the version of this API |
| `hangar.id` | text | The kit’s `id`, from its manifest |
| `hangar.version` | text | Hangar’s version, such as `3.4.12` |
| `hangar.extensionPath` | text | The kit’s folder |
| `hangar.workspace.id` | text | The project’s own ID |
| `hangar.workspace.cwd` | text | The project’s folder |
| `hangar.subscriptions` | set | Everything Hangar cleans up when the kit stops. Add an object with a `dispose()` to have it called too. |

## Commands

The guide: [Commands and shortcuts](https://hangarai.dev/docs/guides/commands.md).

### `commands.register(id, title, handler, options?)`

Adds a command to the palette. Its full ID is the kit’s ID, a dot, then `id`.

| Argument | Type | What it does |
| --- | --- | --- |
| `id` | text | ASCII letters, digits, `-`, `_` and `.`. The full ID holds 160 characters at most. |
| `title` | text | What the palette shows. |
| `handler` | function | Gets the arguments of [`commands.execute`](#commands.execute). What it returns is the answer, as JSON. |
| `options.shortcut` | text | One keystroke with Ctrl, Alt or Command, such as `secondary-alt-p`. |
| `options.replaces` | text | The ID of a [native command](https://hangarai.dev/docs/reference/native.md#commands) to take the place of. |

Returns an object with `dispose()`, which removes the command.

Refused when a kit of this project already has the ID, the replaced command or the shortcut, when there is no native command of that ID, and when the shortcut has no Ctrl, Alt or Command.

### `commands.execute(id, args?)`

Runs a command by its full ID, another kit’s or a native one, and returns its answer. A native command that a kit replaces runs the replacement. A kit’s command has 30 seconds to answer. A native one needs the project on screen, and answers `null`.

### `commands.executeNative(id)`

Runs Hangar’s own command, even when a kit replaces it. Needs the project on screen.

### `commands.list()`

The commands of the palette: `[{ id, title, native, replaces? }]`. Titles are in the person’s language.

## Views

The guide: [Views and slots](https://hangarai.dev/docs/guides/views.md). What to draw: [Widgets](https://hangarai.dev/docs/reference/widgets.md).

### `window.createView(id, title, slot, root, listener?)`

Draws a view. `slot` is [where it goes](https://hangarai.dev/docs/guides/views.md#slots): `navigator`, `inspector`, `bottomDock`, `titleBarLeading`, `titleBarTrailing`, `statusBarLeading`, `statusBarTrailing` or `overlay`. `root` is a tree of widgets. `listener` is called with `{ view, handler, value? }` when a widget is used.

Returns the view:

- `view.update(root)` draws another tree in its place.
- `view.show()` opens its panel and its tab. Only for `navigator`, `inspector` and `bottomDock`, with the project on screen.
- `view.dispose()` removes it.

Refused when a widget lacks a required field or a field holds an unknown word. The message names it: `missing field 'text'`.

### `window.replaceView(id, target, root, listener?)`

The same, in the place of the native view `target`. Returns the same object. Refused when there is no such view, or when another kit replaces it already.

### `window.listNativeViews()`

The views that can be replaced: `[{ id, title, slot }]`. [The list](https://hangarai.dev/docs/reference/native.md#views).

### `window.notify(message)`

Shows a message for a moment, with the kit’s name before it, whether Hangar is in front or not. Refused when its window is closed. Before Hangar 3.4.14, the kit’s ID comes before it, and it is refused when no Hangar window has the focus.

## MCP tools

The guide: [Tools for your agents](https://hangarai.dev/docs/guides/mcp-tools.md).

### `mcp.registerTool(name, definition, handler)`

Adds a tool to Hangar’s MCP server, for the agents of this project.

| Argument | Type | What it does |
| --- | --- | --- |
| `name` | text | 1 to 64 ASCII letters, digits, `-` or `_`. |
| `definition.description` | text | What the agent reads to choose the tool. Required. |
| `definition.inputSchema` | object | A JSON Schema of the arguments, of `type: 'object'`. No arguments when absent. |
| `handler` | function | Gets `(args, caller)`, where `caller` is `{ name, pane }`. Returns JSON, or throws to answer an error. |

Returns an object with `dispose()`. Refused for the name of a native tool, and when another kit has the name.

### `mcp.modifyTool(name, patch, handler?)`

Changes a native tool. `patch` holds a new `description`, a new `inputSchema`, both or nothing. The handler gets `(args, next, caller)`. `next(args?)` runs the original, once at most, and returns its answer.

### `mcp.hideTool(name)`

Takes a native tool away from the agents of this project. Returns an object with `dispose()`, which gives it back.

### `mcp.listTools()`

The tools as the agents see them, kits included: `[{ name, description, inputSchema }]`.

## Panes

The guide: [Panes, board and memory](https://hangarai.dev/docs/guides/panes-board-memory.md). A pane is given by its name or its ID.

### `panes.list()`

`{ workspace, panes: [{ id, name, agent, cwd, running, activity }] }`. `activity` is `working`, `waiting` for an answer, `yours` when the turn is over, `idle`, or `null` for a shell.

### `panes.create(options?)`

Opens a pane. Returns `{ workspace, pane: { id, name, agent, cwd } }`.

| Option | Type | What it does |
| --- | --- | --- |
| `name` | text | Unique across Hangar. The next free name when absent. |
| `agent` | text | `claude`, `codex`, `opencode`, `antigravity` or `shell`. The one of the pane beside it when absent. |
| `cwd` | text | A folder, absolute or relative to the project. |
| `prompt` | text | The first message of an agent. A shell takes none. |
| `near` | text | The pane to open it next to. |
| `focus` | true or false | Gives it the keyboard. |

Refused when the project is full: 40 panes, unless its settings say otherwise.

### `panes.send(pane, text, options?)`

In a shell, types the text and presses Enter. `submit: false` leaves Enter out. Returns `{ sent: true, pane }`.

To an agent, gives a message, marked as not typed by the person. It reads it at its next step, or starts a turn with it. Returns `{ queued: true, pane, delivery }`, where `delivery` says how it goes.

`options.keys` presses keys, in order: `['escape']` stops an agent’s turn, `['ctrl+c']` a command, `['down', 'enter']` picks in a menu. The keys are `enter`, `escape`, `tab`, `shift+tab`, `backspace`, `ctrl+c`, `ctrl+d`, `up`, `down`, `left` and `right`.

### `panes.read(pane, options?)`

The last lines of a terminal: `{ pane, lines, text }`. `options.lines` is 60 when absent, 1000 at most.

### `panes.close(pane)`

Closes a pane and what runs in it. The last pane of a project cannot be closed.

## Board

A task holds `id`, `title`, `description`, `column`, `priority`, `assignee`, `labels`, `comments`, `depends_on`, `owns`, `progress`, `blocked` and its dates: `created_at`, `updated_at`, and `doing_since` while it is in `doing`, in milliseconds. The columns are `todo`, `doing`, `review` and `done`. `assignee` is a name, the pane’s when an agent took the task.

### `board.get()`

`{ tasks }`, every task of the project.

### `board.create(task)`

Adds a task and returns it. `title` is required. From Hangar 3.4.14, an empty one is refused. `description`, `column`, `priority`, `labels`, `depends_on` and `owns` are optional.

### `board.update(id, patch)`

Changes the fields you give and returns the task. `labels`, `depends_on` and `owns` replace the whole list. `assignee` gives the task to someone, `release: true` takes it back, and so does moving it to `todo`. A task on hold stays in `todo`: moving or giving it is refused.

### `board.comment(id, text)`

Adds a comment, signed with the kit’s ID. Returns the task.

### `board.delete(id)`

Removes a task for good.

## Memory

### `memory.list()`

The facts of this project and the global ones: `[{ id, title, content, tags, scope, agent, workspace, created_at, updated_at }]`.

### `memory.write(entry)`

Keeps a fact and returns it. `title` holds 200 characters at most, `content` 20,000. `tags` is a list of ten at most. `scope` is `workspace` when absent, or `global` for every project.

### `memory.update(id, patch)`

Changes the fields you give and returns the fact.

### `memory.delete(id)`

Removes a fact for good.

## Events

The guide: [Events](https://hangarai.dev/docs/guides/events.md).

### `on(event, listener)`

Calls `listener` with the event’s data, each time. Returns an object with `dispose()`. [Every event](https://hangarai.dev/docs/reference/events.md).

### `publish(name, data?)`

Sends an event to every kit of the project, this one included. They hear it as `extension.<kit id>.<name>`.

## Project and settings

### `workspace.get()`

The project as Hangar keeps it: `id`, `name`, `cwd`, `panes`, `kits` and its own settings.

### `settings.get()`

Hangar’s settings, one object: `themeId`, `locale`, `fontSize`, `agentPaneControl` and the others.

### `settings.update(patch)`

Changes the settings you give, for the whole of Hangar and not only this project. A value of the wrong type is refused. An unknown name is refused too, and nothing is changed: use the names `settings.get()` gives. Before Hangar 3.4.14, it is ignored without a word. `kitsEverywhere` is refused: only a person grants a kit.

## Everything else

### `control(operation, args?)`

Runs any [operation](https://hangarai.dev/docs/reference/operations.md) of Hangar’s engine, on this project. `panes.*` are shortcuts for five of them. From Hangar 3.4.14, what you send to an agent is signed with your kit’s name, and what you open is announced under it.

### `actions.list()`

The names of every action of the window, such as `board::OpenGit`. More than the palette holds.

### `actions.describe(name)`

`{ schema, definitions, documentation }`: the data an action takes.

### `actions.dispatch(name, data?)`

Sends an action to what has the focus. Needs the project on screen. Prefer a [command](#commands.executenative) when there is one: names of actions can change with Hangar.

### `request(method, params?)`

Calls a method of the [protocol](https://hangarai.dev/docs/reference/protocol.md) by its name. Every method above goes through it.
