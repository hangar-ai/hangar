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
with keys only they have. When the two are on the same network (at home, at the office, on
the same Tailscale), they [talk directly](#side-by-side-directly), by themselves.

## Sign in on both, that is all

1. **Open HangarAI on both computers**, signed in to the same account.
2. Within seconds each one has the other under **Your computers**, by its name and its
   system, **Ready**. There is nothing to connect and no code to type. It is on by default.
3. **Click it**: its workspaces are listed under it, and open like any other. From then on
   it connects by itself whenever both are open.

The computers you had there already, and your paired [phone](mobile.md), each say it once:
**« MacBook Air is linked to your account »**. **OK** puts it away. Nothing waits for you.

### It's not me

If you do not know that computer, someone else is signed in to your account. Click **It's
not me**, on any of your computers or on your phone:

- it is signed out of your account, and what it was doing on your computers ends at once;
- it cannot come back with the sign-in it had.

Then look at how it got in: **your GitHub or your SSO sign-in** is the way into your
account. Change its password, turn on its second factor, and look at the list of your
computers on [your account's page](https://hangarai.dev/account).

> [!NOTE]
> « … is linked to your account **again** » is a computer you know that signed in again, or
> where HangarAI was reinstalled. If you did neither, treat it as one you do not know.

## Working on the PC from the laptop

Everything you do with a workspace on the laptop, you do with the PC's: type in its
terminals, follow and answer its conversations, its board and memory, accept its deliveries or ask
for a change, make a workspace there, rename or delete one. The PC stays their owner:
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

**The PC's project manager** is in the same menu: **Open its project manager**, or **Make its
project manager** when it has none. There is one per computer, with that computer's agent.

| You see | What to do |
|---|---|
| **PC-Salon is slow to answer** | nothing: it is still being asked; **Try again** comes if it stays silent |
| **The HangarAI on PC-Salon is too old** | [update it from here](#update-a-computer-from-another-one) |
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
**Disconnect** or **Remove** are there too. A server over SSH has the same page, and there it
can be renamed and its address corrected. Removing one while agents work on it asks whether to
stop them or let them finish.

**A server rented from HangarAI Cloud** has **Extend** and **Stop** instead of **Remove**, with
what it has cost and when it stops. While something rented runs, server or cloud build, the
bottom of the window says so with its cost; a click opens its page.

> [!NOTE]
> A PC whose HangarAI is older does all it did before. What this version added (its Git
> page, its files, its accounts, installing an agent) says that HangarAI must be updated
> there, and changes nothing until then. [One button does it](#update-a-computer-from-another-one).

**Your agents can make a project there too.** Tell the
[project manager](orchestration.md#project-manager), or any agent on the laptop: « make a
workspace called shop on PC-Salon », or « clone acme/shop on PC-Salon ». The PC makes it
itself: in its own folders, with its own access to Git, its agents and its settings, and
the workspace appears under it on the laptop. A repository that is not yours is cloned
only after you click **Clone** on the card in **Needs you**, on the laptop, which says that
it goes to PC-Salon. From then on the project manager reads, writes to, opens and closes
the panes of the PC's workspaces and passes your instructions to their orchestrators, as
it does here, and is told what waits for you there, with the machine's name; their workers
and deliveries stay their own orchestrator's. What it types
there is signed « Boss on MacBook Air ». The PC needs a HangarAI as recent as the
laptop's: an older one is said to be, and nothing is done.

If the link drops while a workspace is being made, the PC goes on. The agent is told so,
and asking again finds the workspace instead of making a second one.

**On the PC**, for as long as it is driven, the status bar says **Driven from MacBook Air**
with **Disconnect**. Its own window stays yours: typing in the same terminal from both is
two keyboards on one shell. A terminal has one size, the size of the screen where it was
last typed in; the other screen draws it at that size, centred or cut, with **Take over**
to take it back.

**The PC stays awake** while somebody uses it from another computer (the system, not the
screen), and for ten minutes after. A window left open on it does not hold it: with nobody
at it and no agent at work, it goes to sleep as its own settings say. **Settings ›
General › Stay awake when it works or is driven** turns it off, for this and for its
agents' work.

## What each one is used for

In Hangar V4, the **Your computers** page says of each of your computers and servers what it is
(its system, its processors, its memory), how busy it is now, and which agents and builds
Hangar runs there. Those at work come first.

Two switches say what Hangar may choose it for by itself: **Agents** and **Builds**. Both are on
at first. Turned off, Hangar no longer picks that computer for it; you still can.

A server that already runs something for others (containers, a web server) says so once, with
**Give half** and **Give all of it**. Until you choose, nothing is held back.

A computer whose HangarAI is too old to say how busy it is shows it, and Hangar sends it nothing
until you [update it](#update-a-computer-from-another-one).

## Side by side: directly

When your two computers can reach each other, by cable, by Wi-Fi or through a VPN like
Tailscale, what they say no longer goes through the internet: it goes from one to the other.
A key you type comes back at once, and a big file takes as long as your own network needs.

There is nothing to do or to choose. The PC's page says it in one quiet word beside its
delay: **Direct** or **Over the internet**. Pull the cable, change Wi-Fi, take the train:
the relay carries on in the same terminals and conversations, with what you were typing,
and they go direct again when they can.

- **You need the internet all the same**: the relay is what knows that both computers are
  still yours. A computer signed out of your account is cut off at once, directly too.
- **A public Wi-Fi** usually keeps its computers apart: it stays over the internet, and
  nothing is asked of you.
- **Between two Windows PCs, or two Macs on the same Wi-Fi**, it stays over the internet for
  now: their systems would ask you to open the firewall or the local network, and HangarAI
  does not ask that. Every other pair goes direct.
- **Your phone** goes through the relay, or Tailscale, as before.

## Update a computer from another one

A computer that runs HangarAI never updates by itself while it works: it waits for your click, and
that click can come from another computer. Nobody has to be in front of it.

In V4, open the PC, then its own page (click its line in the navigator), or **Settings ›
Computers**. When a version waits, its line says **HangarAI 3.8.0 is available** with **Update**.
Click it, and the rest is done over there: the download, the check of its signature, the install,
the restart. You see each step from here. While it restarts, it says **Restarting…**, not
« offline », then **Up to date · 3.8.0**. With several computers behind, **Update all** does them
together.

- **Agents at work there** are named before you choose. **Now** cuts their turn, and they pick it
  up again once HangarAI is back; **When they're done** waits for them.
- **If the new version does not start there**, the one before comes back by itself, with your
  projects, and the line says so. You can try again, or wait for the next version.
- **Somebody has to be there** in a few cases, said before you click: a Linux computer where nobody
  is logged in on the screen, whose system then asks for an administrator's password, or a copy in a
  folder HangarAI may not write to.
- **openSUSE** and the other systems that take the `.rpm` have not been tried, apart from Fedora.
- **An older HangarAI** cannot be updated from afar yet: its line says to update it on the spot,
  this once.
- **A server over SSH** takes the version of the HangarAI that drives it. It is updated as it
  connects when nothing runs there; otherwise it is used as it is, with the same **Update** button.
  From 3.8.0 on, its agents stay at work while you update it.

## When the link drops

The laptop changed network, the train went through a tunnel, the relay restarted: the
laptop connects again by itself, at once and then every few seconds, and as soon as the
PC is listed again. Each terminal on screen catches up with what it printed meanwhile,
and the workspaces are read again. The agents on the PC never noticed.

What the laptop shows of the PC:

| You see | It means |
|---|---|
| its workspaces, live | connected |
| **Ready** | linked, and never opened from here: click it |
| **Linking…** | it just appeared; a few seconds |
| **Update HangarAI on PC-Salon** | its HangarAI is too old to be linked by itself: update it there, this once |
| **Restarting…** | it is being updated, and comes back by itself |
| **Connecting…** | the link is being made |
| **PC-Salon does not answer**, **Try again** | it is listed but did not answer; the reason is in the tooltip |
| **PC-Salon is offline** · Off, asleep, or HangarAI closed · seen 3 h ago | it left the list; « seen » is when this laptop last saw it |
| **No connection to the relay** | this laptop cannot reach the relay: the PC may well be there |
| **PC-Salon went to sleep**, **HangarAI closed on PC-Salon** | the PC said goodbye; it is driven again once it is back |
| **PC-Salon ended the session**, **Reconnect** | someone clicked Disconnect on the PC: nothing comes back by itself |
| **Removed on PC-Salon** | this computer was removed there: **Take back**, in Settings › Computers of the PC, links them again |

A sleeping PC cannot be woken through the relay: nothing of it is awake to hear.

## Settings › Computers

On each computer:

- **Name**: what your other computers list it as; the system's name until you give one.
- **Show to my other computers**: on by default. Off, the others do not see this computer
  at all, as if it were switched off, and it does not see them.
- **Let them drive this one**: off, this computer only drives the others.
- **Your other computers**: each one, ready, connected or « seen … », with **Open**,
  **It's not me** and **Remove**. Removed, it opens nothing here any more, its sessions end at
  once, and it is not linked again by itself.
- **Removed**: the computers you removed, with **Take back**.

## Privacy and security

- Both computers connect **out** to the relay on HangarAI's account server. While one
  drives the other, and only then, each may also listen on your own network for the other
  one, on a port drawn for the occasion. Whoever else knocks there gets no answer. Your
  computers' addresses are told to each other, encrypted, and never to us. On the laptop, the PC is reached through a port of its own on
  `127.0.0.1`, and every request on it needs the session's ticket: another program on the
  laptop, or a web page, gets nothing.
- **What protects your computers is your account.** Whoever signs in to it can open them:
  their files, their terminals, their agents. Turn on the second factor of your GitHub or
  your SSO. Every computer that joins is told on all the others and on your phone.
- Each pair of computers has keys of its own, which it agrees on by itself. **The account
  server is what tells your computers which others are yours**: with no code between them,
  it could introduce one of its own, and nothing but the news on your screens would show it. We
  do not do it, and we would rather say it than tell you that it is impossible. It cannot
  slip in later between two computers already linked without both of them telling you.
- The relay sees each computer's name and system, so that the others can list it, and when
  it is connected; it tells them to the other computers of your account and nobody else.
  Of what two computers say to each other (workspaces, terminals, conversations, files) it
  sees only the size and timing. It keeps none of it. See the
  [privacy page](https://hangarai.dev/privacy.html#your-computers).
- The agents of another of your computers go no further on the PC than the PC's own: with
  **Let agents manage the panes** off there, they are refused.
- A computer of your account can do everything you can on the PC: that is why each new one
  is told, why the PC says who drives it for as long as it is driven, and why **It's not
  me** and **Remove** take effect at once.

The design and its reasons are in [docs/native/computers.md](../native/computers.md).
