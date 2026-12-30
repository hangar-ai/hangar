# OpenCode

[← Hangar](../../README.md) · [Guide](README.md)

Hangar runs [OpenCode](https://opencode.ai), the open-source coding agent that works with almost
any model provider, the way it runs Claude Code and Codex: in a real terminal you can take over
at any time, as an orchestrator, a worker or a pane of your own, with the board, the memory and
every Hangar tool. An orchestrator of any agent hands tasks to workers of any agent: OpenCode
workers under a Claude Code or Codex orchestrator, and the other way round. Either agent alone is
enough.

![A Hangar conversation with Leo, an OpenCode orchestrator: its model, its effort and its context use in the header, a generated image in the conversation, and the model and effort pickers under the message box.](../images/opencode/orchestrator-en.png)

OpenCode here is **OpenCode 2**. OpenCode 1 is another program (other commands, other
configuration): Hangar runs it as a plain terminal, without the integration described below.

## Install

When no agent is found, Hangar opens a **Set up your coding agents** sheet at start, with a card
per agent; the sheet can also be opened from the new-workspace dialog, from the command palette
(**Coding agents…**) and from the link at the bottom of Settings › Accounts (**Install or check
your coding agents**). Settings › Accounts also lists OpenCode when it is not installed, with
« OpenCode isn't installed on this computer » and the same **Install OpenCode** button: its output
shows in the card, and when the install ends Hangar looks at your `PATH` again and the card turns
into OpenCode's accounts, without reopening Settings. If it fails, the card shows what the
installer printed and **Try again**. **Install OpenCode** runs
OpenCode's official installer for your user alone, with no administrator password, and shows what
it prints:

- macOS and Linux: `curl -fsSL https://opencode.ai/v2/install | bash`

`npm install -g @opencode/cli` and `brew install anomalyco/tap/opencode-v2` work too (they show
on the card when `npm` or Homebrew is on the machine). On Windows OpenCode gives a program to
download and no command: Hangar downloads it from OpenCode's own address and puts it in
`.opencode\bin`, in your user folder. Hangar finds `opencode` on your `PATH`
and in the installer's folder, and never updates OpenCode itself.

Hangar needs **OpenCode 2.4.3 or newer**. With OpenCode 1 or an older 2.x, the card says which
version is needed, and the pane runs OpenCode's plain terminal ([troubleshooting](#troubleshooting)).
Homebrew's plain `opencode` formula and `npm install -g opencode-ai` are OpenCode 1.

## What an OpenCode pane is

For each OpenCode pane, Hangar starts an OpenCode server of the pane's own and types
`opencode --server …` into the pane: you get OpenCode's own terminal, unchanged, and Hangar is a
second client of the same session. That is **attached**, and it is what Hangar's mod does for
Claude Code: exact pane states, Hangar's messages delivered without typing (into an idle
session, or steering a running turn: OpenCode reads them before its next step), approvals and
questions held until you answer from the conversation, your phone or Discord (the first answer
wins, the terminal's included), live context use, and the session's id without searching for it.
The server ends with its pane. It costs memory, like any agent session: about 150 MB idle, more
after a few turns.

Hangar's own tools reach every OpenCode pane through the pane's server at each launch: there is
nothing to register in OpenCode.

When Hangar cannot attach (OpenCode 1, an OpenCode older than 2.4.3, a server that did not
start, or **Windows**, where OpenCode panes, native or WSL, always run on the plain terminal), the
pane runs plain `opencode` on **your own** OpenCode setup, and says why in its status. Then
Hangar works from what it sees: whether OpenCode is working is guessed from its output, Hangar's
messages are typed into it when it is idle, and there is no account, no briefing and no held
approvals. An orchestrator or worker role needs the attached mode, and says so when refused.

## Accounts

**Settings › Accounts** has an **OpenCode accounts** section.

![Settings, OpenCode accounts: two accounts, each with its providers: an API key with the money spent, a sign-in with its plan and its 5-hour, 7-day and monthly windows, a sign-in to renew, a provider limited until a time; a field to add an account; the switch « Change account by itself ».](../images/opencode/accounts-en.png)

**An OpenCode account in Hangar is separate from your own OpenCode.** It is a small OpenCode
data folder of Hangar's own (`~/.hangar/accounts/opencode/<id>/`), with its own logins and its own
conversations. Your own OpenCode, its logins and its sessions, stay as they are: Hangar never
runs on them. Your OpenCode configuration (`opencode.json`, your agents, commands, skills,
plugins and theme) still applies everywhere, since Hangar never copies or rewrites it.

- **One login per provider per account.** OpenCode keeps one active login per provider in a
  data folder. To use two logins of one provider, make two accounts: that is what lets two panes use
  both at the same time.
- **Add an account** by naming it. It has no provider yet.
- **Connect a provider** (in the account's row) lists the providers OpenCode offers, the ones you
  connected first, with a search. What a provider asks depends on the provider:
  - **API key**: paste it; it goes to the account's OpenCode, which keeps it. Hangar does not
    keep it, show it or send it anywhere else.
  - **Browser**: Hangar opens the provider's page and waits (OpenCode waits ten minutes). If the
    browser cannot reach this computer, paste the address it ended on.
  - **Device code**: Hangar shows a code to type on the provider's page, from any device.
  - **Command**: some providers read a key from a command; Hangar runs it and shows what it prints.
  - Providers that sign in through the environment (a variable Hangar was started with) show as
    connected without a step.
  Connecting a provider that already has a login on the account asks first: the new login
  replaces the old one.
- **Remove the login** with the × beside a provider. Panes of that account can no longer use that
  provider until it is connected again.
- **Make default** chooses the account a pane or workspace uses when it names none. With no
  default, an OpenCode pane that chooses none cannot start.
- **Import from my OpenCode** (the download icon) makes a new account from the OpenCode you
  already use. Your OpenCode is only read:
  - **API keys** are copied when you ask, and are listed first.
  - **Browser sign-ins are not copied**: two OpenCodes refreshing one sign-in can sign each other
    out. Make them again with **Connect a provider**.
  - **Conversations** from your workspaces' folders can be copied into the account too; yours stay
    where they are.
- The free models (OpenCode's own) need no login: an account with none can run them.

Choose an OpenCode account per workspace, folder or pane, as for the other agents: a workspace
keeps one account per agent, so an orchestrator can run on a Claude plan and its OpenCode workers
on another. An account's **Used by** line says which workspaces use it.

## Models and effort

OpenCode works with many providers, so the model is chosen in steps, from what the workspace's
account reaches:

![The model picker of an OpenCode pane: a search, the default « Auto (the orchestrator picks) », then OpenCode's models, each with a Free badge when it is free, its context size and its range of efforts.](../images/opencode/picker-en.png)

1. **The model**, grouped by provider, with its context size and, for a free one, a *Free* badge.
   Only models of providers connected to the account are listed. A model the account no longer
   reaches is flagged where it was chosen: it will not start until you pick another or connect its
   provider again.
2. **The effort**, the model's own variants (*low* to *max*, as far as the model has them). A
   level the model lacks runs as its nearest.

The picker is in the pane's menu and in the conversation's message box. **Orchestration…** of a
workspace has a model and an effort for the orchestrator, the workers and the reviewer; *Auto*
lets the orchestrator pick for each task, and a model typed there wins over its choice. A model
picked for an orchestrator applies the next time it starts. When the account cannot be asked, the
picker shows Hangar's own short list and says so.

## Orchestrator, workers and reviewer

- **New workspace.** *Starts with* offers every installed agent for the orchestrator;
  **More options** chooses the workers' agent. **Existing panes**: pin an OpenCode pane as
  orchestrator from its **…** menu. The orchestrator can start workers of any agent
  (`worker_spawn` takes `agent`).
- **Reviewer.** The delivery reviewer can be OpenCode: one `opencode run` on OpenCode's read-only
  `plan` agent, with editing and shell commands denied.
- **`delegate`** can hand a sub-task to OpenCode, as a session of a server of its own; what it
  asks you waits in **Needs you**, the conversation, Mobile and Discord.
- **Questions.** OpenCode's question tool, and the forms an MCP server asks, show as a card with
  typed fields (choices, numbers, text, yes/no), in the conversation, **Needs you**, Mobile and
  Discord. You can also decline.

![A question from an OpenCode orchestrator in the conversation: a card with its required fields (a choice, several choices, a number, a text), a Decline button and « Send the answers ».](../images/opencode/question-en.png)

Hangar and OpenCode agents work with every other agent: the same scenario (an orchestrator, three
tasks, three workers, a question to you, a dependency, deliveries checked, reviewed and landed)
was run for every pair of OpenCode with Claude Code and Codex, both ways, on OpenCode 2.4.3 with
its free models, and each passed all of its 19 steps
([the matrix](../native/agents-matrix.md)). Antigravity's pairs are in the same document.

## Permissions

The workspace's permission mode maps to OpenCode's own rules:

- **Accept edits** allows file edits without asking; OpenCode still asks for anything else
  (shell commands, folders outside the workspace's, tools) and the ask comes to you.
- **Bypass** starts OpenCode with `--auto`: it approves everything its rules do not deny.
- **There is no *Auto* mode for OpenCode**: OpenCode has no reviewer of its own to judge what is
  safe, so a workspace set to *Auto* runs its OpenCode panes as *Accept edits*.

Hangar's own tools are always allowed. **Always allow** on an OpenCode permission also allows
the same action from then on: the card lists what it will allow before you press it.
The workspace's other folders are allowed as extra roots.

## Limits and switching accounts

Each provider says its limits its own way, and Hangar shows what the provider says:

- **OpenCode Go** (OpenCode's subscription): its 5-hour, 7-day and monthly windows in percent,
  each with its reset time, in the account's row.
- **A key provider** has no window: its row shows what the account spent through it.
- **Any provider that refuses a turn for its limit** (rate limit, quota, ChatGPT's limit, the
  free models' daily allowance): the login shows **Limited until** the time the provider gives,
  in the account's row, the pane's header and the inspector. The next turn that works ends it.

With **Change account by itself** on, a new pane or workspace start passes over a limited
account (or one past its threshold) for the one with the most room **that is connected to the
launch's provider**; an account on the free models, with no login, counts. An agent
at work that its provider's limit stops goes on by itself on that account too. To change account
yourself, restart the pane on another one: its conversation goes
with it (below).

## Kits

A kit's parts reach OpenCode at each launch, in that launch's settings only: nothing is installed
in OpenCode and your configuration is never written.

| Part of a kit | OpenCode |
|---|---|
| MCP servers | yes, at each launch |
| Skills | yes, at each launch |
| Commands | yes, at each launch |
| Agents | yes, at each launch |
| Hooks | **no**, OpenCode does not load them |
| Output styles | **no** |

The MCP panel's *Custom* mode keeps your own OpenCode servers out except the ones you chose.
**Write the agent playbook** writes `CLAUDE.md`; OpenCode reads `AGENTS.md` first and `CLAUDE.md`
if there is none, and OpenCode orchestrators and workers get their role from Hangar at launch
either way.

## Sessions

OpenCode keeps its conversations in its data folder, not in files: Hangar reads them through the
account's own server, so they show in the session list, the conversation, the statistics (tokens
and cost, as OpenCode reports them) and Mobile without a pane running.

- **Resume** a session, **resume the folder's latest**, or **fork** one, from the session picker.
  Hangar knows each session's id from the start.
- **Another account.** A session resumed on another account is copied there (the conversation,
  as it was at its last settled message) and archived in the account it left. It is never moved
  in the middle of a turn, and if the copy fails the pane stays on its account and says why.
- **What does not follow: the undo history.** The file snapshots OpenCode's `/undo` and reverts
  restore stay with the account the session left. After a switch the conversation goes on, but
  you cannot undo back past it.
- **Names.** An OpenCode pane cannot be given a session name other sessions reach it by.

## Nodes

An OpenCode pane on a [node](../native/nodes.md) starts its server on the node, from the node's
OpenCode: install OpenCode 2 there too (a node without it says so). The node has OpenCode
accounts of its own, listed in **Settings › Accounts** under the node's name; a sign-in made from
your computer runs on the node, and your browser opens here. Its conversations, statistics and
answers from Mobile work as on your computer.

## What Hangar never does

- **It does not write your OpenCode configuration.** Hangar's tools, the kits and the permission
  mode reach OpenCode through the launch, never through your `opencode.json`.
- **It does not run on your own OpenCode data.** OpenCode's background service resumes every
  turn its data says is in progress, believing its owner is dead. A turn running in a Hangar pane
  on your own data would be run a second time the moment you opened `opencode` in a plain
  terminal. So Hangar uses data folders of its own, which have no such service. This is also why
  **Import from my OpenCode** copies and does not share.
- It does not make up session ids (OpenCode's free models refuse them), update OpenCode, or
  send a login's secret to anything but that account's OpenCode.

## What each agent can do

Hangar reads what an agent can do, never which agent it is. This table is written from OpenCode's
entry as it reads in the code (`opencode_row.rs` in `crates/hangar-core/src/agent/`, with the
definitions of `caps.rs`), not from the design; Claude Code's and Codex's are in
[Codex's page](codex.md#what-each-agent-can-do). When the entry changes, the table changes with it.

| Capability (`caps`) | OpenCode (attached) | Without a side channel |
|---|---|---|
| `turns`: working, waiting, done | reported, live | guessed from the output |
| `inject`: Hangar's messages | submitted when idle, steer a running turn | typed when idle; a running turn waits |
| `briefing`: role, state | session instructions, kept through a compaction | with the first message |
| `approvals`, `questions` | held until you answer, from anywhere | answered in OpenCode's own window |
| `transcript` | the account's data, asked of its server | none |
| `sessions` | resume, resume the last, fork; id reported | none |
| `usage.context` | live, from OpenCode | none |
| `usage.limits` | not part of this entry: Hangar records them per account and provider (above) | none |
| `mcp` | per launch, strict: a custom set leaves the others out | none |
| `extensions`: what a kit brings | MCP servers, skills, commands, agents; no hooks, no output styles | none |
| `accounts` | a data folder per account, one login per provider | none |
| `images` | generates images (where a connected provider has an image model); takes none in yet | none |
| `headless`: reviewer, `delegate` | one-shot (`opencode run`) and its server | none |
| `launch` | model, effort, extra folders, Hangar's tools allowed; no session name | model, effort |
| `permission_modes` | Accept edits, Bypass | none |
| `background_jobs` | no | none |

## Troubleshooting

If something does not work in an OpenCode pane,
[report it](https://github.com/hangar-ai/hangar/issues/new?template=opencode-bug.yml): the form
asks for Hangar's version, `opencode --version` (run in the same shell the pane uses), whether
the pane was attached or on the plain terminal, the provider and model, and your system. OpenCode ships several releases a week, so the version tells which
side moved.

- **« OpenCode 1 … Hangar runs it without its integration; install OpenCode 2 ».** The command
  Hangar found is OpenCode 1, or older than 2.4.3. Install OpenCode 2 (above) and check with `opencode --version`.
- **The server did not start.** The pane says it runs plain OpenCode and why. Restart the pane; if it
  persists, report it (below). Windows panes always run plain.
- **« This account no longer reaches {provider} ».** The provider was removed or never connected
  on the account the pane uses. Connect it in **Settings › Accounts**, or pick another model.
  A pane whose model's provider is not connected is refused at launch and its shell says why.
- **A provider shows « Sign in again ».** Its sign-in ran out or was revoked: press **Sign in**
  on its row.
- **« Free usage limit reached ».** OpenCode's free models have a daily allowance, counted by
  your internet address, not by account: a second account on the same connection shares it. The
  login shows **Limited until** the time OpenCode gives (hours, often). Connect a provider with a
  key, or subscribe to OpenCode Go, to go on now.
