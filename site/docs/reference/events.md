# Events

`hangar.on(name, listener)` calls you with the data of the event. The guide: [Events](https://hangarai.dev/docs/guides/events.md).

Needs the V4 preview, Hangar 3.4.11 or later.

## All of them

| Event | Data | When |
| --- | --- | --- |
| `workspace.changed` | `{ active }` | Projects or settings changed, or another project came on screen. `active` is the ID of the one on screen, or `null`. |
| `board.changed` | `null` | The board of the project changed. Your own changes count. |
| `memory.changed` | `null` | A fact was written, changed or removed. |
| `agent.event` | `{ pane, event }` | An agent of the project did something. [The kinds](#agent.event). `pane` is the pane’s ID. |
| `delivery.changed` | `{ running, ended }` | The deliveries of workers moved. `running` counts them, `ended` is the task of the one that just ended, or `null`. |
| `theme.changed` | text | The new theme, by its ID. |
| `locale.changed` | text | The new language, such as `fr`. |
| `kits.changed` | `null` | A kit was added, updated or removed. |
| `events.lost` | number | How many events you missed. Read again what you follow. |
| `extension.<kit>.<name>` | what was published | A kit of the project called [`publish`](https://hangarai.dev/docs/reference/api.md#publish). |

`delivery.changed` and `memory.changed` come for all projects, not only yours. Read what concerns you.

## `agent.event`

`event.kind` says what happened. The other fields depend on it, and on the agent: read them as things that may be absent.

| `kind` | Fields | The agent |
| --- | --- | --- |
| `hello` | `sessionId`, `model`, `version` | started |
| `session` | `sessionId`, `source` | opened or took up a session |
| `turn` | `phase: 'start'` | began a turn |
| `turn` | `phase: 'end'`, `reason`, `durationMs`, `answer`, `error` | ended it. `reason` is `answer`, `aborted`, `refusal` or `error`. `answer` is the first line of what it said. |
| `tool` | `phase: 'start'`, `toolUseId`, `tool`, `input` | uses a tool |
| `tool` | `phase: 'end'`, `toolUseId` | is done with it |
| `permission` | `waiting`, `tool`, `input`, `toolUseId` | waits for a permission, or no longer does when `waiting` is `false` |
| `ask` | `phase`, `askId` | asks the person a question, then has its answer |
| `edit` | `file`, `name`, `overlap`, `overlapPane` | changed a file. `file` is its full path, `name` the agent’s pane, `overlapPane` another pane that changed it just before. |
| `usage` | `context`, `rateLimits`, `costUsd` | says what it used. `context` is `{ tokens, window, percent }`, a rate limit `{ kind, percentUsed, resetsAt }`. |
| `settings` | `model`, `mode`, `effort` | changed how it works |
| `retry` | `waiting`, `provider`, `said`, `retryAt`, `attempt` | waits for its provider before it tries again |
| `limit` | `type`, `message`, `provider`, `model`, `until` | reached a limit of its provider |
| `dropped` | `text`, `reason` | did not take a message it was sent |
| `end` | `reason` | ended its session |

Dates are milliseconds since 1970. A new version of Hangar can add kinds: skip those you do not know.
