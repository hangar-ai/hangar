# Hangar Mobile

[← Hangar](../../README.md) · [Guide](README.md)

<p align="center">
  <img src="../../assets/hangar-mobile.webp" width="820" alt="Hangar Mobile on three iPhone screens. For you: four things wait, Ben and Cora waiting for an answer, each with an Answer button, and a question for you from an orchestrator. A chat with Cora, a Claude Code agent, who asks three questions; the first, shall I submit the delivery now, offers Submit now, Wait for the screenshots and Other as large buttons. A chat with Ben, who asks permission to run pnpm vitest on a test file, with Deny and Allow buttons.">
</p>

Hangar Mobile follows and steers your projects from your phone, while Hangar keeps running
on your PC. **For you** lists what waits for you in every project: an agent asking for a
permission, a question from an orchestrator, a delivery ready to land. You can read any
pane's screen as it updates, answer an agent, allow or deny a permission, press `Esc` or
`Enter`, and attach a photo or a file. You can also talk to the project manager, open the
images and files agents share with you, and see what happened since your last visit.
Notifications reach the phone even with the app closed. Merging a delivery is still done
on the PC.

An agent pane, Claude Code or Codex, and the project manager open as a conversation rather
than a copy of the terminal: your messages, the agent's answers, one line per action, and the
images a Codex agent makes. When the agent asks you something, each question shows with its
options as large buttons, and a **Terminal** button still shows any pane's raw screen. Shells
keep the terminal view.

Hangar serves a web app that you can add to your phone's Home Screen. The native apps use
the same pairing: **[iPhone, in beta on TestFlight](https://testflight.apple.com/join/zDSErGAQ)** (open the
link on the iPhone) and **[Android](https://hangarai.dev/mobile/)**. Connect through your own Tailscale network or use
[HangarAI's relay](#from-anywhere-without-tailscale).

**Attach a photo or file.** In an agent's chat or console, tap the paperclip on iPhone
or **+** on Android, then choose **Photo** or **File**. Each selection copies up to
25 MiB to `.hangar/uploads/` in that workspace on your PC. You can add more files.
Tap **×** to remove a file from the draft. The copy stays on your PC. Tap **Send**
to give the agent the file paths, with or without a message. The web app puts each
path directly in the text field. For the project manager, update Hangar on the PC
if the attachment button is missing.

**Set up Tailscale** (once, about a minute):

1. **Install [Tailscale](https://tailscale.com/download)** on the PC and on the phone, and
   sign in to the same account on both. It is a free app that links your own devices
   through a private network, wherever they are.
2. **Turn Hangar Mobile on** in Hangar, under **Settings → Mobile**.
3. **Click "Turn on HTTPS access"** in the same section. Tailscale then gives Hangar
   Mobile an address like `https://your-pc.your-tailnet.ts.net`. The first time, Tailscale
   may ask you to allow HTTPS on your network: open the page Hangar shows, then click
   again.
4. **Click "Show the code" and scan the QR code** with the phone's camera. It opens Hangar
   Mobile and pairs the phone. You can also type the 6-digit code, which works once and
   for five minutes.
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
  network. The relay, when you turn it on, is the other: your PC connects out to it, and
  only your paired phones, with their keys, get through.
- Each phone pairs with a one-time code. **Settings → Mobile** lists the paired phones
  (*through the relay* beside those that use it), and revoking one cuts it off, through
  Tailscale and the relay alike, and stops its notifications.
- A paired phone stays paired: it allows, lands and hands over without being asked for
  another code, also after Hangar restarts. The lock of your phone protects it, so
  revoke a phone you lose or give away. To have a phone confirm itself again from time to
  time, start Hangar (or `hangar-node`) with `HANGAR_MOBILE_STEP_UP_HOURS` set to a
  number of hours: past them, allowing a permission, landing a delivery and handing the
  orchestrator over ask the phone for a new code from **Settings → Mobile**.

Your PC has to stay on, with Hangar open, for the phone to reach it. For a few days away,
**Settings → Mobile** has two options: keep the PC from going to sleep while Hangar Mobile
is on, and start Hangar when you log in, with your workspaces and Hangar Mobile.

## From anywhere, without Tailscale

Sign in to HangarAI on the PC. You can use the relay on any plan, including Free,
without spending credits. On Enterprise, your organization can disable it. Your phone and PC
encrypt everything between them so the relay cannot read it.

1. **Turn Hangar Mobile on** in **Settings → Mobile**.
2. **Turn on "Use Hangar Mobile from anywhere"** in the **From anywhere** section. Its
   state shows right below: *Connected to the relay* in green, *Connecting to the relay…*,
   or the relay out of reach and when Hangar tries again.
3. **Click "Show the code" and scan the QR code** with the phone's camera. The page says
   *Waiting for the phone…*, then *Connected* with the phone's name. The code works once
   and for five minutes.
4. **Add it to the Home Screen**, as above.

If Tailscale is set up too, the code you are shown is the relay's, which works anywhere;
**Pair over Tailscale instead** shows the tailnet's one.

A phone already paired over Tailscale needs nothing more: once the relay is on, it gets
its key by itself, still uses Tailscale whenever it can, and goes through the relay when
your tailnet is out of reach, then back to Tailscale as soon as it answers. A small globe
beside the PC's name says when it goes through the relay.

> [!NOTE]
> Pairing through the relay needs a recent browser: **iOS 17 or later** on an iPhone.
> The agents' apps (their dev servers) still open through Tailscale only.

**What the relay sees:** when your devices connect, and the size and timing of what they
exchange; never what it is (your projects, your messages, your files). It stores nothing.
A phone paired by the relay's QR code runs the copy of the app the HangarAI server
serves: if you need the encryption to hold even against that server, pair over Tailscale.
The design is in [the relay's document](../native/relay.md).

## What it does

Follow and steer your projects from your phone while Hangar keeps running on your PC (new
in 1.1, with a real chat since 1.2):

- **For you** lists what waits for you in every project: an agent asking for a permission,
  a question from an orchestrator, a delivery ready to land.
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
  `phone_share`, and notifications reach the phone even with the app closed.
- **A notification answered elsewhere**, on the PC or from another phone, goes away with
  the next notification, or when you open Hangar Mobile. Phones do not let an app take one
  back on its own.
- **Projects on a server** notify your phone too, and you answer their agents from it. The
  server does this through your computers: one that has HangarAI open and follows that
  server tells the phone, once, even when several computers do. With no such computer
  open, nothing reaches the phone; the first one back tells it what still waits.
- **Since your last visit** shows what happened while you were away.
