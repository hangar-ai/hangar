# Extension protocol

One JSON object a line, in UTF-8, on standard input and output. The Node.js API is built on this, and `hangar.request` gives access to it.

Needs the V4 preview, Hangar 3.4.11 or later.

The guide: [An extension in another language](https://hangarai.dev/docs/guides/any-language.md).

## Lines

| From | Shape |  |
| --- | --- | --- |
| You | `{ "id", "method", "params" }` | `id` is a whole number of your choice, not used by a call still open. `params` can be left out. |
| Hangar | `{ "id", "result" }` | The answer. |
| Hangar | `{ "id", "error" }` | A sentence, in English. |
| Hangar | `{ "event", "data" }` | Needs no answer, except those below. |

A line holds 4 MiB at most. A line that is not valid JSON stops the extension.

## Start and stop

Hangar’s first line is `activate`:

```json
{
  "event": "activate",
  "data": {
    "api": 1,
    "id": "hello",
    "version": "3.4.12",
    "extensionPath": "/home/ada/kits/hello",
    "workspace": { "id": "a1b2", "cwd": "/home/ada/shop" }
  }
}
```

| Method | `params` |  |
| --- | --- | --- |
| `host.ready` | none | Say it once, when all is registered. Within 30 seconds. |
| `host.failed` | a text or, from Hangar 3.4.14, `message` and `trace` | You cannot go on. The kit’s card shows the message, 1,000 characters at most, with the trace behind **Details**, and the process is stopped. |
| `host.error` | `where`, `message`, `trace` | From Hangar 3.4.14. Something failed and you go on: the person reads the message, your kit’s card keeps both. `where` is `command`, `view` or `event`. |

`{ "event": "deactivate" }` asks you to stop. The input closes right after, and the process is killed half a second later. Ending on your own, or closing your output, is a failure: the kit stays stopped until a reload.

## Commands

| Method | `params` | Answer |
| --- | --- | --- |
| `commands.register` | `id`, `title`, `shortcut`, `replaces` | `null` |
| `commands.remove` | `id` | `null` |
| `commands.list` | none | the list |
| `commands.execute` | `id`, `args` | what the command answers |
| `commands.native` | `id` | `null` |
| `commands.result` | `token`, then `value` or `error` | `null` |

When one of your commands runs, you get `commands.invoke` with `{ id, args, token }`. If `token` is `null`, nobody waits. Otherwise answer with `commands.result` within 30 seconds.

## Views

| Method | `params` | Answer |
| --- | --- | --- |
| `views.create` | `id`, `title`, `view`, and `slot` or `replaces` | `null` |
| `views.update` | `id`, `view` | `null` |
| `views.show` | `id` | `null` |
| `views.remove` | `id` | `null` |
| `views.listNative` | none | the list |
| `window.notify` | `message` | `null` |

`view` is `{ "seq": 1, "root": { … } }`. `root` is a tree of [widgets](https://hangarai.dev/docs/reference/widgets.md). Raise `seq` at each update.

When a widget is used, you get `views.event` with `{ id, event: { view, handler, value } }`, where `view` is the `seq` the person was looking at.

## MCP tools

| Method | `params` | Answer |
| --- | --- | --- |
| `mcp.list` | none | the list |
| `mcp.register` | `name`, `kind`, `handler`, `description`, `inputSchema` | `null` |
| `mcp.remove` | `name` | `null` |
| `mcp.next` | `token`, `arguments` | what the original tool answers |
| `mcp.result` | `token`, then `value` or `error` | `null` |

`kind` is `add`, `modify` or `hide`. `handler` is `true` when calls must come to you.

A call comes as `mcp.invoke` with `{ name, arguments, token, pane }`. Answer with `mcp.result` within 90 seconds. For a tool you modify, you can call `mcp.next` once before.

## Everything else

These take and give the same thing as the method of the same name in the [API](https://hangarai.dev/docs/reference/api.md).

| Method | `params` |
| --- | --- |
| `board.get` `memory.list` `workspace.get` `settings.get` `actions.list` | none |
| `board.create` | the task |
| `board.update` `memory.update` | `id`, `patch` |
| `board.comment` | `id`, `text` |
| `board.delete` `memory.delete` | `id` |
| `memory.write` | the fact |
| `settings.update` | the settings to change |
| `control` | `op`, `args` |
| `actions.describe` | `name` |
| `actions.dispatch` | `name`, `data` |
| `events.publish` | `id`, `data` |

An `id` you register starts with your kit’s ID and a dot: `hello.say`. So does the one of `events.publish`.

[Events](https://hangarai.dev/docs/reference/events.md) come under their own name, without asking.
