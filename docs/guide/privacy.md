# Privacy

[← Hangar](../../README.md) · [Guide](README.md)

Hangar sends no usage statistics and no error report unless you accept them, each on its own
(see **Usage statistics** and **Automatic error reports** below).
Your workspaces, the board, the memory and the statistics stay on your machine:

- each workspace's board is in `.hangar/board.json` in the project. Hangar keeps it out of
  `git status` through `.git/info/exclude`, unless you commit it yourself;
- the app state and the memory are in the app's data folder;
- Hangar computes agent statistics from local transcripts. Statistics sync is off by
  default. You can turn it on in **Settings › Account** on every signed-in plan,
  including Free. It sends totals by day, model and project name, uses no credits
  and is separate from the usage reporting below. Enterprise policy can restrict
  sync and relay access.
- the MCP API listens on `127.0.0.1` only, behind a token that changes at each launch;
- [Hangar Mobile](mobile.md), which you can turn off, listens on `127.0.0.1` too, and
  only your own devices reach it, through Tailscale or through the end-to-end encrypted relay
  described below.

HangarAI itself only goes online in these cases:

- **Usage statistics, only if you accept them.** One line at the foot of the
  first screen, or, if you leave it there, one card after your first agent's first answer,
  asks for both the errors and the features you use: « Accept » for both, « No thanks »
  for neither, « Choose » to set each one. (The classic window asks at the first launch, with
  Accept and Decline.) If you already answered about the errors, you are not asked again and
  your statistics stay as they were. Until you accept, nothing is sent; if you
  decline, nothing is sent at all, not even that you declined. You can change your answer
  at any time in Settings › Privacy. With your yes, the app sends to
  [PostHog](https://posthog.com) Cloud, in the European Union, which features you open
  and use (the views, the tiles, orchestration, Cloud Builds, dictation, images, kits,
  Mobile pairing, the sheets), which kinds of agents you launch (Claude Code, Codex,
  OpenCode, Antigravity, Hangar Harness) and in which role, which first steps you got through
  (signed in, an AI ready, a first project, a first message, a first answer), that Hangar was
  used on a given day, the app's version, system, processor and
  language at each start, the update applied, and errors by their code. Each of these is
  a fixed word or a version number ([the event plan](../native/analytics.md)): your code, prompts,
  messages, file and project names, paths, URLs, window titles, account, email and
  plan are never sent, and the app refuses any value outside the list before it
  leaves. The events carry a random id drawn when you accept and forgotten when you
  decline, which nothing ties to your account or your computer; PostHog is
  told to make no profile of you and not to locate your address, and the project
  discards the address. Events go in small batches in the background; offline, they are
  dropped, never kept for later. Setting `DO_NOT_TRACK=1` or `HANGAR_ANALYTICS=off`
  turns them off whatever you answered.

- **Automatic error reports, only if you accept them.** The app asks once « Tell us when something
  breaks? », with No thanks and Send the errors. With your yes, an error it meets (a crash, an agent
  that did not start, a problem shown in red, an update that failed) reaches HangarAI's own server
  (`account.hangarai.dev`) by itself: its message, with paths, addresses, emails, keys and the names
  of your projects and accounts taken out, its place in our source or, for a crash, the name of the
  program or library file it happened in (never its folder), how many times it happened, the
  app's version, your system and the kinds of shell and agent ([the full list](../native/error-reports.md)).
  Never your code, prompts, messages or what your files hold. It goes under a random number drawn at
  your yes and forgotten at your no, tied to neither your account nor your computer, and is deleted
  after 90 days. While you have not answered, the card of an agent that did not start can send that
  one error. Settings › Privacy shows the last reports word for word and turns them off;
  `DO_NOT_TRACK=1` does too, whatever you answered.

- **Bug reports, when you press Send.** Settings › Report a bug sends HangarAI's own server
  (`account.hangarai.dev`) what you wrote, the address you gave for a reply if you gave one, the
  app's version, your system, the agent you work with, the window's size, the app's language and
  the computer's hash described below. Two switches, off until you turn them on, add a picture
  (the one you choose or paste; in the classic window, a capture of that window) and the last
  lines the app logged since it started, 400 at most. Both are shown exactly as they leave.
  Keys, tokens, passwords, email addresses and your folders are masked in your words and in the
  log; nothing inside a picture is, so look at it first. Offline, the report waits on your
  computer and leaves later. The server keeps it 90 days. In an organization with Zero-Cloud on,
  nothing is sent: you copy the report for your own team instead.

- **Your account and its plan.** HangarAI is paid from 3.0, after a 14-day trial; installs of
  2.5.1 and earlier get a free plan. You use it with a HangarAI account, opened by signing in
  with GitHub, which holds your plan, your credits and the computers you signed in on, with no
  limit on their number. The app asks HangarAI's account server (`account.hangarai.dev`) what
  your account is on, and it sends nothing about how you use it. The server answers with a
  signed answer that says whether HangarAI may be used, on which plan and until when; the app
  checks the signature, and that the answer is meant for your account and this computer. What
  the app sends:
  - **at launch, once you are signed in, then while the app runs** (every 10 minutes during a
    trial, every hour otherwise, and when your account changes, a purchase for example): the
    account's device token, a random number drawn for that question, the app's version, a hash
    of the computer and a second signal of it. For the free plan of an earlier install, the
    first question also carries what that version left in its data folder: each file's name,
    size and dates, the date that folder was created, and a SHA-256 of the files' names and
    contents, never what they hold;
  - **the computer's hash** is an HMAC-SHA256 of the identifier your operating system keeps for
    the computer; the identifier itself never leaves the PC. It ties the computer your account
    lists to the one you signed in on, and keeps the trial to one per computer. **The second
    signal** is an HMAC of what the system says of the computer (its name, model and
    processor; on a Mac, its serial number and model), keyed by the computer's identifier, so
    the server can neither tell what the computer is nor link two computers. The server counts,
    per account and per day, how many computers and addresses an account is seen from, to
    notice an account shared by many people, and forgets them the next day; a flag is read by a
    person, and nothing changes for you because of it;
  - **the answer, kept on your computer**: each answer that lets the app open is kept beside
    the device token, in the system's keychain or, where there is none (a server, a build
    machine), in the file `cloud-device-token` of the app's data folder, readable by you alone.
    It lets HangarAI open for up to 72 hours when the server cannot be reached, never after a
    refusal; it is deleted when you sign out;
  - **when you sign in without a browser** (`hangar-ai account sign-in`): the computer's name,
    its system and its hash, and a hash of a secret the terminal keeps to itself. The link
    it shows, as a QR code too, works once, for ten minutes. The page that asks you to connect
    it says the IP address it asks from, which the server keeps in memory for those ten minutes
    and writes nowhere;
  - **when the answer or the app fails its checks** (an answer altered, signed by another key
    or meant for another account or computer; an executable that does not match its seal): a
    report with the account's id when there is one, the app's version and a reason code, and
    nothing else. The server keeps reports 180 days.
