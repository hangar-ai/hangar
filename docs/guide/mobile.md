# Hangar Mobile

[← Hangar](../../README.md) · [Guide](README.md)

<p align="center">
  <img src="../../assets/hangar-mobile.webp" width="820" alt="Hangar Mobile on three iPhone screens. For you: four things wait, Ben and Cora waiting for an answer, each with an Answer button, and a question for you from an orchestrator. A chat with Cora, a Claude Code agent, who asks three questions; the first, shall I submit the delivery now, offers Submit now, Wait for the screenshots and Other as large buttons. A chat with Ben, who asks permission to run pnpm vitest on a test file, with Deny and Allow buttons.">
</p>

Hangar Mobile follows and steers your projects from your phone, while Hangar keeps running
on your PC. **For you** lists what waits for you in every project, on all your computers and
servers at once: an agent asking for a permission, a question from an orchestrator, a
delivery ready to accept. You can read any
pane's screen as it updates, answer an agent, allow or deny a permission, press `Esc` or
`Enter`, and attach a photo or a file. You can also talk to the project manager, open the
images and files agents share with you, and see what happened since your last visit.
Notifications reach the phone even with the app closed. A delivery ready to accept shows what
it changes, and you accept it or ask for a change from the phone.

An agent pane, Claude Code or Codex, and the project manager open as a conversation rather
than a copy of the terminal: your messages, the agent's answers, one line per action, and the
images a Codex agent makes. When the agent asks you something, each question shows with its
options as large buttons, and a **Terminal** button still shows any pane's raw screen. Shells
keep the terminal view.

