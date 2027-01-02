# Orchestration and the project manager

[← Hangar](../../README.md) · [Guide](README.md)

## Orchestrator mode

A new workspace starts with one agent pane that is its orchestrator, Claude Code or Codex
(beta): the create dialog's *Starts with* offers the agents installed, Claude Code by default
when both are, and **More options** offers other setups. In an existing workspace, pin a
Claude Code or Codex pane as its orchestrator. It plans the work on the board and starts
workers to carry it out. You follow everything from one window.

**How it works**

1. **Plan.** The orchestrator breaks the goal into board tasks. Each task lists its
   dependencies and the files it owns. When a task is created, HangarAI reads its title and
   description and leaves it a comment with the files it should own, found in the code: the
   files and folders it names, the files that define the names it mentions, the file that
   registers a new one. The owns stay as the orchestrator wrote them; the comment is a
   suggestion.
2. **Start workers.** `worker_spawn` gives a task to a new agent pane: the workspace's
   worker agent (the orchestrator's, unless you chose another), or the one the orchestrator
   asks for, so a team can mix Claude Code and Codex. The worker runs in its own git
   worktree, on a new branch from the target branch, with a block of 20 ports for its dev
   servers and tests.
   There is no limit on how many workers run at once, or on how many times a task is
   tried: the orchestrator decides, and hands a task back to you when it needs you.
   Names are unique across your projects: when the orchestrator gives a name another agent
   already has, the worker takes the next free first name and the orchestrator is told. A
   name you chose yourself is not changed: the orchestrator asks you.
   HangarAI still refuses, whatever the prompt says, a task whose files overlap a task
   already in progress.
   - **Shared files.** A file that every task adds to, a registry or a dictionary, can be
     listed in `.hangar/shared` (one pattern a line, kept beside the board): tasks may
     add lines to it at the same time, and only a line removed there is pointed out to the
     reviewer. HangarAI suggests such files from the repository's history.
   - **Mechanical fixes.** A worker may make a one-line mechanical fix outside its files,
     such as a new field in a struct literal its change requires; it lists it, and the
     reviewer checks that it is only that.
   - **No waiting on a dependency.** A task whose dependencies are delivered but not landed
     yet starts at once: its worktree is made from the target branch with their branches
     merged in. When they land, HangarAI merges the target branch into the task's and tells
     its worker, which cannot deliver before them. The orchestrator hears at once when a
     task can start.
   - **Panes.** A workspace holds 40 panes by default, its terminals and views together,
     and up to 100 under **Panes per workspace** in its orchestration settings. Past 16, a
     new pane also needs 1.5 GB of free memory and processors that are not saturated.
     In V4, the orchestrator stays on the left when its grid reaches nine workers.
     The right side shows up to six workers per page, depending on the window size.
     Use **Workers** to jump to a name or task, or the bell to visit workers waiting
     for you. **Show all** brings back the full grid for rearranging panes.
     A worker can finish its turn while Hangar checks its changes. Its header and
     the worker picker show **Delivering** until the delivery ends. The bar counts
     deliveries across all pages when space allows.
   - **Model and effort.** The orchestrator picks a model and an effort for each worker
     (`worker_spawn {model?, effort?}`): Haiku for mechanical, well-specified edits (i18n
     keys, renames, a one-line fix with a clear test), Sonnet for routine features, tests,
     docs and small UI changes, Opus for design, servers, security, concurrency, changes
     across several parts, the hardest work and a task a previous attempt got wrong, Fable
     only when you ask for it, and then at effort high at most. On Opus 5.6 the effort starts
     at medium, low for work checked at a glance, high for security, concurrency, money, data
     migrations or changes across packages. On other models it is high by default, xhigh for
     hard or risky work, medium or low for trivial edits. A retry goes up a level. A task can
     carry a suggestion (`board_create_task {model?, effort?}`), used when the orchestrator
     names none; with nothing chosen, a worker runs Sonnet (on Codex or Antigravity, the
     agent's own model), at medium when that model is Opus 5.6 and at high otherwise. An
     effort its model does not take runs as the one below. An Antigravity worker takes a
     model of the Antigravity line of the orchestrator's **Models**, read from its
     account's `agy models`: a base (`gemini-4-neon`) with an effort, or a full id that
     names its effort (`gemini-4-neon-xhigh`), which is that base at that effort; HangarAI
     always starts `agy --model <base> --effort <level>` and the answer says the id it runs
     ([Antigravity guide](antigravity.md#models-and-efforts)). A model or an effort the
     worker's agent does not take is refused with the list, rather than starting a pane
     that would stop on it. What
     a worker runs shows as « Sonnet · high » beside its header's Worker badge, on its
     task's card (the task's suggestion before a worker takes it), in `worker_list` and in
     the Agents tile. `worker_spawn`'s answer, `worker_list` and the orchestrator's briefing
     name the model each worker really runs (Antigravity's at its level,
     `gemini-4-neon-high`).
   - **Permissions.** Every worker runs in the workspace's permission mode, which only you
     change, in its **Orchestration…** sheet under **Permissions** (« Allow everything » is
     bypass). `worker_spawn`'s answer, `worker_list` and the orchestrator's briefing say it
     for each worker: « ask » (the agent's own mode, which stops at each permission), or
     « accept-edits », « auto », « bypass », with the flag its agent is started with
     (`agy --dangerously-skip-permissions` for Antigravity in bypass). When a task asks for
     Bypass and the workspace is not in it, the answer says so: the orchestrator tells you,
     and starts the worker again once you switched it, since a worker keeps the mode it
     started with.
   - **Hangar's tools in Antigravity.** An Antigravity worker's brief opens with how `agy`
     names Hangar's tools, `call_mcp_tool` on the server `hangar_tools` (or
     `mcp_hangar_tools_<tool>`), and tells it to use them rather than look for a `hangar`
     command.
     In the orchestration settings, under « What the agents do », **Model** and **Effort** are
     *Auto (the orchestrator picks)* by default. A model or a level chosen there is fixed
     for every worker of the workspace and wins over the orchestrator's choice, which its
     briefing says, so it does not try. A workspace that had a workers' model other than
     Sonnet before keeps it, fixed; one on Sonnet, the old default, is on Auto.
   - **Lean workers.** A Claude Code worker starts without four tools it never uses
     (Workflow, ReportFindings, ListAgents, SendFeedback), waits for its long builds and
     checks to end instead of polling them, and the board answers its writes with a short
     receipt rather than the whole task: fewer tokens on every request, nothing lost
     (`board_get_task` reads a task whole).
   - **Hangar runs the checks for its workers.** A worker asks for a check (`check_run`)
     and goes on, or ends its turn: Hangar runs it in the worker's own folder and tells it
     the end in a message, with what failed and where the whole output is. What passed
     already on the same files is not run again, and the worker is told when it passed. When
     the worker asks again after an edit, the outdated run is stopped, with everything it
     started. You see it where the worker is: "Tests · 1 min 12" in its pane's header and
     under its conversation, then the result, or "checked 4 min ago" when nothing had changed.
     It runs only your workspace's check command and the narrower ones declared beside it
     (one package, one test): the orchestrator declares them with `workspace_set_check`,
     and a worker gives names, never a command.
   - **A worker is there from your click.** Its row comes at once, « Preparing its folder… »,
     then the command that sets its folder up and since when. That command has no time
     limit either. If the start fails, the row goes and HangarAI says why.
   - **Messages arrive whole.** What an agent writes to another one reaches it in full,
     whatever its length; only the record kept beside the board is shortened.
   - **How many workers help.** When today's checks took so much longer side by side that
     one more worker gets nothing checked sooner, or when a new worktree's first check
     takes much longer than the next ones, the orchestrator reads it in its briefing.
     Hangar limits nothing: the orchestrator decides.
3. **Deliver.** A worker hands in its branch with `delivery_submit`. A delivery goes
   through three steps:
   - the branch is merged in a temporary worktree and lands on the target branch. Only a
     risky change is read first, by a separate reviewer agent with a fresh context and
     read-only tools (`claude -p`, or `codex exec` in a read-only sandbox);
   - the workspace's check command (`pnpm test`, `cargo test`…) runs right after, on what
     landed, if you set one;
   - a red check takes the merge back out and sends its output to the worker.

   With **Accept by itself** off, the order is the other one: each delivery is checked and
   reviewed first, then waits for your go.

   A check that Hangar ran for the worker and that passed on exactly what lands is not run
   a second time: the delivery says "checked 3 minutes ago, nothing changed since". Anything
   different, and it runs: other files, another command, a target that moved, another
   version of the tools, or a check older than a day.

   If a step fails, the worker receives what failed and fixes it. HangarAI never pushes,
   and a landing that would overwrite your uncommitted changes is held back.

   **Finished work lands together.** HangarAI gathers compatible deliveries for up
   to eight seconds. After two seconds without a new arrival, it starts. Up to 16
   deliveries share a check. Work already waiting through that window starts as soon as
   the repository is free.

   Each reviewer has a separate folder. A worker can usually start fixing a refused
   delivery while other reviews are still running. The approved batch lands and shares
   one check. When deliveries wait for your go, the reviews and the check run together,
   and a worker gets review feedback and check failures in one message.

   If the check fails, HangarAI uses file and test names in the output to choose
   which merges to check first. It verifies the failure on the merge itself and
   checks the remaining changes together.
   - **The merge train.** Deliveries that touch the same files land in the order they
     came. When two of them only add lines at the same place, both additions are kept; any
     other conflict goes back to its worker.
   - **A check takes the time it takes.** There is no time limit: a big project can build
     for hours. What is stopped is a check that is stuck: for 30 minutes it wrote nothing,
     and neither it nor anything it started used a processor. Its worker and you are told
     so in those words. The delivery's row, on the worker's card and in the team's panel,
     says how long it has been going, beside the time the last one took. A click opens its
     last lines, live, with **Stop the check**. A stopped check blames nobody: a merge or a
     landing under way always ends first, what had landed stays, and the delivery waits for
     **Check again**. The orchestrator does the same with `delivery_check {task, do}`
     (`read`, `stop` or `again`); a worker can only read its own. For a workspace on
     another computer the row says the time, and the rest is done from that computer.
   - **A flaky check** is run once more when it fails: if it then passes, the delivery
     lands and its card says the check was retried. A test the change itself touched is
     never given a second run.
   - **Merged by hand.** A branch you merged into the target yourself, by a merge, a
     fast-forward or a squash, counts as landed: even while its delivery is queued or being
     checked, HangarAI sees it (it looks every 10 seconds), ends the check and the review,
     and records the delivery as landed by hand. A task already done stays done: a late
     result moves nothing, and a worker that submits for it is told it is over.
   - **A red check that is not the branch's fault.** When the check's machine is gone (no
     build machine, a lost connection, a full disk, no network), nothing is merged and nobody
     is blamed: the delivery runs again by itself after 1 minute, then 3, then every 10, the
     worker is told nothing, and the orchestrator hears it once when the machine stays down,
     and once when it is back. When the target fails the same check without the branch (the
     same failing tests, or the same errors), the branch is not blamed either: the worker is
     told once that it has nothing to fix, the orchestrator hears "waits on main: main fails
     its own check" once per commit of the target, and the delivery is tried again every
     minute, until the target moves. A branch that adds a failure of its own is still told
     what it broke.
   - **Waiting for your go.** With **Accept by itself** off, a delivery is checked and
     reviewed with the others, never holding them back, then waits for you in Needs you; it
     lands on your go without a second review, and its check runs again only if the branch
     moved meanwhile.

   **Fast by default, safe where it counts.** Every workspace uses one unified delivery pipeline — no speed mode to pick:

   - A delivery lands as soon as it merges, so its work is on the branch within seconds and
     what depended on it can start; the orchestrator hears "landed — checking".
   - The workspace's check runs right after in the background. A red check undoes the merge
     with a new commit (`git revert`, never a reset or a force push) and sends the exact
     output back to its worker (bounded to 3 consecutive branch-fault attempts before
     escalating to the orchestrator); the next delivery puts the change back with the fix.
   - Only genuinely risky changes are reviewed before they land: changes touching plans,
     billing or payments, sign-in, secrets, database migrations, release scripts or CI
     workflows, deleted files, or diffs over 400 lines. The task's card says why it was
     reviewed, or why not ("small change, no risky path").

   What counts as risky is the same in every workspace, with nothing to set. A
   delivery's chip and the chat view's cards show what happened: "Landed · checking…",
   "Reverted after a red check" (the check's output a click away), "Review skipped · low
   risk" and why.

   **Checks on HangarAI Cloud.** Under **Checks run on**, a workspace can send its
   checks to [Cloud Builds](cloud.md) instead of this computer: each delivery is still
   merged here, then checked on a 32-thread machine rented for you alone, billed by the
   second in HangarAI credits and kept up 5 minutes for the next check; deliveries checked
   together share one run. The panel shows what a delivery's check costs, from the last
   ones. The delivery's card follows it (queued, looking for a machine, starting, running),
   and the task keeps its receipt. When HangarAI Cloud cannot take a check, it runs on this
   computer and the task's card says why, once; when the credits run out, **When the
   credits run out** chooses between checking here and waiting for credits, 30 minutes
   at most. A check there can be read, stopped and run again like one here. Its machine
   is held for 4 hours, or four times what the last check took if that is more, because
   its credits are; and only 30 minutes of silence tell that it is stuck, as HangarAI does
   not see that machine's processors.
4. **Wake on events.** The orchestrator does not poll. When it is between turns, HangarAI
   sends it one batched message: a worker commented, is waiting, idle or exited; a delivery
   landed or failed. Only what is urgent comes within seconds: deliveries, a worker
   waiting for you or gone, a task that needs you, is blocked, can start or is done, your
   own comments and the ones that ask a question or say blocked. A worker is *waiting for
   you* only while a real dialog is up in its pane (a permission, a question): the message
   quotes what it asks, and when the dialog closes, the next digest takes the wait back. One fact is one event: the same event of a batch is told once with its
   count, and nothing is said of a session that ended after its task moved on. The rest (plain comments,
   idle workers, a worker whose provider or machine keeps it waiting) comes as one digest at most every 5 minutes, or with the next urgent
   message, several comments on one task folded into one line. What asks nothing of it (a worker that went
   on after a restart, an account that crosses a step) makes no message: it goes with the next one. Nothing is dropped: the
   board and the orchestrator's journal keep every event.

   A worker is called idle when it ended its turn 10 minutes ago without delivering and
   has nothing of its own running in its pane: one waiting on a build, a benchmark or a
   CI watch it started in the background is not idle until that ends (on this machine;
   for a pane on a node HangarAI cannot look). It is called idle once, and again only after
   it did something (a comment, progress, a commit, a delivery) or 30 minutes later. What
   still runs an hour after the turn ended is told once, as what it is: the worker has not
   stopped, but its command may hang.
5. **Needs you.** One list, across workspaces, shows what waits for you:
   - agents asking for a permission or an answer, with what the dialog asks on the card;
   - questions the orchestrator handed back to you;
   - deliveries ready to accept, when **Accept by itself** is off;
   - an agent that wants to spend HangarAI credits past your daily budget for agents (200
     credits by default) or to publish a share link: *Allow once*, *Allow 200 more today*
     or *Deny*, and the agent is told your answer. For a machine it wants to rent
     ([`cloud_run`](cloud.md#machines-for-agents)), the card shows the machine, the command
     and the most the run can cost;
   - an agent stopped at its account's limit, with a button to restart it on another
     account, on the same conversation.

The **Settings** button of the Orchestration page holds a workspace's settings:

- **What the agents do**: what they may do without asking, the agent the workers run,
  their model, picked in the list of what their accounts run, and their effort (both Auto by
  default: the orchestrator picks for each task), and the accounts they may run on, each
  with what it has used and a priority: preferred, normal or reserve.
- **What happens to a delivery**: whether it merges by itself (on by default) or waits for
  your go, the target branch, the agent that reviews and its model, the check command, and
  where checks run: this computer, your machines or HangarAI Cloud, with what to do there
  when the credits run out and what a check costs.

A model you chose that its accounts no longer list stays chosen, and the page says so. How
many panes the workspace holds and the orchestrator's model are still set in the classic
window.
Which agent each role runs where a workspace chose none is in **Settings →
General → Default agents**. Orchestration needs a git repository and an agent, Claude Code or
Codex.

<table>
  <tr>
    <td width="50%"><img src="../../.github/assets/needs-you.webp" alt="The Needs you list: one question the orchestrator handed back to you, which provider takes EU cards, and three deliveries ready to accept, whose check and review passed"></td>
    <td width="50%"><img src="../../.github/assets/orchestration-settings.webp" alt="A workspace's orchestration settings: permissions, automatic merging, here turned off, and the check command"></td>
  </tr>
  <tr>
    <td align="center"><sub>Needs you: what waits for you, across workspaces</sub></td>
    <td align="center"><sub>Orchestration settings of a workspace</sub></td>
  </tr>
</table>

## Workers on another of your machines

A worker can run on another of your machines (Hangar V4): a server you reach over SSH, or a
[linked computer](computers.md) of your account. Its pane is in your project like the
others, live, and its line says which machine it is on and why. When it delivers, its
branch comes back to this computer, where it is checked and merged as usual.

- **Ask for it**: « start this one on my VPS ». The orchestrator names the machine
  (`worker_spawn {node}`).
- **Or let HangarAI choose**: when this computer has no room for one more worker, or its
  processors are saturated, the worker goes to a connected machine that can take it.
  Without another machine, nothing changes.

The machine needs git, and the worker's agent installed and signed in there: HangarAI
copies no account to it and installs no agent there. When it goes away (asleep, cut,
restarted), the worker's line says so and the orchestrator is told once; what you send
waits, and the worker goes on when the machine is back. A linked computer must be on a
version of HangarAI that takes workers, in Hangar V4: an older one says it must be updated.

## What the orchestrator suggests

Your orchestrator can suggest something HangarAI knows how to do: looking for security
holes, in the whole project or in one part of it, or refreshing the workspace. It is a card
in the conversation, with why in one sentence. **It waits for nobody**: the orchestrator
goes on, nothing starts and nothing is spent before you click. There is no sound, no
notification and nothing in « Needs you ».

- **Start** has an agent apart look for the holes, on a copy: the quick search, for about
  the time and tokens the card says. It is in the agents' column while it works, the card
  says how far it is, and **View** opens the window that follows it. When it is over, one
  line says what was found, in the part that was searched when it was one. If there is something to decide, a task in « Needs you » says
  so, and closes by itself once you chose.
- **View**, for a refresh, opens the window that says what would change. You choose there.
- **Later** puts it off until the work is over, or until tomorrow. **Don't suggest it
  here again** is for good, for that kind, in that project.

HangarAI says when it is a good moment, from what is so in the project: sign-in, payment,
permissions or data code that changed since the last search, or a project full of things
that are over. A suggestion with nothing behind it is refused. There is one at a time, and
one you started or refused does not come back for the same reason. The card is still there,
as it was, after a restart.

For a project another computer runs, the card is the same and its buttons act there, but
for **View**: its window reads the project's files, so open it on that computer. On your
phone, the web app and the iPhone app show the suggestion as a sentence, without buttons;
you start it from a computer.

## Night shift

Leave a workspace a few objectives and a budget, go to bed, and find a report in the
morning. In the workspace's orchestration panel, **Night shift → Plan a night…** opens the
sheet:

- **Objectives**, one a line. The orchestrator gets them as its plan: it turns each into
  tasks on the board and starts workers on them, in parallel wherever their files allow.
- **Deliveries tonight**: every delivery lands by itself during the night using HangarAI's
  standard pipeline (**Accept by itself** is on for the night, and your workspace's own
  setting is restored in the morning unless you changed it in the meantime). The
  orchestrator also receives live elapsed/remaining time and budget signals throughout the
  shift.
- **Budget**: a stop time (07:00 by default, the next time the clock reads it), points of
  your plan's weekly window (15 by default: what a busy day takes), and the HangarAI credits
  the night may spend (none by default). The first limit reached ends the night, and every
  worker stops at once; shortly before (20 minutes before the stop time, or 85 % of a
  budget) the orchestrator is told to start nothing new, so that what runs lands.
- **While you sleep**, the night's promises. It never pushes, releases, publishes or
  deploys: a `git push`, a package published, a release, a deploy, a pull request opened
  or merged is interrupted the moment its pane reports it, and kept for you in the
  morning. Questions are parked, never waited on: a task blocked for you, an agent waiting
  for an answer or a permission is noted for the report and told to the orchestrator
  once, which carries on with the rest.

While it runs, the sheet shows where it stands (the stop time, what it spent, what landed,
what waits) and **End the night**; the orchestrator's pane wears a moon. The night also
ends by itself once every task of it is done or parked and nothing ran for 15 minutes.

The **morning report** waits as a card at the top right of the window, and as a
notification on your phones when Hangar Mobile is paired: what landed (the tasks, the
commits on the branch and the branches they merged), the pictures the deliveries produced
(the images the commits added, the screenshots and snapshots their comments name), what
waits for you, what did not make it and why, and what the night spent. Each line opens its
task, its pane or its picture. A night is kept in HangarAI's data folder
(`night/<workspace>.json`): a HangarAI started again during the night takes it up where it
was. Night shifts run on this computer's workspaces, with an orchestrator pinned.

## Delegating a sub-task

Some work is not a board task: "make the five icons", "have the other agent review this
function". Any agent hands it over with `delegate`, to Claude Code or Codex, which runs it
with no terminal, in the caller's folder or in a worktree of its own, and the result comes
back to the caller as a message when it ends. What the child asks you waits in **Needs you**
like any other question. [Codex (beta)](codex.md#delegate) has the details.

## Project manager

One agent to talk to instead of every project's agents (new in 1.0.3). It follows every
workspace, with or without an orchestrator, and runs on the agent new orchestrators get (Claude
Code on Opus by default).

**In V4, you write to it from Home**, at the top of the left column (Ctrl+Shift+H, or ⇧⌘H on a
Mac; the title bar's menu and the command palette open it too). Home shows the last picture your
agents made, what waits for you, answered there, your projects, and what was finished day by
day. HangarAI opens on it when no project was on screen. The box at the bottom speaks to the
manager, about all your projects; the button beside its « + » picks one project instead, whose
orchestrator then hears you. Your first message starts the manager and opens its conversation;
nothing starts before it. Click **Home** to come back to the page.

- **The pictures** are the ones your agents showed in their answers and their deliveries, never
  the ones you pasted. Right-click a project's cover to choose another one, or to show none.
- **The manager's settings** (its agent, its model, what it may do) are behind a right-click on
  **Home**, as is **Remove the manager…**: your projects and their agents go on as they are, and
  the next message you write there makes a new one.

In the classic window, the manager is in the HQ: open it from the top of the sidebar or the
command palette. There is one HQ and one manager. If you close the manager's pane, a click on
the button puts a new one in the same HQ.

- **Ask it where your projects stand:** agents, boards, what waits for you, deliveries ready
  to accept, each plan's status.
- **Ask it to pass an instruction on.** It is queued for that project's orchestrator, and a
  sleeping workspace wakes up. It counts there as if you had typed it yourself, approvals
  included, with your own words quoted under it: nobody asks you to say it a second time.
- **Ask it for a project on another machine:** « make a workspace on PC-Salon », « clone
  acme/shop on my VPS ». It knows [your computers](computers.md) and your servers, which are
  connected and which agents each has, and works with their projects as with the ones here.
- **It speaks up only for what waits for you:** an agent waiting for an answer or a
  permission, a task marked needs-you, a delivery ready to accept, a board whose tasks are all
  done.

It keeps a tracker of what you want from each project, handed back after every compaction.
It never writes code and never acts on its own. On your phone, Hangar Mobile opens it as a
chat.
