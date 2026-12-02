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

**Sign in** opens a pane running `agy acp --login`: it shows a Google link, you sign in in
your browser and paste the code back; the command ends by itself once you are signed in.
That works over SSH too, on a node. **Use an API key** opens a plain shell where you set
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
  and a reasoning effort, `low` to `max`; left empty, Antigravity picks its own.
- **Permissions.** The workspace's permission mode maps to Antigravity's own: *Accept edits*
  is `--mode accept-edits`; *Auto* is `--mode auto` (Antigravity runs it only with its
  terminal sandbox on a personal account, and falls back to its default mode otherwise);
  *Bypass* is `--dangerously-skip-permissions`.
- **The playbook** goes into `AGENTS.md`, which Antigravity reads.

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
