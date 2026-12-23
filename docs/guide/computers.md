# Your computers

[← Hangar](../../README.md) · [Guide](README.md)

With HangarAI open on two computers of the same account, one drives the other. On your
laptop, **Your computers** (« Tes ordinateurs ») in the navigator lists your PC; you open
its workspaces as if they were on the laptop, with their tiles, terminals, conversations,
board and deliveries, and the work runs on the PC. Its agents never notice you changed
seat. **Your computers** is available on every signed-in plan, including Free, at
no credit cost. On Enterprise, your organization can disable the relay.

Nothing to install and nothing to open: both computers connect out to HangarAI's relay,
which puts them through to each other, and everything they say is encrypted end to end
with keys only they have.

## Connect a computer, once

1. **Open HangarAI on both**, signed in to the same account. Each one lists the other under
   **Your computers**, by its name and its system, as soon as both are open. It is on by
   default; nothing to turn on.
2. **On the laptop, click Connect** beside the PC. A sheet shows six digits, big: « Type
   this code on PC-Salon or in Hangar Mobile ».
3. **On the PC**, a request opens by itself, with a notification: « MacBook Air wants to
   drive this PC ». Type the six digits and click **Allow**. Away from the PC? The same
   request is first in **For you** in [Hangar Mobile](mobile.md), on your paired phone:
   type the code there.
4. **Back on the laptop**: « PC-Salon accepted. Did you type the code on PC-Salon? »
   Click **Yes, open**. The PC's workspaces are listed under it, and open like any other.

That is once per computer. From then on the laptop connects by itself whenever both are
open.

> [!NOTE]
> The code is typed on the PC, not compared. A request to drive a computer is a request
> for a shell on it: whoever raised it would need you to type six digits that are on
> **their** screen. A request you did not start is the sign that someone holds your
> account: refuse it, with **Refuse and don't ask again** if it comes
> back, and check your account's computers.

## Working on the PC from the laptop

Everything you do with a workspace on the laptop, you do with the PC's: type in its
terminals, follow and answer its conversations, its board and memory, merge or send back
its deliveries, make a workspace there, rename or delete one. The PC stays their owner:
its agents, its orchestration and its deliveries run there.

### Make a project on the PC

Click the **+** of the PC's line in the sidebar, or right-click the line and choose **New
project here**. The new-workspace dialog has a **Where** row too, with this computer and the
connected ones, and the command palette finds « New project on PC-Salon ». A server over SSH
has all of this as well.

- **Folder**: the PC's own folders. Open the one you want, type its path, or click **+** to
  make a new one. A folder that is already a project opens it.
- **From Git**: the PC clones the address with its own access to Git, where it keeps its
  projects or in the folder you choose. You see it move and can cancel it: nothing of it is
  left. **Continue in the background** closes the dialog, and the clone stays under the PC's
  line; click it to see it again.
- **Agent**: the ones installed on the PC, or a terminal alone.

The project comes on your screen once it is made. A computer without a project says **No
project yet**, with a button to make the first.

**The PC's HQ** is in the same menu: **Open its HQ**, or **Make its HQ** when it has none.
There is one per computer, with that computer's agent.

| You see | What to do |
|---|---|
| **PC-Salon is slow to answer** | nothing: it is still being asked; **Try again** comes if it stays silent |
| **The HangarAI on PC-Salon is too old** | update HangarAI on that computer; for a server, disconnect it and connect it again, which updates it |
| **shop already holds something else** | clone into another folder, or open that one as it is; nothing was changed in it |
| the PC's ssh key, its access to a private repository | the line under it says what to run, in a terminal of the PC |
| **The link with PC-Salon was cut** | it may be made there all the same: once it is connected, **Look again** finds it, and nothing is made twice |

In V4, a project of the PC has what one of the laptop has:

- **Its Git page** shows the PC's branches, changes and worktrees. You read a diff, stage,
  commit, pull and push from the laptop; it all runs on the PC, with the PC's own access to
  the repository.
- **Its files open in the preview**: click one in a conversation, or type its path in
  **Preview a file…**. What you see is a read-only copy, up to 20 MB, and the button beside
  its name reads it again.
- **Pictures and files go with your message.** Paste a screenshot in the conversation or in
  the terminal of an agent of the PC: it is sent there, and the agent gets the path it has
  on the PC.
- **Its settings** (right-click it, **Settings**): its name, its agents' permissions, its
  orchestration are the PC's; the navigator folder and the colour are this laptop's own.
- **Its panes**: add, duplicate, rename, restart, hide or close one, with the agents and the
  accounts of the PC, never the laptop's; change an agent's model from its conversation;
  stop one worker and leave the others at work.
- **Removing it** first says what would be lost on the PC: the agents at work, the messages
  waiting, the work that did not land. No folder is deleted.