- **The server stores**, for your plan: which one, how it was given and its dates, the payment
  provider's id for its order or subscription; for each computer, its name, system, the
  computer's hash and when it was linked and last seen (you rename or sign out each one in
  Settings › Account or on hangarai.dev/account); and, to give a trial or a free plan only
  once, hashes of what each was given for, which outlive the account and do not say who you are.
  **Deleting your account** deletes its plan and its credits; a subscription is cancelled first.
- **Credits and purchases.** Dictation, hosted image generation, share links, Cloud Builds
  and hosted nodes [use credits](features.md#hangarai-cloud). Settings ›
  Account reads the balance from the account server with the device token. To buy, you sign
  in with GitHub, and the app or the site asks the server for a checkout (your account's id,
  the offer, and a referral code if you typed one), then opens it in your browser. The payment is
  handled by [Stripe](https://stripe.com), the merchant of record, under its own privacy
  policy. The server counts how many credits each hosted request used, never what it
  processed.
- **Dictation.** The audio you record, the language if you set one and your list of words are
  sent to HangarAI's account server, which has the model chosen in Settings › Voice write them:
  Microsoft's (the default), ElevenLabs' or Mistral's, through
  [OpenRouter](https://openrouter.ai), or Whisper, at [Groq](https://groq.com), which also
  writes when the chosen model does not answer. None of them receives your account, your
  computer or your IP address, and the audio is rebuilt without its tags or file name first.
  Neither the server nor Hangar keeps the audio or the text, and the providers used commit to
  keeping neither; the server writes down only what billing needs. Meeting notes are written
  the same way. Their summary is written by Claude Code, if it is on the computer, with your
  account; otherwise key sentences are picked on your computer.
- **Agents' steps in plain words** is off by default. When you turn on *Describe agents' steps
  in plain words* in Settings › General, the commands your agents run in a conversation you or
  your phone look at, and the agents' own notes about them, go through HangarAI's server to
  [Groq](https://groq.com), which writes one short sentence for each group of steps. Before
  they leave your computer, they are cut short, and passwords, keys, tokens and the values of
  variables are taken out. The output of commands, your files, your messages and the agents'
  answers are never sent. Neither the server nor Hangar's logs keep the commands or the
  sentence; the server writes down only the account's id, the size of the request and whether
  it worked. The sentences are kept on your computer. Turn the switch off to stop: nothing more
  is sent.
- **Image generation**, when an agent draws or edits an image for you: the prompt, and the
  image to edit, go through HangarAI's server to [fal](https://fal.ai), in the United
  States, which is told not to keep them. The image comes back to your computer; the server
  writes down only the account's id, the credits it took and how many images it drew
  that day.
- **Share links**, when you or an agent publish one, after your OK: the files go to
  HangarAI's storage in the EU (Cloudflare R2) and stay there until the link expires, then
  are deleted. Anyone with the link can open them.
- **Cloud Builds**, when you run something in the cloud or a workspace checks its deliveries
  there: the project's files go to a machine rented in Europe for your job alone, a CPU one or
  one with a GPU (Vast.ai's Secure Cloud, certified datacenters), and are wiped with it;
  elsewhere only for a run you send there. The cache of your dependencies is encrypted and
  kept 14 days ([Cloud Builds](cloud.md)).
- **Hosted nodes**, when you keep a workspace running in the cloud: your workspace goes over
  SSH, straight from your computer, to a server rented for you alone at Hetzner, in Falkenstein,
  Nuremberg or Helsinki. HangarAI's server holds the session's record, never your code. At the
  end, the work is brought back over SSH, or parked in Cloudflare R2 in the EU, sealed with a
  key only your computer holds, and deleted once restored, or after 7 days
  ([Hosted nodes](hosted-nodes.md)).
- **Hangar Mobile from anywhere** is on by default, on every signed-in plan, including Free, without
  spending credits; Settings › Mobile turns it off. Where it was never on, an update turns it on and
  says so once, with a button that turns it off there and then. If you turned it off, it stays off.
  Your PC and your phones connect to a relay on HangarAI's account server, which passes their
  traffic along. That traffic is encrypted end to end between your devices, with keys the
  server never has: the relay cannot read your projects, messages or files. It sees when your
  devices connect and disconnect, the size and timing of what they exchange, the IP addresses
  they connect from, the account your PC uses, and which phone asks for which of
  your computers. It stores none of this: nothing is written
  to disk or to logs, and it is gone when the connection closes. A phone that uses
  the relay without Tailscale runs the Hangar Mobile web app the server serves: the encryption
  protects your data from the relay, but you rely on that app being the published one. To keep
  the server out of the picture entirely, pair over Tailscale.
- **The phones signed in to your account.** For each, the server stores its name, its system, an
  identifier the app drew at random, a hash of its token, and when it signed in and was last
  seen, until you sign it out (on the phone, from a computer or on hangarai.dev/account) or
  delete your account. It is what says which phones are yours: a phone that joins is told on
  your computers and your other phones.
- **Your computers** is on by default on every signed-in plan, including Free. Turn off
  *Show to my other computers* in Settings › Computers to hide this computer.
  Each visible computer connects to the same relay so your other computers can list it. The
  relay sees each computer's name and system and when it is connected, and tells them to
  your account's other computers and nobody else. What two computers say to each other is
  encrypted end to end with keys they agree on by themselves, being signed in to the same
  account: the relay sees its size and timing, and the IP addresses they connect from, and
  keeps none of it. The account server is what says which computers are yours. With no code
  between them, it could introduce one of its own: we do not, and any computer that joins is
  told on the others and on your phone
  ([Your computers](computers.md)).
- **Updates.** It checks the GitHub release feed for a new version, downloads it from there
  while you work (not on a connection your system says is metered), and installs it the next
  time you open HangarAI, or when you ask. Only when the feed and the build are signed with
  HangarAI's release key.
- **[Agent CLI version checks](cli-updates.md).** After the local window
  opens, both interfaces check installed tools in the background. Hangar reuses public
  release metadata cached locally for less than six hours. **Check again**
  in the Agents settings and update attempts (including an automatic retry
  after sessions close) request fresh information. Hangar uses HTTPS to
  ask `downloads.claude.ai` for Claude Code’s latest or stable channel,
  `registry.npmjs.org` for the latest `@openai/codex` and `@opencode/cli`
  releases, and `antigravity-cli-auto-updater-974169037036.us-central1.run.app`
  for the Antigravity manifest for your operating system and processor
  (including the musl variant when applicable). Harness is checked locally.
  The publisher sees the public resource requested, your IP address and
  ordinary connection information. Hangar includes no installed version,
  account, project, path, prompt or machine identifier in those requests.
  Installation requires a click or **Automatic updates**, a separate choice
  saved only on this computer and off by default. An update uses the tool’s
  updater or npm to download software. The tool may contact its provider
  to refresh the model list afterward.
- **Live data.** So that a wrong sentence, a Codex release that stopped working or a service in
  trouble can be dealt with without a new release, the app fetches a small signed file, the
  *pack* ([live data](../native/live-data.md)), from the public repository
  `hangar-ai/live-data` on GitHub and from HangarAI's account server (`account.hangarai.dev`),
  which copies it from there after checking it: at launch, then every 30 minutes while it
  runs. Each request carries the app's version (`User-Agent: Hangar/<version>`) and nothing
  else: no account, no plan, no computer identifier, no usage. The file is the same for
  everyone, public, signed by a key that never leaves its author's computer, and checked by
  the app before it is used; it holds values for things the app already knows (texts, lists of
  versions, switches), never code. A file the app cannot verify is ignored. The server keeps
  no record of who asked.
- **Discord.** Rich Presence talks to your local Discord client, and only if you turn it
  on. HangarAI on Discord, once you set it up in Settings › Discord, posts what your
  orchestrators and workers do and say, their cards and the files agents share to your
  Discord server, through Discord, which can read them. The bot's token stays in HangarAI's
  data folder, readable by you alone.
- **Hangar Mobile notifications.** Once you turn them on on a phone, the PC sends them
  through that phone's push service (Apple's, Google's or Mozilla's), encrypted for that
  phone alone, so the push service cannot read them.

The [privacy page](https://hangarai.dev/privacy.html) says what the account server stores
and how long. The agents you run talk to their own providers under their own settings.
Hangar does not change that.