**Sign in, and your computers are there.** On the phone, open
**[account.hangarai.dev/mobile](https://account.hangarai.dev/mobile/)** and tap **Sign in**, with the
account you use in HangarAI. Every computer signed in to it is listed, on or asleep: tap one and it
opens. There is no code to scan or type, and a computer that comes online appears by itself.
Faster still: scan the QR code in **Settings → Mobile** on a computer, and the phone opens it
straight away.

A phone that joins your account is told once on your computers and your other phones, with
**It's not me**, which signs it out at once.

It is a web app that you add to your phone's Home Screen, on an iPhone and on Android. There
is a native iPhone app too, **[in beta on TestFlight](https://testflight.apple.com/join/zDSErGAQ)**
(open the link on the iPhone): it gets what is new here at its next version. The phone goes through
[HangarAI's relay](#from-anywhere-without-tailscale), or through your own Tailscale network.

## All your computers at once

In the web app, signed in to your account:

- **For you is one list.** Each card says which computer it is on, and you answer it there and
  then. Opening it takes you to that computer. A computer that is off or asleep is named at the
  top, « Out of reach »: nothing of it is counted, and it comes back by itself.
- **« Turn on notifications » is for all of them.** One tap; a computer that was asleep, or that
  you add later, joins the next time you open the app while it is on. « Turn off » is for all of them too.
- **Each notification says which computer it comes from.**
- **Allow or deny on the notification itself**, on Android and on a computer's browser. The answer is
  for that one request, once, never for the next. If it was already answered, or the agent asks
  something else by now, nothing is sent and the notification says so. The buttons are there for a command, or a file to
  read, that the notification shows whole. A change to a file, a longer request, or one from a
  project on a server has none: tap it to read and answer.
  An iPhone shows no buttons on a web app's notifications: a tap opens the request.
- **An agent stopped by its limit** can go on with another of your accounts, or be told to wait, from its card.
- **The project manager** opens from the phone: write to it in **Manager**.

**Attach a photo or file.** In an agent's chat or console, tap the paperclip on iPhone
or **+** on Android, then choose **Photo** or **File**. The web app and the iPhone app send a file of any
size, a video included, straight to the disk of the computer that runs the agent: your
PC (`.hangar/uploads/` in the project), or the server or other computer the project
lives on (`.hangar/dropped/`). You see how much has gone, and it goes on from there
after a lost connection. Your message does not wait for it: a file still on its way goes
with the next one. Tap **×** to stop it, and nothing of it stays there; on a file that
has arrived, **×** takes it out of the message and leaves the copy. A computer whose
HangarAI is older takes files up to 25 MB. For the project manager,
update Hangar on the PC if the attachment button is missing.

**Use your own Tailscale network** instead (once, about a minute):

1. **Install [Tailscale](https://tailscale.com/download)** on the PC and on the phone, and
   sign in to the same account on both. It is a free app that links your own devices
   through a private network, wherever they are.
2. **Turn Hangar Mobile on** in Hangar, under **Settings → Mobile**.
3. **Click "Turn on HTTPS access"** in the same section. Tailscale then gives Hangar
   Mobile an address like `https://your-pc.your-tailnet.ts.net`. The first time, Tailscale
   may ask you to allow HTTPS on your network: open the page Hangar shows, then click
   again.
4. **Show the QR code and scan it** with the phone's camera. It opens Hangar Mobile and
   pairs the phone. It works once and for five minutes; the six digits under it are for a
   phone whose camera cannot scan.
5. **Add it to the Home Screen.** On an iPhone, in Safari, tap **Share**, then **Add to
   Home Screen**. On Android, in Chrome, open the menu and choose **Add to Home screen**
   (or **Install app**). Open Hangar from there and tap **Turn on notifications**.

> [!NOTE]
> On an iPhone, notifications need **iOS 16.4 or later**, and they only reach the app
> opened from the Home Screen, not a Safari tab.

**Security:**

- Hangar Mobile listens on `127.0.0.1` only, on a port of its own, apart from the agents'
  API: nothing is opened on your local network or on the Internet.
- Tailscale Serve is a way in, over HTTPS, and only from devices on your own Tailscale
  network. The relay is the other: your PC connects out to it, and only the phones of your
  account and those you paired, with their keys, get through.
- What protects your computers is your account: whoever can sign in to it can open them from
  a phone. Use a strong sign-in at GitHub or your SSO, with a second factor.
- **Settings → Mobile** lists the phones that reach this computer, and removing one cuts it off
  there, through Tailscale and the relay alike, and stops its notifications. To cut a phone
  from all your computers at once, sign it out from **Computers** on
  [your account's page](https://hangarai.dev/account/).
- A phone you paired with a code before stays paired, with nothing to do.
- Hangar Mobile is on by default. On a computer where it had never been on, an update turns it on and
  says so once, with **Turn it off** right there. If you turned it off yourself, it stays off.
- A linked phone stays linked: it allows, lands and hands over without being asked for
  another code, also after Hangar restarts. The lock of your phone protects it, so
  sign out a phone you lose or give away. To have a phone confirm itself again from time to
  time, start Hangar (or `hangar-node`) with `HANGAR_MOBILE_STEP_UP_HOURS` set to a
  number of hours: past them, allowing a permission, landing a delivery and handing the
  orchestrator over ask the phone for a new code from **Settings → Mobile**.

Your PC has to stay on, with Hangar open, for the phone to reach it. For a few days away,
**Settings → Mobile** has two options: keep the PC from going to sleep while Hangar Mobile
is on, and start Hangar when you log in, with your workspaces and Hangar Mobile.

## Update a computer from your phone

Open **Your computers** (from the line at the foot of **For you**, or from the notification
that says a version is there). Each computer says where it stands, and **Update** does the rest
over there, with nobody in front of it: the download, the check of its signature, the install,
the restart. With several waiting, **Update all** does them together.

- **You see each step.** While it restarts, your phone says so, not that the computer is
  unreachable; then **Up to date · 3.8.0**. You can close the app meanwhile.
- **Agents at work there** are named before you choose: **When they're done** waits for them,
  **Now** cuts their turn, and they pick it up again.
- **If the new version does not start**, the one before comes back by itself and the line says
  why, with **Try again**.
- **When somebody has to be there** (a Linux computer where nobody is logged in on the screen, for one),
  the line says so before you press anything.
- **A computer whose HangarAI is from before this** is to be updated there, just this once.
- Once it is back, **what is new** shows on the phone you asked from, once.

The app you add to the Home Screen has this now. The iPhone app on TestFlight gets it at its next version.

## From anywhere, without Tailscale

This is how a phone of your account reaches your computers. You can use the relay on any plan, including Free,
without spending credits. On Enterprise, your organization can disable it. Your phone and PC
encrypt everything between them so the relay cannot read it.

1. **Sign in to HangarAI on the PC.** Hangar Mobile and *Use Hangar Mobile from anywhere* are
   on from the first launch of a new install; both are in **Settings → Mobile**, where the
   relay's state shows. If you turned Hangar Mobile off, it stays off: turn it on there. Until then,
   your phone lists that computer and says so.
2. **Sign in on the phone**, or scan the QR code in **Settings → Mobile**. It works once and for
   five minutes.
3. **Add it to the Home Screen**, as above.

If Tailscale is set up too, the QR code you are shown is the relay's, which works anywhere;
the tailnet's one is under it.

A phone already paired over Tailscale needs nothing more: once the relay is on, it gets
its key by itself, still uses Tailscale whenever it can, and goes through the relay when
your tailnet is out of reach, then back to Tailscale as soon as it answers. A small globe
beside the PC's name says when it goes through the relay.

> [!NOTE]
> Reaching a computer through the relay needs a recent browser: **iOS 17 or later** on an iPhone.

**See the app an agent builds.** Its dev server never goes through the relay: it comes straight from
your computer, through Tailscale. In the web app of your account, **Open the app** opens it in the
browser, with Tailscale on on both the phone and the computer; without it, the screen says what is
missing. The button's address works once and for a minute, for your phone alone. In the app your
PC serves over Tailscale, it shows inside HangarAI.

**What the relay sees:** when your devices connect, and the size and timing of what they
exchange; never what it is (your projects, your messages, your files). It stores nothing.
A phone without Tailscale runs the copy of the app the HangarAI server
serves, and that server says which phones are yours: if you need the encryption to hold even against that server, pair over Tailscale.
The design is in [the relay's document](../native/relay.md).

## What it does

Follow and steer your projects from your phone while Hangar keeps running on your PC (new
in 1.1, with a real chat since 1.2):

- **For you** lists what waits for you in every project, on all your computers: an agent asking for a permission,
  a question from an orchestrator, a delivery ready to accept.
- **A real chat.** An agent pane, Claude Code or Codex, and the project manager open as a
  conversation: your messages, the agent's answers with their formatting, and one line per
  action that opens its detail. Shells keep the terminal view.
- **Your agents' questions as buttons**, several choices when they allow them, and "Other"
  with a text field. Your answer reaches the session on the PC as if you had typed it there:
  through its side channel (Claude Code's mod, Codex attached), or, when there is none, as
  keys typed into its dialog once the screen shows it.
- **Permissions** show the tool and what it will do (the command, the file), with Allow and
  Deny.
- **Files and notifications.** Agents share images and files with you through
  `phone_share`, and notifications reach the phone even with the app closed. The last 20
  files are always kept; older ones, up to 200, as long as they fit in 2 GB together. An
  agent on a server has no `phone_share`: it puts its pictures in its answer.
- **A notification answered elsewhere**, on the PC or from another phone, goes away with
  the next notification, or when you open Hangar Mobile. Phones do not let an app take one
  back on its own.
- **Projects on a server** notify your phone too, and you answer their agents from it. The
  server does this through your computers: one that has HangarAI open and follows that
  server tells the phone, once, even when several computers do. With no such computer
  open, nothing reaches the phone; the first one back tells it what still waits.
- **Since your last visit** shows what happened while you were away.
