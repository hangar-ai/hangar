# Install and getting started

[← Hangar](../../README.md) · [Guide](README.md)

Download the file for your system from the
**[latest release](https://github.com/hangar-ai/hangar/releases/latest)**, under
**Assets**. You only download once: after that, the app offers each new version and
installs it in one click. An install of 2.x or 1.x offers the current version the same way.
On a Mac, read its line in the table first.

| System | File | Notes |
|---|---|---|
| Windows (x64) | [`HangarAI-Setup.exe`](https://github.com/hangar-ai/hangar/releases/latest/download/HangarAI-Setup.exe) | One small file: it downloads HangarAI, checks its signature, installs it and opens it. `Hangar.AI_<version>_x64-setup.exe` is the whole installer, for a computer without a network. Both install for your user only, without administrator rights. Its release notes say whether it is code-signed, and by whom. HTML kit tabs and PDFs use WebView2, which ships with Windows 11; on Windows 10 the installer adds it if it is missing. |
| macOS (Apple Silicon) | [`Hangar.AI_3.3.1_aarch64.dmg`](https://github.com/hangar-ai/hangar/releases/download/v3.3.1/Hangar.AI_3.3.1_aarch64.dmg) | **3.3.1 is the last version for a Mac today**: the versions after it are for Windows and Linux only, so some of what this guide describes is not in it. Signed and notarised, macOS 11 or later. There is no download for Intel Macs. |
| Linux (x86_64) | `.AppImage`, `.deb` or `.rpm` | The AppImage runs without installing (`chmod +x` it first) on distributions with glibc 2.35 or later (2022 on). HTML kit tabs and PDFs need WebKitGTK 4.1: apt and dnf install it with the `.deb` and `.rpm`; with the AppImage, install `libwebkit2gtk-4.1-0` (Debian, Ubuntu) or `webkit2gtk4.1` (Fedora) if your system lacks it. |

> [!NOTE]
> **Windows: SmartScreen.** A signed release (its notes say "Signed by …" on the Windows
> line) shows that publisher's name when it starts, and the app it installs is signed too.
> SmartScreen also goes by reputation: for the first downloads of a publisher it does not
> know yet, it can still show "Windows protected your PC". Click **More info**, check that
> the publisher is the one the notes name, then **Run anyway**. The warning fades as
> downloads build up. A release whose notes say "Unsigned" shows "Unknown publisher"
> instead: the same **More info**, then **Run anyway**.
>
> **macOS: Gatekeeper.** The macOS build is signed and notarised, so it opens after
> macOS's usual first-launch confirmation. If a release's notes ever say the macOS build is
> unsigned, macOS blocks the first launch: right-click the app and choose **Open**. On
> macOS 15 and later, go to **System Settings → Privacy & Security** and click **Open
> Anyway**.

HangarAI works with the AI subscription you already have: Claude, ChatGPT or Google. One is
enough, and nothing has to be installed first: HangarAI does it the first time it opens (see
[Getting started](#getting-started)).

## The trial, then a plan

HangarAI is used with a **HangarAI account**. There is no key to type and no seat to count: the
account holds your plan, your credits and your computers.

HangarAI starts with a **14-day free trial**. Its first screen asks you to sign in
(**Continue with GitHub**, in your browser); no card is asked. The trial starts there, and an
account has one trial, and a computer has one. It includes 150 HangarAI credits for the hosted
features.

Then it takes a plan, VAT included, paid through Stripe
([pricing](https://hangarai.dev/pricing/)):

| | HangarAI Pro | HangarAI Max |
|---|---|---|
| Price | 20 € a month, or 192 € a year | 39 € a month, or 374 € a year |
| HangarAI credits | 3,000 a month | 10,000 a month |
| [Cloud Builds](cloud.md) and [hosted nodes](hosted-nodes.md) | up to 3 machines at once, together | up to 5 machines at once, together; Cloud Builds first in the queue |

Both have the whole app, every update and every hosted feature: dictation, image generation,
share links, Cloud Builds, hosted nodes and Hangar Mobile from anywhere ([HangarAI Cloud](features.md#hangarai-cloud)),
on every computer you sign in on. There is no Lifetime plan.

- **Your account.** **Settings → Account** shows who is signed in, your plan and its renewal,
  your credits and your computers. **Upgrade to Max** and **Manage subscription** (change or
  cancel the plan, the card, the invoices) open your subscription at Stripe, and a change
  between Pro and Max is prorated. The same page, with the same things, is on
  [hangarai.dev/account](https://hangarai.dev/account).
- **Credits.** The monthly credits do not roll over. Packs of 1,000 (3 €) and 5,000 (10 €)
  never expire, and **pay as you go**, off until you turn it on in Settings → Account, keeps
  hosted features running past your credits up to a monthly limit you set. Every cost shows
  in credits with its euros beside it before you spend.
- **Computers.** Every computer you sign in on is your account's: there is no count. They are
  listed in **Settings → Account** and on hangarai.dev/account, each with its name, its system
  and when it was last seen. **Rename** one, or **Sign out** one from there: it shows its
  sign-in screen the next time it asks the server, and what runs on it keeps running until then.
- **Invite & earn.** Your link, from Settings → Account or hangarai.dev/account, earns you 30 % of
  what the people you bring pay, for as long as they pay; they get 1,000 credits.
- **Without a plan**, once the trial is over, HangarAI shows its plans' screen only: your
  workspaces, board and memory wait for you, untouched. What a trial kept on HangarAI's
  servers (project data, build caches, results) is deleted 30 days after its end, unless you
  took a plan or a pack of credits before then; the screen says the date.
- **Installs of 2.5.1 and earlier** keep HangarAI for free: at their first launch of 3.0 or
  later you sign in with GitHub (no card, nothing to pay) and your HangarAI account gets the
  free plan, on every computer you sign in on, with 30 credits a month for dictation.
- **Installs of 3.0** keep their plan: it moves to your HangarAI account when 3.1 first opens
  (it asks you to sign in once if you were not signed in), with its credits and its subscription.
  Nothing is typed.

HangarAI asks its server what your account is on when it starts and while it runs (about once
an hour, every 10 minutes during the trial, and at once when you buy). If HangarAI's server
cannot be reached when you open it, HangarAI opens on its last answer, for up to 72 hours; the
title bar says that the server is out of reach and when it was last checked. What it sends is
in the [privacy page](privacy.md).

### A computer without a screen

On a server, a build machine or any computer you reach over SSH, sign in to your account from a
terminal. `hangar-ai` is the app's own executable (its full path where it is not on your
`PATH`):

```
hangar-ai account sign-in
hangar-ai account status
hangar-ai account sign-out
```

- **sign-in** prints an address and a short code:

  ```
  Open https://hangarai.dev/account/?connect=K7QD-M2XP on any device,
  or type the code K7QD-M2XP in your account's Computers.
  Waiting…  Signed in as Ada. This computer is "build-01".
  ```

  Open the address from any browser, on your laptop or your phone, signed in to your HangarAI
  account (or type the code in the Computers of hangarai.dev/account), and confirm with
  **Connect**: the terminal signs itself in. The code works once, for ten minutes; after that,
  run the command again. Where a computer is already signed in, the command says so and does
  nothing.
- **status** says who is signed in, your plan, until when, and this computer's name. It asks
  HangarAI's server, as the app does when it starts; when the server cannot be reached, the last
  answer stands for 72 hours, and the command says how old it is. On a computer where the app
  never opens, run it to check that the sign-in still holds.
- **sign-out** signs this computer out of the account. You can also sign it out from **Settings →
  Account** or hangarai.dev/account, on any computer.

The sign-in is kept in the operating system's keychain. Where there is none (a server, a build
machine, a CI runner without a Secret Service), it is kept in the file `cloud-device-token` of the
app's data folder (under `HANGAR_DATA_ROOT` when you set it), readable by you alone, and
`sign-in` and `status` say so. Treat that file as a password: whoever has it is signed in as you
on that computer, until you sign it out.

A keychain that is locked does not sign you out: HangarAI says that it is closed, with **Open**, and
goes on once it is. If you cannot open it, sign in without it, and the file above is used.

The free trial starts at the first launch of the app, with your HangarAI account; a computer
without a screen signs in to an account that already has a plan. The command speaks English, or
French when your system's language is French. Its exit code is 0 when it worked, 64 for a command
line that is not one of these, 70 for this computer's trouble (its keychain, its data folder),
75 when HangarAI's server cannot be reached or the code was not confirmed in time, 77 for a
refusal and, for **status**, 77 too when this computer is not signed in or may not use HangarAI
(an ended trial or subscription, a suspended account).

## Coming from an earlier version

Accept the update, or install the current version over 2.x or 1.x: it uses the same folders and the same
`state.json`, so your workspaces, boards, memory, settings, shortcuts, kits and accounts are
there. From 1.x, the kit tabs you had left open and each account's cached usage lived in the
old web view, and are not carried over; the [changelog](../../CHANGELOG.md) lists what 2.0
left out, mainly screen reader support, which HangarAI still lacks.

## Getting started

A new install opens on Hangar V4 and asks one thing at a time.

0. **Which AI do you already have?** Pick the subscription you pay for: **Claude** (Pro, Max
   or Team), **ChatGPT** (Plus, Pro or Business) or **Google** (AI Pro or Ultra). With
   **I have none**, you start free with a Google account; Google limits how much you can use
   each week. HangarAI then installs what it needs and opens the sign-in in your browser. You
   see how far it is on one line; what the installer prints is under **Details**. A cut
   connection is gone on from where it was, and when an installer fails, HangarAI tries the
   maker's other ways by itself (winget, Homebrew, npm, when they are there). The
   installers are the makers' own, for your user only, with no administrator password:
   [Claude Code's](https://code.claude.com/docs/en/setup),
   [Codex's](https://learn.chatgpt.com/docs/codex/cli) for ChatGPT, and
   [Antigravity's](antigravity.md) for Google. OpenCode, an API key or a local model are under
   **I use something else**. If one of them is already here and signed in, nothing is asked.
1. **What are we making?** Say it in your own words, or drop a picture or a file. You can write
   while the AI installs: your message stays in its conversation, even if HangarAI closes, and
   leaves by itself once the AI is ready. HangarAI makes the project's folder, named from what
   you asked, in the folder of **Settings → General → Projects folder** (else in one of yours
   that no cloud service keeps in sync), and starts one agent there, the orchestrator, which
   calls in help when it needs some.
   - **A project you already have**: the last ones you opened with Claude Code or Codex are
     listed, by name. They are read on this computer, and nothing of them is sent. **Open an
     existing project** takes any folder, **From Git** an address. The files of a project you
     open can run commands on your computer: open those you trust.
   - **If something fails**, one sentence says why, with one button to put it right. **Choose
     another AI** is there at every moment, and what you wrote stays.
   - **Git** is not needed to begin. When a second agent starts in a project on a computer
     without it, one line in the chat offers to install it, so that each agent works in its own
     copy: your system may ask for your password, and says so before. Your project is followed
     with Git only if you say yes.
   - **The next projects** start on the same page: `Ctrl`/`Cmd`+`Shift`+`N`. **All the
     settings** opens the full form: its folder, its agents, a layout, shells.

   A new project runs on **Hangar Harness**, HangarAI's own agent, as soon as it has a
   subscription, a key or a local model to work with. **Settings → General → Default agents**
   picks another one for every new project. The projects you already have keep theirs.

   If you had HangarAI before, you keep your window, and Hangar v3, the classic one, is one
   click away in **Settings → General**, under **About**. In the classic window, a **Set up your coding
   agents** sheet installs the agents, with a card for each, and the new-workspace dialog
   offers Claude Code or Codex.
2. **Connect your agents to Hangar.** Codex panes get Hangar's MCP server at every launch,
   with nothing to set up. For Claude Code, open the MCP panel (`Ctrl`/`Cmd`+`Alt`+`M`;
   `Alt` is `Option` on a Mac) and click **Configure**. The panel can also write a short
   playbook into the project's `CLAUDE.md`, telling agents to claim tasks before they
   start. Restart the agents so they load the server.
3. **Give them work.** Add tasks on the board (`Ctrl`/`Cmd`+`Alt`+`B`), or ask an agent to
   split a goal into tasks. Other agents pick tasks up with `board_next_task`.
4. **Orchestration.** A new workspace has its orchestrator already; in another one, run
   **New orchestrator** from the command palette (`Ctrl`/`Cmd`+`Shift`+`P`), or pin an
   existing Claude Code or Codex pane from its **…** menu. Then describe the goal to it.
   **Orchestration…** in the same menu opens the workspace's settings: models,
   permissions, check command, **Accept by itself**, where checks run and
   the night shift ([Orchestration](orchestration.md)).

The command palette lists every command. Shortcuts can be changed in
**Settings → Shortcuts**, and the defaults use `Ctrl` on Windows and Linux and `Cmd` on
macOS.

## Troubleshooting

- **Opening HangarAI again shows the window that is already open.** HangarAI runs once per
  data folder: a second launch (the dock, the launcher, a terminal) hands itself over to the
  running one, which brings its window forward, or opens it again if it was closed to the
  background, instead of starting a second copy that would restart your workspaces' agents
  beside the first. If the running one does not answer within 10 seconds, the new launch gives
  up and says so in its terminal: quit HangarAI from its tray icon (or end its process), then
  open it again. A copy started with its own `HANGAR_DATA_ROOT` runs beside it.
