# Native commands, views and tools

What Hangar itself brings, by its ID. Your kit can run it, replace it, wrap it or hide it.

Needs Hangar V4, 3.4.11 or later.

An ID stays the same in every language. A title follows the person’s. Ask Hangar itself for what this very version has: `commands.list()`, `window.listNativeViews()` and `mcp.listTools()`.

## Commands

Run one with [`commands.executeNative`](https://hangarai.dev/docs/reference/api.md#commands.executenative), or replace it with [`replaces`](https://hangarai.dev/docs/guides/commands.md#replace-a-native-command).

| ID | Title |
| --- | --- |
| `panes.new` | New pane |
| `panes.split-right` | Split to the right |
| `panes.split-down` | Split downwards |
| `panes.close` | Close the focused pane |
| `panes.restart` | Restart the focused pane |
| `panes.next` | Next pane |
| `panes.previous` | Previous pane |
| `panes.zoom` | Fill the grid with the focused pane, or go back |
| `panes.broadcast` | Focus the broadcast field |
| `panes.sessions` | Pick the session to resume |
| `panes.saved-commands` | Saved commands |
| `panes.toggle-view` | Switch focused pane between terminal and chat |
| `panes.toggle-workspace-view` | Switch workspace between Chat and Panes |
| `panes.tidy` | Tidy the panes into an even grid |
| `term.copy` | Copy the selection |
| `term.paste` | Paste |
| `term.selectAll` | Select the whole buffer |
| `term.clear` | Clear the terminal |
| `term.find` | Search the terminal |
| `term.scrollTop` | Jump to the top of the scrollback |
| `term.scrollBottom` | Jump back to the prompt |
| `term.zoomIn` | Bigger text |
| `term.zoomOut` | Smaller text |
| `term.zoomReset` | Reset the text size |
| `nav.palette` | Open the command palette |
| `nav.new-workspace` | New workspace |
| `nav.next-need` | Go to the next agent that needs you |
| `nav.next-workspace` | Next workspace |
| `nav.previous-workspace` | Previous workspace |
| `nav.toggle-navigator` | Show or hide the navigator |
| `chat.send` | Chat: send the message |
| `chat.queue` | Chat: queue the message for the end of the turn |
| `chat.stop` | Chat: stop the turn |
| `chat.dictate` | Chat: start or stop dictation |
| `chat.attach` | Chat: attach files |
| `chat.focus` | Chat: focus the composer |
| `chat.jump` | Chat: jump to latest |
| `chat.details` | Chat: show or hide the tools’ details |
| `board.open` | Board |
| `board.create-task` | New task |
| `board.open-git` | Git |
| `board.open-orchestration` | Open the workspace's orchestration settings |
| `board.open-memory` | Memory |
| `board.open-night` | Night shift |
| `settings.open` | Settings |
| `settings.general` | General |
| `settings.appearance` | Appearance |
| `settings.shortcuts` | Shortcuts |
| `settings.accounts` | Accounts |
| `settings.sessions` | Sessions |
| `settings.mcp` | MCP servers |
| `settings.voice` | Voice |
| `settings.hangar-account` | HangarAI account |
| `settings.mobile` | Mobile |
| `settings.discord` | Discord |
| `settings.privacy` | Privacy |
| `settings.bug-report` | Report a bug |
| `cloud.builds` | Show HangarAI Cloud |
| `cloud.nodes` | Your computers |
| `cloud.kits` | Manage kits |
| `cloud.preview` | Preview a file… |
| `cloud.stats` | Usage statistics |
| `cloud.update` | Check for updates |
| `model3d.reset` | 3D: Reset camera |
| `model3d.wireframe` | 3D: Toggle wireframe |
| `model3d.grid` | 3D: Toggle grid |
| `model3d.bounds` | 3D: Toggle bounds |
| `model3d.lighting` | 3D: Cycle lighting |
| `model3d.save` | 3D: Save snapshot |
| `notetaker.start` | Notetaker: Record a meeting |
| `notetaker.stop` | Notetaker: Stop the meeting |
| `notetaker.pause` | Notetaker: Pause or resume the meeting |
| `notetaker.show` | Notetaker: Show meetings |

## Views

Take the place of one with [`window.replaceView`](https://hangarai.dev/docs/reference/api.md#window.replaceview).

| ID | Title | Slot |
| --- | --- | --- |
| `nav.sidebar` | Workspaces | `navigator` |
| `board.git` | Git | `inspector` |
| `board.tasks` | Board | `bottomDock` |
| `board.orchestration` | Orchestration | `bottomDock` |
| `board.memory` | Memory | `bottomDock` |
| `cloud.builds` | Cloud | `bottomDock` |
| `board.night` | Night shift | `bottomDock` |
| `cloud.stats` | Statistics | `bottomDock` |
| `notetaker.meetings` | Notetaker | `bottomDock` |
| `nav.status-leading` | Agents at work | `statusBarLeading` |
| `computers.driven-chip` | Driving this computer | `statusBarTrailing` |
| `nav.status-trailing` | Needs you | `statusBarTrailing` |
| `nav.title-leading` | Navigator | `titleBarLeading` |
| `notetaker.pill` | Notetaker | `titleBarTrailing` |
| `nav.title-trailing` | Workspace actions | `titleBarTrailing` |
| `cloud.update.pill` | Update | `titleBarTrailing` |
| `panes.canvas` | Panes | `canvas` |

## Tools

Change one with [`mcp.modifyTool`](https://hangarai.dev/docs/reference/api.md#mcp.modifytool), or hide it with [`mcp.hideTool`](https://hangarai.dev/docs/reference/api.md#mcp.hidetool). `mcp.listTools()` gives the full description and the schema of each.

### Board

| Tool | What it does |
| --- | --- |
| `board_list_tasks` | The tasks, in short, the last changed first. |
| `board_get_task` | One task in full, with its comments. |
| `board_next_task` | The most urgent task nobody has taken and that waits for nothing. |
| `board_claim_task` | Takes a task and moves it to Doing. |
| `board_create_task` | Adds a task. |
| `board_update_task` | Changes a task, moves it, or gives it back. |
| `board_comment_task` | Adds a comment to a task. |
| `board_delete_task` | Removes a task for good. |
| `board_block_task` | Puts a task on hold for something outside the board. |
| `board_unblock_task` | Lifts that hold. |
| `board_report_progress` | Says how far along a task is, with a note. |

### Memory

| Tool | What it does |
| --- | --- |
| `memory_search` | Searches the facts of this project and the global ones. |
| `memory_list` | Their titles and tags, without the content. |
| `memory_read` | One fact in full. |
| `memory_write` | Keeps a fact. |
| `memory_update` | Corrects a fact. |
| `memory_delete` | Removes a fact for good. |

### Panes and projects

| Tool | What it does |
| --- | --- |
| `pane_list` | The panes of the project, and what each agent does. |
| `pane_create` | Opens a pane, with an agent or a shell. |
| `pane_send` | Gives an agent a message, or types in a shell. `panes` sends to several, `when_idle` waits for the end of the turn. |
| `pane_read` | The last lines of a terminal. |
| `pane_focus` | Shows a pane to the person. |
| `pane_restart` | Restarts a pane. `fresh` starts a new conversation, `agent` changes the agent. |
| `pane_close` | Closes a pane and what runs in it. |
| `workspace_list` | The projects open in Hangar. |
| `workspace_window` | Moves the project to a window of its own, or back. Hangar v3 only. |
| `workspace_create` | Makes a project, from a repository or a plain folder. |

### Show something

| Tool | What it does |
| --- | --- |
| `preview_show` | Shows a file beside the terminals: an image, a video, a PDF, a page. |
| `preview_close` | Closes that file, or every one of them. |
| `model_show` | Shows a 3D model. |
| `model_snapshot` | Takes a picture of an open 3D model. |
| `model_close` | Closes a 3D model, or every one of them. |
| `kit_tab_list` | The tabs of the kits enabled on the project. |
| `kit_tab_open` | Opens a [tab](https://hangarai.dev/docs/guides/tabs.md), with its params. |
| `kit_tab_close` | Closes a tab. |

### HangarAI’s services

| Tool | What it does |
| --- | --- |
| `image_generate` | Draws images from a prompt. Paid in credits. |
| `image_edit` | Changes an image as a prompt says. Paid in credits. |
| `share_publish` | Publishes a file at a link open for 30 days. Paid in credits. |
| `share_list` | The links of the account. |
| `share_delete` | Ends a link. |
| `cloud_classes` | The Cloud machines a command can run on, with their price. |
| `cloud_suggest` | The machine a piece of work needs. |
| `cloud_run` | Runs a command on a Cloud machine. Paid in credits. |
| `cloud_data` | The project’s data kept on HangarAI’s storage. |
| `phone_share` | Shows a file on the person’s phone. |

### Your machines

| Tool | What it does |
| --- | --- |
| `machine_list` | Your computers and servers a command can run on. Free. |
| `machine_run` | Runs a command on one of them, or follows and stops a run already started. Free. |

### Between agents

| Tool | What it does |
| --- | --- |
| `worker_spawn` | Starts a worker on a task of the board. |
| `worker_list` | The workers of the project. |
| `worker_send` | Sends a message to a task’s worker. |
| `worker_stop` | Stops a worker. |
| `task_ask` | A worker asks a question that holds up its task. |
| `task_reply` | Answers that question. |
| `delivery_submit` | A worker hands in its work. |
| `check_run` | Runs the project’s check on a worker’s folder, before it hands in its work. |
| `delivery_check` | Reads the check of a delivery, stops it, or runs it again. |
| `delivery_status` | Where the deliveries stand. |
| `delivery_approve` | Passes on the person’s go for a delivery. |
| `workspace_set_check` | Sets the command every delivery has to pass. |
| `delegate` | Hands a sub-task to an agent without a terminal. |
| `delegation_status` | Where a sub-task stands. |
| `delegation_list` | The sub-tasks of the project. |
| `delegation_cancel` | Stops a sub-task. |
| `project_list` | Every project, for the project manager’s agent. |
| `project_status` | One project in detail. |
| `project_send` | Passes an instruction on to a project. |
| `report_issue` | Records a problem with the task or the environment. |
| `list_issues` | The problems reported in the project. |
