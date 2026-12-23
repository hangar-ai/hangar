# Limits and errors

What Hangar allows, and the words it uses when you go past it.

Needs the V4 preview, Hangar 3.4.11 or later.

## Time

| What | Limit | Past it |
| --- | --- | --- |
| `activate`, up to `host.ready` | 30 s | The process is stopped: `Extension did not activate within 30 seconds` |
| A command called with `commands.execute` | 30 s | The caller gets `Command timed out` |
| An MCP tool | 90 s | The agent gets `MCP tool timed out` |
| Any call of the Node.js API | 120 s | It rejects with `<method> timed out` |
| `deactivate` | 0.5 s | The process is killed |
| The first list of tools of an agent | 3 s | It gets the tools without yours if your kit is not ready |

## Size and number

| What | Limit | Past it |
| --- | --- | --- |
| One line of the protocol | 4 MiB | Yours stops the extension. For an answer of Hangar: `Response exceeds 4 MiB` |
| Calls waiting for an answer, in the Node.js API | 64 | `Too many pending calls` |
| Of those, board, memory, settings, project and `control` | 32 | `Duplicate request or too many pending operations` |
| Commands being run through `commands.execute` | 128 | `Too many pending commands` |
| Messages you have not read yet | 128 | Events are dropped, and you get `events.lost`. Past that: `Extension is not keeping up with messages`, and it is stopped |
| The full ID of a command, a view or an event | 160 characters | `Invalid contribution ID` |
| The name of an MCP tool | 64 characters | `Tool names need 1–64 ASCII letters, digits, hyphens or underscores` |
| A memory’s title, content, tags | 200, 20,000, 10 | Refused with the limit |
| Lines of `panes.read` | 1,000 | Gives 1,000 |
| Panes in a project | 40, unless its settings say otherwise | `panes.create` is refused |

## Errors

Every method rejects with an `Error`. Its message is a sentence in English, made to be read by a person or an agent.

| Message | What to do |
| --- | --- |
| `Workspace is not active` | A native command, an action or `view.show` needs the kit’s project on screen. Do it from a command the person runs. |
| `No active window` | A native command needs a Hangar window with the focus. So does `window.notify` before Hangar 3.4.14: show the news in a view as well. |
| `Hangar has no setting named "<name>"` | `settings.update` got a name `settings.get()` does not give. Nothing was changed. From Hangar 3.4.14. |
| `A task needs a title` | `board.create` or `board.update` got an empty `title`. From Hangar 3.4.14. |
| `Duplicate command, replacement or shortcut` | Another kit of the project has it already, or you registered it twice. |
| `View <target> is already replaced` | Another kit replaces this native view. |
| `Tool <name> is already managed by <kit>` | Another kit adds, changes or hides this tool. |
| `Use modifyTool for <name>` | This is a tool of Hangar’s. |
| `A shortcut needs Ctrl, Command or Alt` | Shift alone is not enough. |
| `Only dock tabs can be revealed` | `view.show` is for `navigator`, `inspector` and `bottomDock`. |
| ``missing field `text` `` | A widget lacks a field it needs. |
| ``unknown variant `pink` `` | A field holds a word it does not know. The rest of the message lists those it does. |
| `Use the Kits page to grant access` | A kit cannot give rights to a kit. |
| `Pane control is turned off in HangarAI` | The person turned it off in **Settings › General › Agents**. |
| `Extension is stopping` | A call made while the kit stops. Nothing to do. |
| `Extension stopped` | A call that had no answer yet when the kit stopped. Nothing to do. |
