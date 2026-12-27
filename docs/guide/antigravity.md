# Antigravity (beta)

[← Hangar](../../README.md) · [Guide](README.md)

Hangar runs [Antigravity CLI](https://antigravity.google/docs/cli/) (`agy`), Google's coding
agent, the way it runs Claude Code and Codex: in a real terminal you can take over at any
time, as an orchestrator, a worker or a pane of your own, with the board, the memory and
every Hangar tool. An orchestrator of any agent hands tasks to workers of any agent:
Antigravity workers under a Claude Code orchestrator, Codex workers under an Antigravity one.

> [!NOTE]
> Antigravity support is **beta**. Antigravity CLI is closed source, ships about a release a
> day and publishes no schema for what Hangar reads (its hooks' input, its transcript, its
> dialogs). Hangar was written against Google's documentation and a recorded run of
> `agy` 1.5.21, so what a newer release changes may break here. If something does not work
> in an Antigravity pane, please
> [report it](https://github.com/hangar-ai/hangar/issues/new?template=antigravity-bug.yml):
> the form asks for `agy --version`, whether the pane was connected, and Hangar's log.

## Install and sign in

![The « Set up your coding agents » sheet: Claude Code, Codex and Antigravity CLI, each with its state; Antigravity's card, labelled beta, offers Google's installer, signing in with Google or an API key, and « Connect HangarAI to Antigravity ».](../images/antigravity/setup-card.png)

The **Set up your coding agents** sheet has a card for Antigravity CLI, labelled beta. It
opens at start when no agent is found, and from the new-workspace dialog otherwise; the command
palette (**Coding agents…**) and the link at the bottom of Settings › Accounts (**Install or
check your coding agents**) open it on purpose. Settings › Accounts also shows Antigravity CLI
when it is not installed, with the same install buttons and the same output as the sheet.

- **Install with Google's script** runs Google's own installer for your user alone, with no
  administrator password, and shows what it prints:
  - macOS and Linux: `curl -fsSL https://antigravity.google/cli/install.sh | bash`
  - Windows, in PowerShell: `irm https://antigravity.google/cli/install.ps1 | iex`
- **Install with Homebrew** (`brew install --cask antigravity-cli`) and **Install with
  winget** (`winget install --exact --id Google.AntigravityCLI`) show when the manager is on
  the machine.

Hangar finds `agy` on your `PATH` and in the installers' folders (`~/.local/bin`,
`%LOCALAPPDATA%\agy\bin`). Antigravity updates itself (every 15 minutes, or `brew upgrade
--cask` under Homebrew): Hangar never updates it and never turns that off.

**Sign in** opens Google's page in your browser, and Antigravity is signed in when you come
back: no code to type (Antigravity CLI 1.6). With an older one, for another account than your
main one, or when Google gives you a choice of plans, it is `agy acp --login`: a Google link, and
a code to paste back. That works over SSH too, on a node. **Use an API key** opens a plain shell where you set
`GEMINI_API_KEY` yourself, with `"modelProvider": "gemini"` in Antigravity's
`settings.json`: Hangar never sees the key.

## Connect HangarAI to Antigravity

Antigravity loads hooks and MCP servers from its own configuration only, never for one
launch. So Hangar's side channel and its tools reach Antigravity as a plugin, which
Antigravity installs with its own command when you ask: **Connect HangarAI to Antigravity**,
on the setup card or in **Settings › General** (under Sessions).

- **Connect** runs `agy plugin install` on a folder Hangar builds,
  `~/.hangar/antigravity-plugin/`. The plugin is named `hangar`; you see it in Antigravity's
  `/plugin` and in `agy plugin list`. **Disconnect** runs `agy plugin uninstall hangar`.
  Hangar never writes under `~/.gemini/` itself.
- It holds hooks (`SessionStart`, `PreInvocation`, `PreToolUse`, `Stop`) that run
  `hangar-ai --agent-hook antigravity`, and Hangar's MCP server (`hangar-ai --mcp
  --pane-only`), which Antigravity names `hangar_tools`.
- **Outside Hangar it does nothing.** An `agy` run in another terminal has no Hangar pane to
  report to: each hook answers at once and the server lists no tools.
- When Hangar moves (an update, a portable copy), it installs the plugin again with the new
  path, and only when you connected it.

Connected, a pane is **connected**: its turns are reported by the hooks and by Antigravity's
own terminal status (OSC 7501), Hangar's messages reach a running turn, the role and the
workspace's state come at the session's start, and Hangar's tools are there, so the pane can
be an orchestrator or a worker.

Not connected (or **Connect** off), the pane runs Antigravity's plain terminal UI, as in any
terminal:

- whether it is working is read from OSC 7501 and the screen;
- Hangar's messages are typed into it when it is idle; a running turn is not reached;
- Hangar's tools are not there, so it cannot be an orchestrator or a worker: Hangar refuses
  the role and says « Connect HangarAI to Antigravity », with the button.

Before it starts an Antigravity worker, Hangar asks `agy plugin list` whether the plugin is
there. When that question itself fails, the worker is refused with what `agy` said, rather
than started without Hangar's tools: try again, and if it keeps failing, look at
**Settings › Sessions**.

**Settings › General › OSC 7501 status**, on by default, is how Antigravity reports what it
is doing (working, waiting, done). Turn it off only for a terminal reported broken: the
pane's state is then read from the screen.

Hangar connects to Antigravity CLI 1.5.6 and later. An older release, or one listed as
broken, runs on the plain terminal with a notice naming the version needed. Both values are
updated without a Hangar release when Google ships something that needs it.

## Antigravity in the grid and the conversation

![A workspace's « Terminals » layout: an Antigravity CLI pane beside a Claude Code pane and a Codex pane, each with its header and state.](../images/antigravity/grid.png)

An Antigravity pane is a pane like the others: its header says whether it works, waits for
you or is done, its context gauge and its plan's limits are in its status, Shift+Enter
starts a new line (Antigravity's Ctrl+J).

![The conversation tile on an Antigravity orchestrator: the person's request, its tool calls folded, the board task it created and the Antigravity worker it started, then its report once the worker's delivery landed.](../images/antigravity/chat.png)

The conversation tile reads an Antigravity session from its transcript, as it reads Claude
Code's and Codex's: messages, tool calls with their results, the files it wrote, a
compaction's summary. A session can be resumed (`--conversation <id>`), from any of your
Antigravity accounts.

## Approvals and questions

![Hangar Mobile showing an Antigravity pane waiting for a permission, « Run this command? », with Allow and Deny.](../images/antigravity/mobile-permission.png)

When an Antigravity pane asks you something, a command to run, a file to write, an MCP tool
to call or a question, it shows in **Needs you**, the conversation, Hangar Mobile and Discord.
Antigravity has no way for a second client to hold the dialog, so Hangar answers it **by
typing the dialog's keys**, after checking on screen that the dialog is the one you
answered. The first answer wins, the terminal's included. If the dialog on screen is not
what Hangar expects (a release that changed it), nothing is typed, and the answer is
« answer at the PC ».

## Orchestrator, workers and reviewer

- **New workspace.** *Starts with* offers Antigravity for the orchestrator, and **More
  options › Workers' agent** for the workers. In a workspace's **Orchestration…**, choosing
  Antigravity while « Connect » is off says that it would have none of HangarAI's tools, with
  the switch beside it; a pane is refused the role until it is on.
- **Existing panes.** Pin an Antigravity pane as orchestrator from its **…** menu. Any
  orchestrator can start Antigravity workers (`worker_spawn` takes `agent: "antigravity"`).
- **Reviewer.** With Antigravity as the reviewer in **Settings › General › Default agents**,
  a delivery is read by `agy -p` in the temporary worktree, able to read and nothing else.
  `agy -p` loads the hooks and MCP servers a branch carries under `.agents/` without asking,
  as Claude Code's reviewer loads a branch's project settings: the review's risk line says so.
- **Models.** **Orchestration…** of a workspace has an Antigravity model for the
  orchestrator, the workers and the reviewer, each a model `agy models` lists (`gemini-…`),
  and a reasoning effort, `low` to `max`; left empty, Antigravity picks its own. An
  orchestrator picks a worker's per task, as [below](#models-and-efforts).
- **Permissions.** The workspace's permission mode maps to Antigravity's own: *Accept edits*
  is `--mode accept-edits`; *Auto* is `--mode auto` (Antigravity runs it only with its
  terminal sandbox on a personal account, and falls back to its default mode otherwise);
  *Bypass* (« Allow everything ») is `--dangerously-skip-permissions`; with none chosen,
  `agy` runs in the mode you set up for it, which asks. Only you change it, in the
  workspace's **Orchestration…** sheet under **Permissions**, and a worker keeps the mode
  it started with until it starts again. The orchestrator is told the mode of each worker,
  with its flag: in `worker_spawn`'s answer (`permission: {mode: "bypass", flag:
  "--dangerously-skip-permissions"}`, or `{mode: "ask"}`), in `worker_list` and in its
  briefing (« Permissions: your workers run in … »), with where you change it. A task that
  asks for Bypass while the workspace is not in it gets a line in the answer that says so,
  for the orchestrator to tell you.
- **Hangar's tools.** `agy` names a plugin's MCP server `<plugin>_<server>`, so Hangar's
  tools are those of the server `hangar_tools`: the model calls `call_mcp_tool
  {ServerName: "hangar_tools", ToolName: "board_comment_task", Arguments: {…}}` after
  reading the tool's schema in `mcp/hangar_tools/<tool>.json` of Antigravity's data
  folder, or `mcp_hangar_tools_<tool>` where its tool list shows them so. An Antigravity
  worker's brief says exactly that, before its task, and to use these tools rather than
  look for a `hangar` command (a first worker probed its shell for one).
- **The playbook** goes into `AGENTS.md`, which Antigravity reads.

### Models and efforts

`agy models` lists ids that carry their effort: `gemini-4-neon-high`, `gemini-4-neon-xhigh`,
`claude-sonnet-5-5-low`… Hangar reads that list for each Antigravity account (on its own
`--app_data_dir`) and groups it by base: `gemini-4-neon` taking high, xhigh, medium and
low. The orchestrator's briefing has an Antigravity line in its **Models**, one base each
with its efforts (« gemini-4-neon (Gemini 4 Neon, default, efforts high, xhigh, medium,
low) », « gemini-pro-orchestrator-neon (Orchestrator (Neon), no effort) »).

What `agy` 1.5.22 does with them, read in its transcripts:

| Launch | Runs |
|---|---|
| `--model gemini-4-neon --effort low` | `gemini-4-neon-low` |
| `--model gemini-4-neon` | its first variant listed: `gemini-4-neon-high` (Carbon: `-medium`) |
| no `--model` | the account's first model listed, at that effort |
| `--model gemini-4-neon-high --effort high` | `gemini-4-neon-high` |
| `--model gemini-4-neon-high --effort low` | refused: « conflicts with --effort=low » |
| `--model gemini-pro-orchestrator-neon --effort high` | refused: « --effort is not supported » |
| `--model claude-sonnet-5-5 --effort xhigh` | refused: « has no "xhigh" effort » |

So the rule is one: **Hangar starts a worker on the base and its effort**, `agy --model
<base> --effort <level>`. `worker_spawn` takes either the base with `effort`
(`gemini-4-neon`, `high`), or a full id alone (`gemini-4-neon-xhigh`), read as that base
at that effort; a full id with another `effort` beside it is refused, as `agy` refuses it.
An effort a model does not take runs on the highest it takes below it, and a model listed
with no effort starts with none. `worker_spawn`'s answer and `worker_list` give the id the
worker runs (`gemini-4-neon-xhigh`); with no model named, the account's default at its
effort. Any Antigravity pane gets the same line: a full id beside another effort is
started as its base at that effort.

A whole run of it, on a node with a signed-in `agy`: an Antigravity orchestrator puts a task
on the board, starts an Antigravity worker with `worker_spawn`, and ends its turn; the
worker writes the code and its tests, comments, delivers with `delivery_submit`, and the
delivery lands once the workspace's check passes. The log of that run, each agent's tool
calls minute by minute, is [e2e-run.md](../images/antigravity/e2e-run.md).

## Delegate

`delegate` with `agent: "antigravity"` hands a sub-task to an `agy acp` of its own, Hangar
its only client: one session in the caller's folder or a worktree of its own, with Hangar's
MCP server for that child alone. What it asks, a permission or a form, is **held** for you
in **Needs you**, the conversation, Mobile and Discord, as a Claude Code or Codex child's is;
its last message, the files it changed and its branch come back to the caller.

## Several accounts

![The sheet that opens before a second Antigravity account: what Hangar does with options Google does not document, Google's terms quoted, « I understand ».](../images/antigravity/accounts-warning.png)

**Settings › Accounts** has a section for Antigravity. Your main account is your own
Antigravity (`~/.gemini/antigravity-cli`), which Hangar only reads. Each account you add is a
data folder of Hangar's, `~/.hangar/accounts/antigravity/<id>/`, given to `agy` on its
command line, with its login kept in that folder: a pane runs `agy acp … --login` on it, and
you sign in as above. It shares your main account's conversations, transcripts and skills,
so a conversation started on one account resumes on another; its `settings.json` is copied
from your main one before each launch, so settings are changed on the main account.
Plugins, MCP servers, hooks and rules (`~/.gemini/config/`) are the same for every account.

Under each account: who it is (its e-mail and plan) and what is left of its quota, with the
reset time, as its panes report them. With **switching** on, a pane or a worker whose
account is past its threshold starts on the Antigravity account with the most room, as
Claude Code's and Codex's do.

**The warning comes first.** Adding a second Antigravity account, or turning switching on,
opens a sheet that says plainly what this rests on, before anything is created:

- Hangar does it with options Google does not document (`--app_data_dir`, the login kept in
  a file of the account's folder), which a release of Antigravity may change;
- Google's terms forbid sharing, pooling or reselling entitlements across several users,
  and say nothing of one person using several of their own accounts; the sheet quotes the
  terms and links [Google's FAQ](https://antigravity.google/docs/faq);
- Google may suspend Antigravity access if it judges a use abusive (with an appeal);
- each account you add must be your own. Hangar never reads or moves a login.

You tick **I understand** to go on. The sheet comes back if its text changes (when Google's
terms do). If a release of Antigravity refuses an account's folder, the page says so and
keeps one account.

## What each agent can do

Hangar reads what an agent can do, never which agent it is: each feature asks for a
capability, and degrades to the plain terminal's level when the side channel is missing.
This table is written by hand from the code: the `ANTIGRAVITY` row of `AgentInfo` in
`crates/hangar-core/src/agent/antigravity_row.rs` (Claude Code's and Codex's are in
`crates/hangar-core/src/agent.rs`), the levels of `crates/hangar-core/src/agent/caps.rs`,
and, for the last column, `live_caps` in `crates/hangar-engine/src/live.rs`. When they
change, it changes with them. Claude Code's and Codex's columns are in the
[Codex guide](codex.md#what-each-agent-can-do).

| Capability (`caps`) | Antigravity (connected) | Antigravity, plain terminal |
|---|---|---|
| `turns`: working, waiting, done | reported, by the hooks and OSC 7501 | read from OSC 7501 and the screen |
| `inject`: Hangar's messages | typed when idle, on an empty prompt; added to a running turn at its next model call | typed when idle; a running turn waits |
| `submits_commands`: your `/commands` sent from Hangar | typed into its prompt as yours | the same |
| `briefing.role`: orchestrator, worker | injected at the session's start | none: no role without the plugin |
| `briefing.state`: board, plan, latest events | injected at the session's start | with the first message |
| `approvals`, `questions` | keys typed into the dialog, checked on screen | the same |
| `transcript` | `brain/<id>/.system_generated/logs/transcript.jsonl` | the same |
| `sessions` | resume, resume the last; id reported; no fork | id found in its history |
| `usage.context` | reported, live (its status line) | from the transcript |
| `usage.limits` | reported, with reset times (its status line) | unknown |
| `mcp` | installed once, in the Hangar plugin; no custom set | none |
| `extensions`: what a kit brings | MCP servers, skills, hooks, commands, agents, once the kit is added to Antigravity; no output styles | the same |
| `accounts` | a data folder per account (`--app_data_dir`) | the same |
| `images` | none | none |
| `headless`: reviewer, `delegate` | one-shot (`agy -p`) and ACP (`agy acp`) | the same |
| `launch` | model, reasoning effort, extra folders (`--add-dir`), Hangar's own tools allowed; no session name | the same |
| `permission_modes` | Accept edits, Auto, Bypass (mapped as above) | the same |
| `background_jobs`: commands that outlive a turn | not reported | the same |

## What Antigravity cannot do in Hangar

- **Approvals and questions are answered by keys, not held.** The hook that sees a tool
  call runs before Antigravity's own policy, so it cannot tell which calls will ask; holding
  one would mean holding them all. Hangar types the dialog's keys, checked on screen; a
  dialog that changes shape in a release falls back to « answer at the PC ».
- **A message to an idle session is typed.** No hook can wake an idle session: Hangar types
  the message on an empty prompt, and keeps it queued while you have a draft there.
- **No custom MCP set.** Antigravity has no switch to keep its own MCP servers out of a
  launch: in a workspace whose MCP mode is « custom », the servers set in Antigravity still
  reach its panes (the MCP panel says so on an Antigravity pane). What is chosen there
  reaches them only as plugins.
- **Kits and Hangar itself reach it only through installed plugins**, for every Antigravity
  session on the machine, until you remove them.
- **No session name, no fork at launch, no image generation, no images in.**
- **Several accounts rest on undocumented options**, and come with Google's terms (above).
- **Every release can move what the docs do not promise.** Hangar's version gate, its list
  of broken releases, the dialogs' phrases it checks the screen against and the flags'
  spellings are updated without a Hangar release, and a weekly check runs the newest `agy`
  against what Hangar relies on. Until its users confirm it, the support stays beta.

## Known limits

- **Esc in the middle of a turn** sends no hook: the turn is closed by OSC 7501 or the
  screen, a moment later.
- **A resumed conversation** gets no `SessionStart` from Antigravity: Hangar learns its id
  at its first turn instead, and its role is the one the conversation was started with.
- **Resizing the window** may clear the scrollback of Antigravity's inline UI, as it does in
  any terminal.
- **Hangar Mobile** opens an Antigravity pane on its screen, where a permission is answered
  with Allow or Deny; the conversation on the phone is Claude Code's alone for now.
- **Windows.** Antigravity's Auto mode needs Windows 11 24H2 or later; on an older Windows,
  *Auto* runs in Antigravity's default mode.
