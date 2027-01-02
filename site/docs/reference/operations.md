# Operations

An operation is what an agent’s tool does, run by your kit. `hangar.control(operation, args)` runs one and gives its answer.

Needs Hangar V4, 3.4.11 or later.

```js
await hangar.commands.register('restart', 'Dev · Restart the server', () =>
  hangar.control('pane_restart', { pane: 'server' }))
```

- An operation always acts on the kit’s project. Giving another `workspace` changes nothing.
- An argument marked `*` is required. `mcp.listTools()` gives the schema of each, under the same name.
- `request_id`, on those that create or send something, makes a call safe to repeat: the same ID gives back the first answer.
- The person can take the panes away from agents, in **Settings › General › Agents**. That holds for kits too: every operation, and `panes.*` with them, is then refused with `Pane control is turned off in HangarAI`.

> **Warning.** The operations that are paid in credits spend those of the person. Run them on a click, never by yourself.

## The operations

### Panes and projects

| Operation | Arguments | What it does |
| --- | --- | --- |
| `pane_list` | – | The panes of the project, and what each agent does. |
| `pane_create` | `agent` `name` `cwd` `prompt` `near` `focus` | Opens a pane, with an agent or a shell. |
| `pane_send` | `pane` `panes` `text` `submit` `keys` `when_idle` | Gives an agent a message, or types in a shell. `panes` sends to several, `when_idle` waits for the end of the turn. |
| `pane_read` | `pane`* `lines` | The last lines of a terminal. |
| `pane_focus` | `pane`* | Shows a pane to the person. |
| `pane_restart` | `pane`* `fresh` `agent` | Restarts a pane. `fresh` starts a new conversation, `agent` changes the agent. |
| `pane_close` | `pane`* | Closes a pane and what runs in it. |
| `workspace_list` | – | The projects open in Hangar. |
| `workspace_create` | `repo` `folder` `name` `parent` | Makes a project, from a repository or a plain folder. |

### Show something

| Operation | Arguments | What it does |
| --- | --- | --- |
| `preview_show` | `path`* `title` | Shows a file beside the terminals: an image, a video, a PDF, a page. |
| `preview_close` | `path` | Closes that file, or every one of them. |
| `model_show` | `path`* `title` | Shows a 3D model. |
| `model_snapshot` | `path` `angle` `width` `height` | Takes a picture of an open 3D model. |
| `model_close` | `path` | Closes a 3D model, or every one of them. |
| `kit_tab_list` | – | The tabs of the kits enabled on the project. |
| `kit_tab_open` | `kit`* `tab`* `params` `reveal` | Opens a [tab](https://hangarai.dev/docs/guides/tabs.md), with its params. |
| `kit_tab_close` | `kit`* `tab`* `params` | Closes a tab. |

### HangarAI’s services

| Operation | Arguments | What it does |
| --- | --- | --- |
| `image_generate` | `prompt`* `preset` `size` `count` `out` `approval` | Draws images from a prompt. Paid in credits. |
| `image_edit` | `path`* `prompt`* `out` `approval` | Changes an image as a prompt says. Paid in credits. |
| `share_publish` | `path`* `title` `approval` | Publishes a file at a link open for 30 days. Paid in credits. |
| `share_list` | – | The links of the account. |
| `share_delete` | `id`* | Ends a link. |
| `cloud_classes` | `any_region` | The Cloud machines a command can run on, with their price. |
| `cloud_suggest` | `task`* `gpu` `gpus` `vram_gb` `cpus` `ram_gb` `disk_gb` `vm` `kernel` `root` `minutes` `any_region` `data` `caches` `results` `image` `group` `priority` | The machine a piece of work needs. |
| `cloud_run` | `command` `class` `gpu` `gpus` `vram_gb` `cpus` `ram_gb` `disk_gb` `vm` `kernel` `root` `time_limit` `folder` `any_region` `data` `caches` `results` `image` `group` `priority` `wait` `run` `since` `stop` `approval` | Runs a command on a Cloud machine. Paid in credits. |
| `cloud_data` | `folder` | The project’s data kept on HangarAI’s storage. |

### Your machines

| Operation | Arguments | What it does |
| --- | --- | --- |
| `machine_list` | – | Your computers and servers a command can run on. Free. |
| `machine_run` | `command` `machine` `folder` `files` `wait` `run` `since` `stop` | Runs a command on one of them, or follows and stops a run already started. Free. |

## The others

The board and memory have [methods of their own](https://hangarai.dev/docs/reference/api.md#board), and their tools are not operations. Workers, deliveries and delegations belong to agents: a kit has no pane, so Hangar refuses them with a sentence that says why. `workspace_window` is refused in V4, which shows every project in one window: there is none to detach. The tabs of kits, `kit_tab_*`, can be used from Hangar 3.4.14.