**The PC has its own page**: click its line in the navigator. It says its system, its
version of HangarAI and what to do when it is behind, which coding agents it has with their
accounts and what is left of their limits, and its projects. **Install** puts an agent on
the PC with its maker's own installer, **Sign in** opens its sign-in in a pane there, and
**Disconnect** or **Forget** are there too. A server over SSH has the same page.

> [!NOTE]
> A PC whose HangarAI is older does all it did before. What this version added (its Git
> page, its files, its accounts, installing an agent) says that HangarAI must be updated
> there, and changes nothing until then.

**Your agents can make a project there too.** Tell the
[project manager](orchestration.md#project-manager), or any agent on the laptop: « make a
workspace called shop on PC-Salon », or « clone acme/shop on PC-Salon ». The PC makes it
itself: in its own folders, with its own access to Git, its agents and its settings, and
the workspace appears under it on the laptop. A repository that is not yours is cloned
only after you click **Clone** on the card in **Needs you**, on the laptop, which says that
it goes to PC-Salon. From then on the project manager reads, writes to, opens and closes
the panes of the PC's workspaces and passes your instructions to their orchestrators, as
it does here; their workers and deliveries stay their own orchestrator's. What it types
there is signed « Boss on MacBook Air ». The PC needs a HangarAI as recent as the
laptop's: an older one is said to be, and nothing is done.

If the link drops while a workspace is being made, the PC goes on. The agent is told so,
and asking again finds the workspace instead of making a second one.

**On the PC**, for as long as it is driven, the status bar says **Driven from MacBook Air**
with **Disconnect**. Its own window stays yours: typing in the same terminal from both is
two keyboards on one shell. A terminal has one size, the size of the screen where it was
last typed in; the other screen draws it at that size, centred or cut, with **Take over**
to take it back.

**The PC stays awake** while a computer drives it (the system, not the screen), and is let
go when the last one leaves. **Settings › Computers › Keep awake while driven** turns it
off.

## When the link drops

The laptop changed network, the train went through a tunnel, the relay restarted: the
laptop connects again by itself, at once and then every few seconds, and as soon as the
PC is listed again. Each terminal on screen catches up with what it printed meanwhile,
and the workspaces are read again. The agents on the PC never noticed.

What the laptop shows of the PC:

| You see | It means |
|---|---|
| its workspaces, live | connected |
| **Connecting…** | the link is being made |
| **PC-Salon does not answer**, **Try again** | it is listed but did not answer; the reason is in the tooltip |
| **PC-Salon is offline** · Off, asleep, or HangarAI closed · seen 3 h ago | it left the list; « seen » is when this laptop last saw it |
| **No connection to the relay** | this laptop cannot reach the relay: the PC may well be there |
| **PC-Salon went to sleep**, **HangarAI closed on PC-Salon** | the PC said goodbye; it is driven again once it is back |
| **PC-Salon ended the session**, **Reconnect** | someone clicked Disconnect on the PC: nothing comes back by itself |
| **PC-Salon no longer recognises this computer** | the laptop was removed on the PC; asking again takes a new code |

A sleeping PC cannot be woken through the relay: nothing of it is awake to hear.

## Settings › Computers

On each computer:

- **Name**: what your other computers list it as; the system's name until you give one.
- **Show to my other computers**: on by default. Off, the others do not see this computer
  at all, as if it were switched off, and it does not see them.
- **Let them ask to drive this one**: off, this computer only drives the others.
- **Keep awake while driven**.
- **Allowed to drive this one**: each computer you allowed, with its last use and
  **Remove**. Removed, its key opens nothing any more and its sessions end at once.
- **Driven from this one**: the computers this one drives, online or « seen … », with
  **Forget**.

## Privacy and security

- Both computers connect **out** to the relay on HangarAI's account server; nothing
  listens on either. On the laptop, the PC is reached through a port of its own on
  `127.0.0.1`, and every request on it needs the session's ticket: another program on the
  laptop, or a web page, gets nothing.
- The relay sees each computer's name and system, so that the others can list it, and when
  it is connected; it tells them to the other computers of your account and nobody else.
  Of what two computers say to each other (workspaces, terminals, conversations, files) it
  sees only the size and timing. It keeps none of it. See the
  [privacy page](https://hangarai.dev/privacy.html#your-computers).
- The agents of a computer you allowed go no further on the PC than the PC's own: with
  **Let agents manage the panes** off there, they are refused.
- A computer you allowed can do everything you can on the PC: that is why it is allowed
  there, once, with a code; why the PC says who drives it for as long as it is driven; and
  why **Remove** takes effect at once.

The design and its reasons are in [docs/native/computers.md](../native/computers.md).
