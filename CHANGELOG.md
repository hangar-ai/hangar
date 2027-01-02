# Changelog

What changed in each HangarAI release (Hangar.AI until 2.4.5), newest first. The format
loosely follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow
[Semantic Versioning](https://semver.org/); before 1.0.0, a minor version could
change behaviour as well as add to it. The 0.x history is grouped by minor version.

Every release, with its installers, is on the
[releases page](https://github.com/hangar-ai/hangar/releases).

## [Unreleased]

### Changed

- iPhone app, at its next version: the same **Sign in** button, all your computers in it, and notifications from each one you have opened.

### Fixed

- **iPhone app: a conversation you read further up no longer runs past by itself.** Older messages come in above while what you read stays where it is, and the terminal's screen no longer goes back to its end under your finger.

## [3.10.0] - 2027-01-02

### Added

- **Your exact words reach every agent of the team.** Each worker reads what you wrote that led to its task, word for word, with your pictures, beside what your orchestrator made of it, and yours win when the two differ. The reviewer reads the same. A document you pasted is given as one, never as an order, and the keys and passwords HangarAI recognizes are hidden. A card you make by hand carries none of it. Your orchestrator is told when a point of your list has nobody, or two tasks, and a worker's question about another one's file goes to who has it.
- **Hand the work over to another agent without explaining it again** (Hangar V4). From Claude Code to Codex or back, the new agent starts with what you asked, word for word, your decisions, the steps, the files changed, the last commands, the pictures and the end of the conversation. It is taken from the transcript, with no paid call, and your keys are hidden. One line says who took over, and a click shows exactly what it was given. If you allow it, another agent also takes over by itself when one reaches its limit and no other account of yours can go on: « Always » on the card, or Settings › Accounts, where you choose the order and whether the first agent has its work back at its reset. Permissions never widen, and the two never run at once.
- **Your skills, in every agent** (Hangar V4). Settings › Skills lists every skill you have, says what each does and which of your agents have it. « Give to all » hands the « How we publish » you wrote for Claude Code to Codex, OpenCode, Antigravity and Hangar Harness. Add one from a GitHub address, a folder or a zip: you see what it holds and where it comes from first, and nothing of it is run. Turn one off for a project and its agents start without it, workers included; the page says which agent cannot be told. Your project's rules files are beside them, with who reads which. See [Your skills](docs/guide/skills.md).
- **Change agent, account or conversation without losing anything** (Hangar V4). In the chat, another agent takes over at the end of what the first is doing, or now if you say so, and « Back to the conversation before » brings the other one back. « New conversation » and « Past conversations » are at the top. You see the real name of the account an agent works on, and why when HangarAI changed it. Permissions have four words, the same everywhere, that every agent holds to; after a change, HangarAI says who keeps the old setting and restarts them on their conversation.
- **HangarAI is up to date before it opens.** It fetches the next version while you work, without crowding your connection. The next time you open it, a small window says « Updating HangarAI » and where it is, then HangarAI opens in the new version, without a click. While it runs, it still waits for yours: a click then shows the same small window, and your agents keep going. If the network goes, the download is too long or the new version does not start, HangarAI opens as it was and says why in one line.
- **Compile on your own machines, not only on a rented one.** `hangar-ai run -- <command>`, or an agent that asks for it, runs a build or your tests on whichever of your computers and servers has room, with no credits. Only the files that changed are sent, the output comes back live, and the machine keeps what it built for the next time. If it goes away in the middle, the run starts again on another one and says so. A workspace's delivery checks can go there too (Orchestration settings, « Checks run on »: « My machines »), and the runs are listed with your Cloud Builds (Hangar V4).
- **A worker can run on another of your machines** (Hangar V4): a server or a linked computer. Ask your orchestrator, or let HangarAI send it there when this computer has no room left. You follow it here, live, and its work comes back to be checked and merged as usual. If the machine goes away, the worker goes on when it is back.
- **Your projects on Discord, made again from the start** (Hangar V4 too). Link your server in three steps in Settings › Discord: HangarAI turns on what the bot needs, finds your server and asks « is it you? ». One pinned home message says what waits for you, what runs and what is finished. Each project's channel reads like talking to someone: the answer first, with its pictures and files, the work folded in one line. A permission, a question, a plan or finished work is answered in one tap, and you are mentioned for nothing else. A server you had linked keeps its channels and conversations. See [HangarAI on Discord](docs/guide/discord.md).
- **Unblock a task of another computer from here** (Hangar V4). A task held until you do your part, in a project of another computer or of a server, has the same « Unblock » button as one of here: in « Needs you », on Home and on its card. If HangarAI is too old there, the card says to update it.
- **Your computers says what each machine is and how busy it is** (Hangar V4): its system, its processors, its memory, and the agents and builds running there. Two switches say what Hangar may choose it for by itself, agents and builds. A server that already runs something for others says so once, with « Give half ».
- **A preview that follows, and that you can copy from** (Hangar V4). What an agent shows no longer takes your keyboard nor the place of a pane you made large. A text, a page, an image or a 3D model reloads by itself when its file changes, where you were in it. Select its text with the mouse and copy it. An agent can show the site it has just started, « Dev servers » finds the ones that run on your workers' ports and on those you added for your phone, and one you started stays in sight with its « Stop ».
- **Your phone sees all your computers at once** (web app). « For you » is one list for every computer and server, each card says where it is, and one that is off is named rather than counted. « Turn on notifications » is for all of them, and each notification says which computer it comes from. On Android and in a computer's browser, « Allow » and « Deny » are on the notification itself, for that one request; an iPhone shows no buttons on a web app's notifications, so a tap opens it. An agent stopped by its limit goes on with another account, or waits, from its card. « Open the app » shows what an agent builds, or says that Tailscale is needed. And you can write to the project manager before it is open.
- **Hangar Harness has what you set in Claude Code, on every provider** (Hangar V4). Your MCP servers, the workspace's kits and your `/` commands work on a ChatGPT or a Google account too. A `/` command acts instead of being read by the model, « Always allow » is kept until you take it back with `/allowed`, and « Automatic » works by itself and asks before it sends something out or deletes a folder of work. After a restart, another provider still knows the conversation, and « Resume a conversation » says which account each one is from. Chosen as the reviewer, Harness is the one that reviews.

### Changed

- **A server's first contact is asked about in HangarAI, no longer in a terminal.** Add a server: HangarAI shows its fingerprint and asks « Is this really your server? ». « Yes, continue » connects it. Nothing answers for you, agents included. A server whose key changed is refused, in red, with what it means.
- **What a server prints on arrival is no longer mixed with a command's output** when an agent runs one there: its welcome message is left out.
- **A worker sent to a server waits for another git there, with the most recent Git too.** Git 2.53 no longer says that a branch is held for a moment, and the send failed at once.
- **A server's address can no longer carry an option for `ssh`**, however it is written, and nothing a server prints can slip a command into the one HangarAI tells you to run.
- **Hangar Harness asks before it reads your keys.** Reading, listing or searching in `~/.ssh`, `~/.gnupg`, `~/.aws` or a folder like them, with a tool or a command, asks you first and names the folder, unless you chose « Allow everything ». It holds for Claude Code run by Harness and for the agents an agent starts. `git push` or `ssh` ask nothing more. Codex, and the other agents in their own pane, do not have it yet.
- **You accept a delivery, or you ask for a change**: the same two names in « Needs you », on the Orchestration page, in the notifications and in the web app of the phone. « Merge » is only said where Git itself is shown.
- **A question asked beside a conversation, and a meeting's summary, count for much less on your Claude limit.** In Hangar Harness, a side question had the account count the whole conversation again at the full price: it now asks in the conversation's own terms, so that the account can read back what it kept. A meeting's summary is asked of Sonnet with the transcript alone, no longer of your largest model with a session's tools and instructions around it.
- **A small task handed to a Claude Code helper runs on Sonnet**, not on your account's largest model, unless the agent that hands it over names another or your launch command does. And your orchestrator is no longer woken for news it has nothing to do about: it reads them with the next ones.
- **The team's settings are all on the Orchestration page** (Hangar V4). Whether a delivery merges by itself or waits for your go, who reviews it and on which model, the workers' accounts with their priority, their effort, and their model picked in a list instead of typed: what you chose in the classic window shows as it is. Checks in the cloud say what they cost there. Three settings are gone, and every project now has HangarAI's own: how many deliveries are checked together, what counts as a risky change, and the shared build cache. A project's memory follows its folder when you change it, has a limit of its own and says when it is nearly full, and a note whose title is already taken asks before it replaces the other.
- **Your other machines say what is true** (Hangar V4). The column says why a computer cannot be reached (no internet here, it ended the session, signed out, asleep), with the button that goes with it. What an agent shows from a server or another computer opens where you are, a page with its pictures. The project manager hears of what waits on every machine. A rented server is stopped or extended instead of removed, and while something rented runs the bottom of the window says what it has cost. A computer opened once from afar goes back to sleep, a server can be renamed and its address corrected, and removing one asks what becomes of its agents.
- **Each conversation says what it is about.** A conversation has a short title from its first message, without « Can you… », then, a moment later and once, the title its agent gives it: the same in the lists, the search, a past conversation, your phone and Discord. The name you give it always stays. Nothing is asked of an account at its limit, and nothing is paid by the word.
- **An agent at its limit goes on by itself, on the right account** (Hangar V4). With no other account to take over, it goes on when the limit resets, and its card says at what time. HangarAI has to be open then, or opened again within the hour, the computer asleep or not: later, nothing goes on without you, and the card has « Continue ». « Don't resume » on that card, on the phone too, has the agent wait for you, and its whole team with an orchestrator. The choice of an account counts what your other computers used, and accounts are matched by their sign-in, never by their name. Antigravity changes account like the others. « Sign in again » opens the account that needs it. HangarAI updates the agents' programs it installed itself, on Linux, macOS and Windows, and says nothing of those it cannot.
- **Closing a pane no longer stops its agent** (Hangar V4). The cross hides the pane and the agent goes on; « 2 hidden » at the bottom brings them back in one click, and « Stop » is in the pane's menu. « Send to all » never types into a question any more: it keeps the message until you have answered, and says for whom. Back too: go to project 1 to 9, move between panes with the arrows, run a saved command by shortcut, put a project to sleep, stop the whole team.
- **Left open, HangarAI lets your computer rest** (Hangar V4). Your conversations, the board, your rented machines and what your agents do are followed as they change instead of being looked at every two seconds: next to nothing runs when nothing happens, and what is new shows sooner.
- **Hangar Harness is lighter on your computer.** A search through a project's files takes less than half the processor it did, and each agent starts with a handful of threads instead of one per core.
- **`/compact` takes what you want kept, on a model by its API too** (Hangar Harness): `/compact the ports we chose`. It can be stopped, and the conversation is then as it was. `/btw` and a question answers it on the side, without the agent being told of it.
- **Your orchestrator knows what is left on your accounts, with nothing to set.** It sees each account signed in here, what is left of its five hours and of its week, when they come back and how old the reading is. When one runs low it sends the next worker to another of your accounts. It takes another agent only if your team already runs it; otherwise it tells you in one sentence and goes on.
- **Fewer settings.** One switch keeps the computer awake, « Stay awake when it works or is driven », in Settings › General, instead of three; if you had turned one of them off for the agents or for who drives it, it stays off. Agents and workers always come back after a restart, and how HangarAI follows each agent is no longer yours to adjust: those seven switches are gone, all on. How many deliveries are checked together and how many changed lines call for a review are HangarAI's to say too; the paths you had asked to have reviewed still are. The page « Sessions » is called « Agents », and the version and the way to the classic window are at the foot of General (Hangar V4).
- **« Report a bug » can carry a picture and the log again** (Hangar V4). Choose or paste a picture, add the log, and see both exactly as they leave. Nothing is ticked for you, in the classic window either. Where an organization allows no cloud service, nothing is sent and the report is copied instead.
- **On Android, HangarAI is the web app on your home screen.** It knows your account and all your computers, and it notifies you. The site and the settings lead there.
- **What the free plan has is said right**: your phone, your computers together and their synced statistics are part of it. The account page no longer promises a trial to an account that already had one.
- **A Claude account lasts longer with a team.** Each agent is sent less that it has no use for: a worker is told of the workers who share its files, not of all the others twice, an orchestrator reads a shorter board and asks for the rest when it needs it, and a reviewer gets the change without what the other tasks own. Tools that nothing in Hangar Harness can use are no longer sent with each request.
- **A red check no longer holds up the whole team.** When finished tasks are checked together and the check fails, HangarAI starts with the one the failure points at (its file, its test, what it is built from) and tries the others without it: when it is the one, a single run names it, instead of one for each half. The others are done as soon as the check passes without it, and only a delivery seen to break the check is ever taken back. The card says what failed, which one is suspected and what goes on, and your orchestrator is told the line that failed, no longer a warning of a step that passed.

### Fixed

- **Opening HangarAI again no longer uses your plan by itself.** An agent cut in its work over an hour ago does not go on alone any more, and an agent found idle no longer wakes its orchestrator, which then sent the whole team back to work. The conversations are there, and one card for each project says since when it is stopped, with « Continue », on the phone too. What agents and HangarAI had to say waits for your next message. After an update, a crash or a restart less than an hour ago, agents go on by themselves as before, and so does a night you left running.
- **An agent that goes on after a restart or a limit says so in your language** (Hangar V4): « You told it to go on ». The conversation showed the instruction written for the agent, in English.
- **No black window flashes on Windows.** Every program HangarAI starts by itself, as it opens, for a sub-agent on OpenCode or for a project's git, stays out of sight.
- **Codex no longer signs you out when your computer is slow to start.** When a sign-in is due for renewal, one agent of the account renews it and the others say they wait. Past 20 seconds they all left together, and two of them could spend the same sign-in, which then had to be done again. They now wait until it has started and renewed it, a minute and a half at most. With no network, they leave one at a time a few seconds apart, and all at once when the sign-in is refused for good.
- **You are no longer asked to allow a link your organization forbids.** When it keeps everything out of the cloud, an agent that wants to share a page is refused at once, with your organization's name.
- **A worker started again is still the worker of its task**, on another account or by hand. Its orchestrator could no longer write to it (« No worker runs … now »), its deliveries were no longer noted, and what it used after the restart was missing from the task's cost. Workers already in that state are found again when HangarAI starts.
- **A question left open when you close HangarAI is still there when you open it again**, with its choices, from your orchestrator as from a worker. The agent used to be told to carry on, and went on without your answer. It now waits for it, and what the rest of the team has to say waits behind it. OpenCode does not have it yet.
- **A first name already taken no longer stops a worker from starting.** With two projects at work, an orchestrator that gave its worker a name another agent had was refused, and the task was not started. The worker now takes the next free first name, and its orchestrator is told which. A name you chose yourself still waits for your word.
- **No more red « didn't start » when your orchestrator picks a task whose files another worker has.** It is told and picks another; there was nothing for you to do.
- **Lines you had already read no longer come back as new** when HangarAI is closed or updated while an agent is writing.
- **Signed out, a message from your phone to an agent of another of your computers waits like the others**, instead of leaving without an account.
- **« Allow » never goes to a command you have not read.** When an agent waited on two commands at once, a second press on the first could allow the other one. It is now refused, and the other command shows next, to be read and answered.
- **Signed out means signed out everywhere.** When you sign out while your agents work, they finish what they were doing, and nothing new starts until somebody signs in: not from the phone, not from Discord, not from a command typed in a terminal. A locked keychain or a lost connection still signs nobody out.
- **An invitation accepted on the site counts when you create your account from the app.** Sign in with the same browser within its 60 days and whoever invited you is remembered, with your 1,000 credits at your first payment: there is no code to type. An account you already had is left as it is.
- **Escape closes the list of models on Home and on the first screen** (Hangar V4), as it did in a chat: before, the list stayed there, and on the first screen Escape closed the whole screen.
- **What is new no longer covers a card that asks you something** (classic window): after an update, « Your phone can open this computer » waits until you have answered an agent that wants to clone a repository.
- **Driving a computer still on a version before 3.8 no longer cuts for two seconds every five minutes**, when the two were linked with a code. It links the other way by itself once it is updated.
- **A computer that joins your account is told at once**, with « It's not me »: it no longer waits behind « Your phone can open this computer » after an update.
- **« Read 2 files » is in your language** (Hangar V4): in French, the chat says « 2 fichiers lus » and « 3 fichiers modifiés ».
- **« Automatic » asks before it sends or throws away, however the command is written** (Hangar Harness). `curl -sX DELETE`, `curl -sd @file` and the like went ahead without a question, as did `git restore` and `git checkout -f`, which lose what you had not committed. They ask now; what only reads, or only takes a file out of the next commit, still goes ahead by itself. « Always allow » on one of these covers that exact command.
- **Alt and a digit opens a project on every keyboard** (Hangar V4). On a French keyboard the keys of the digit row answered only with Shift. The next and previous pane, and a terminal's text size, answer to their shortcuts on Linux and on a Mac too, and Settings › Shortcuts shows the signs your own keyboard has. On Windows, a letter typed with Alt and the numeric keypad no longer changes project. And « Dev servers » says that a server runs only when it is this project's: another project's on the same address is said to be in the way.
- **What waits for you is one number everywhere** (Hangar V4). Home, « Needs you », each project's line, the menu of the window's title, the status bar and the icon near the clock count the same things, each once: a delivery is no longer counted again with its agent. An agent at its limit that starts again by itself is not counted; one that only you can move is.
- **A project whose agent could not be installed waits for you on Home too** (Hangar V4), with why and the button that tries again, instead of « nothing is waiting for you ».
- **What is new waits until you have finished writing** (Hangar V4): it no longer opens while you rename a project or fill in a field, where it took the keyboard and closed at Enter. In a narrow window, its picture is no longer cut on both sides.
- **An answer you are typing stays** (Hangar V4) when something is written on its task meanwhile. When the question itself changes, a line says so.
- **A double click on « Allow once » allows one request** (Hangar V4), never the next one, which you had not read, even when it is another agent's: a card that takes the place of the one you answered waits half a second before it takes a click.
- **In a small window, the Settings' cross is no longer under the window's own** (Hangar V4): closing the Settings could close HangarAI. The other sheets leave the window's bar free too.
- **A project HangarAI creates is a Git repository from the start** (Hangar V4), with a first version your workers can start from. HangarAI's own files never go into your commits, and a folder you open yourself is left as it is.
- **What you just picked wins** (Hangar V4): choosing ChatGPT for a new project no longer starts it on the agent of your settings.
- **Fixes found by using 3.10 like a new customer** (Hangar V4): refused sign-ins say why; a folder can be typed where the system has no chooser; a question that still waits is no longer called unanswered; Git's Worktrees no longer lists HangarAI's check folders; an agent's role and a few English words read in your language; an action stops with the turn that failed; a GitHub kit address works without « https:// »; « Send to all » is found in the palette; past conversations are called conversations, no longer sessions.
- **An agent goes on with its conversation when you reopen HangarAI after an update or a crash** (Hangar V4). Since 3.8.0, an agent that kept working through one could start on an empty conversation the next time you closed and opened HangarAI: a conversation begun since the last launch was lost from its pane, or the one before a new conversation came back.
- **Agents started after days with a big team survive an update again.** The small program that keeps your agents going while HangarAI closes or updates held on to a file for each agent already gone, until it could take no new one. It lets go of them at once, and has room for many more.
- **Your keys do not leave in the address of a page** (Hangar Harness). An agent that reads a page, or calls an MCP tool that only reads, asks first when a key of your project is in what it would send, unless you allow everything. In « Automatic », it also asks before it changes what Git or your agents obey, whatever the command, and before it runs a script it has just written that sends something out. Your own scripts run as before.
- **A locked keychain no longer signs you out.** When your computer's keychain is locked, or falls while several agents start at once, HangarAI goes on with the sign-in it already read. One line says that the keychain is closed, with « Open », and everything goes on by itself once it is. Nothing asks you to sign in again, and no account is dropped. On Linux, HangarAI no longer brings GNOME Keyring down, and its Codex agents start a fraction of a second apart so that they do not either. On a Mac, access you refuse is not asked for again until you press « Open ».
- **Your agents' daily budget holds in the terminal too, and on all your computers** (Hangar V4). A cloud run an agent types in its terminal follows the same budget and the same question as its other runs, and only you accept the terms of use; what you type yourself starts at once, as before. The budget is your account's: two computers share it. It starts at 200 credits a day if you never chose one, and the question can raise it to what a build holds. If you had set it to exactly 100, what it used to start at, set it again in Settings › HangarAI Cloud.
- **Your organization's rules hold until it changes them** (Hangar V4). An agent it does not allow is grey in every menu and does not start, Hangar Harness has its own box, and « Allow everything » is gone where it is not allowed.
- **Choosing an agent that is not installed no longer empties the conversation** (Hangar V4). HangarAI says it is missing before anything changes, with « Install » beside it, and hands it the work once it is there. An agent is no longer told the role of the one before it either.
- **Each project has its own night** (Hangar V4). What you write for one is no longer offered in another, it is still there after a restart, and « Start the night » names the project it starts in. A wrong field says why beside it and over the button. In the chat, a night reads in your words (« The night is on », « You ended the night »), no longer in the agents' instructions. In a small window, the folded agents no longer cover « New conversation » and « Past conversations ».
- **A message sent while your account is signed out keeps its place in the conversation**, above the error, and no longer hangs under everything once you are signed in again (Hangar V4 and both phone apps, with Hangar Harness). « Retry » sends that message, no longer the one before it.
- **No message stays for ever with nothing to click** (Hangar V4). One its agent did not read says so, with « Send again », Edit and remove; it is still there after a restart.
- **A delivery is no longer taken off its branch because its check could not run.** A check stopped while it still waited for its turn, or killed because the computer ran out of memory, says so instead of « failed ». The first is tried again until it runs, the second once when there is room, and you are told once if it lasts.
- **A worker that does not start says what failed and what to do**, no longer a folder's path first (Hangar V4).
- **Signing in to an AI that fails says why in plain words** (Hangar V4): the page closed too early, a code not accepted, no network, no subscription. What its program said is one click away.
- **Git never leaves you stuck** (Hangar V4). When you and the server both moved on, or files are in conflict, the page says so in plain words with a way out: « Merge the two », « Continue », or « Have an agent resolve it ». « Stage all » leaves files in conflict aside and names them, « Compare » starts from your main branch, a line can be commented in Changes too, and a remark not sent is still there after a restart. A push from another computer shows how far it is and can be stopped, a worktree you make gets the project's setup, and a click on the branch's name opens Git.
- **One true figure in Statistics, on every screen and every computer.** A day is never counted twice when your main model or time zone changes, and what was is put right at the next sync. « 90 days » and « All » no longer shrink when Claude Code deletes old conversations. A worker's work counts for its project, two projects of the same name stay two, and Antigravity is no longer counted as Claude Code on your phone. The sync is asked once for your account, and each computer says when it last sent.
- **Nothing that waits for you can be missed** (Hangar V4). « Needs you » and Home now also show your team's questions, whole, and the tasks only you can free. A command to allow, a question or a plan is answered right there, without opening the conversation. « Clear the list » leaves what still waits, a refused delivery says that it is being fixed, and you are always told when an agent waits for you: the setting is now only about agents that have finished.
- **Hangar V4 no longer risks stopping by itself after you switched to it from the classic window.** It went on writing to the window that had just closed, until its next restart.
- **Nothing starts without your say** (Hangar V4). « Open in the default app » shows a script or a program in its folder instead of starting it, and says so. « Give it to every agent », on a server the project declares or that you have not approved, first shows the whole command it will run.
- **Your organization's rules hold on your servers too** (Hangar V4). HangarAI sends them to each server as it connects and as they change, and the workers a server starts by itself follow them. A server that is still waiting for them starts no worker, and says why. One whose HangarAI is from before this version does not apply them yet: its card says so, with the button that updates it, and until then you and your agents start no new agent there from this computer. What such a server starts by itself follows the rules once it is updated. Without an organization, nothing changes.
- **Your account says what is really going on, and loses nothing.** A refused card says so, with one button, « Update my card », and nobody is sold a second subscription. A Free plan is never replaced by a trial because our server was down, and those it happened to get it back by themselves, until 2027-01-31. The credits page (Hangar V4) lists every file you keep in the cloud, with its price per month and « Delete ». A lost computer can be signed out from your account, and deleting the account first says what you lose.
- **Dictation and meeting notes do what they say** (Hangar V4). A dictation is never typed into a terminal an earlier one came from, one switch turns dictation off, shortcuts included, and Settings shows the shortcut you set. Meeting notes say their price before you record, record from your microphone in your language, go only to their own project's orchestrator, say who writes the summary, can be copied, and a deleted one can be brought back.
- **A delivery read by Codex can no longer start what the branch brings.** In a project you trust, a review by Codex took the settings, hooks and MCP servers found in the branch it was reading. It now leaves them all out.
- **On Discord, an answer is no longer lost with its files.** What cannot be sent with its pictures and files arrives without them and names them. The answer to a long piece of work is no longer replaced by the next one, a question whose task was deleted goes away, and a form a question cannot take says why, in your language, before it is sent.
- **A picture for a bug report, and a skill, on a Linux without a file chooser** (Hangar V4).
  The buttons did nothing and said nothing: the page now says so, and takes the path you paste.

### Removed

- **The film of your work** (« Export replay… »), from the classic window. Links already shared open until they end.

## [3.9.0] - 2026-12-30

### Added

- **Your usage on all your computers** (Hangar V4). Statistics has « This PC / All machines »: tokens, cost and active time added up, day by day, by machine, project and model. Turn on « Sync statistics » on each computer; each sends only its own totals, never a prompt, a file or a path.
- **Add an MCP server once, and every agent has it** (Hangar V4). In Settings › MCP servers, paste what the server's page gives: an address, a command, a `claude mcp add` line or its JSON. HangarAI tries it, says how many tools it has or why it does not work, helps with those that want a sign-in, and gives it to Claude Code, Codex, OpenCode and Hangar Harness. `/mcp` in a Harness conversation names the servers it has.
- **The kits of a project on another computer** (Hangar V4). The Kits page shows that computer's kits, and you enable, disable or install them there from here.
- **A file of a project on another computer opens whatever its size** (Hangar V4). You see it arrive, you can cancel it, and « Save » keeps it in your downloads. Before, a file past 20 MB was refused.
- **What breaks can reach us by itself, if you say yes.** HangarAI asks once whether to send the errors it meets: an agent that does not start, a crash, an update that fails. What leaves is the error's message, without its paths, names and addresses, where it is in our code, the version and your system; never your code, your prompts or your messages. The card of an agent that did not start can also send that one error. Settings › Privacy shows the last ones word for word and turns it off.
- **One question for what helps us improve** (Hangar V4). The question about errors also asks whether to share which features you use, in one line at the foot of the first screen, or in a card after the first answer if you left it there: « Accept » for both, « No thanks » for neither, « Choose » to set each one in Settings › Privacy. Nothing is kept or sent before a yes, and never your code, your messages or a name. If you already answered about errors, you are not asked again and your statistics stay as they were.
- **Add an MCP server without losing the conversation** (Hangar Harness). Ask the agent for it, or edit the file yourself: the project's card asks you when it must, and the server is there at your next message, with nothing to restart. Changed or removed, it follows the same way. One that does not start says why, in words you can act on, and the keys you give it no longer show in the arguments of your account's agent.
- **A long text opens whole, a piece at a time** (Hangar V4). The preview says which part you see (« the first 256 KB of 40 MB »), the end is one click away, and Find searches the whole file.
- **Extend a link from the Credits page** (Hangar V4). Each share link has « Extend », with its price said before you click.
- **A model turns in the panel beside the chat** (Hangar V4), as it does in its own tile.
- **Send your agents files of any size from your phone** (web app now, iPhone app at its next version). A long video leaves in pieces, straight to the disk of the computer that runs the agent, a server too. You see how much has gone, stop it when you want, and it goes on by itself after a lost connection. Your message no longer waits for it. A computer with an older HangarAI still takes 25 MB.
- **Answer every question from your phone, wherever the project lives.** A question on the board of a project on a server or another computer shows whole, with its choices.

### Changed

- **Dictation is there from the start.** A microphone in the writing box, and Ctrl+Alt+V anywhere in HangarAI, without a trip to the settings, for those who already have HangarAI too. Nothing listens before you press. To take it away: Settings › Voice.
- **What you tell your project manager counts as your own word everywhere.** An instruction it passes on arrives in the project as if you had typed it there, your approvals included, with your words under it: no agent asks you to say it again.
- **Home opens its conversation without a message** (Hangar V4). « Open the chat » is beside who the box speaks to, your project manager or a project; what you had begun to write stays in the box.
- **What agents share with your phone is kept by a rule you can read.** The last 20 files are always there; older ones, up to 200, as long as they fit in 2 GB. One big video no longer pushes out all the others. Saving a file has a « Stop » beside its percentage.
- **Hangar V4 is the version we recommend**, no longer a preview. The classic window stays one click away, with the same projects: Settings › Hangar version (before: « Experimental »).
- Hangar Harness and kits are explained in plain words, in HangarAI and in the docs.
- **An agent whose account stops it goes on by itself on another one.** With « Change account by itself » on (Settings › Accounts, before: « Switch accounts before a limit »), an agent at work that reaches its plan's limit, or whose plan ended, starts again on your account of the same agent with the most room, on the same conversation, and one line there says so. Several stopped together spread over your accounts. With none left, it says which one has room first, and goes on then. Turned off, nothing moves: « Needs you » offers the restart in one click.
- **A check runs as long as it needs, and you follow it.** No more time limit: only a check that is stuck is stopped, after 30 minutes with nothing written and nothing computed, and HangarAI says so. Its row, beside its worker and in the team's panel, says how long it has been going and what the last one took; a click shows its last lines, live, with « Stop the check », then « Check again ». Your orchestrator can do it too.
- **A worker shows from the click**: « Preparing its folder… », then the command that runs, with no 5 minute limit. If it does not start, you are told why.

### Fixed

- **Hangar Harness keeps to your rules, whatever the account.** With « Ask me », it asks before it changes a file, from its start and as soon as you choose it. On a Claude account, what you forbid in Claude Code's own settings holds, and your hooks run. The hooks written for Harness run on a Claude or ChatGPT account too; one that cannot is named at the start of the conversation. Hangar's own tools no longer stop a team to ask.
- **Opening a file in its own app no longer closes HangarAI on Windows** (Hangar V4). « Open in the default app », over a page or a file of the preview, could freeze the window, then end the whole program, when Windows or that app was slow to answer. HangarAI goes on meanwhile, and says so if the file could not open.
- **A page your agent made shows its pictures, videos and sounds** when they sit beside it (Hangar V4). What stays blocked is said once, with « Allow the network for this page ». On Linux, videos and sounds do not play inside the page: each opens in its own app, one click away.
- **A slow dev server is no longer stopped while it starts** (Hangar V4). You see since when it starts and its last lines, you can stop it, and the page opens when it answers.
- **Nothing is cut in silence** (Hangar V4). A log says how many earlier lines it leaves out and opens whole; a file the preview cannot show says why, with its size and the limit, and opens in your default app.
- **A click answers at once** (Hangar V4). « Stop » on a build, a kit's setup step and « Check for updates » each say what they are doing, then how it ended.
- **A full share limit says which one it is**, by how much, and opens the list where links are deleted.
- **Sign an account in again, and every agent it stopped goes on.** When a login runs out, the agents on it stopped on « Signed out of the agent's account » and stayed there after you had signed in again: each had to be written to. Now each one goes on by itself, in its own conversation, wherever you signed in (HangarAI, a terminal, the agent's own `/login`), and the message leaves the conversation. With « Change account by itself » on, they do not even wait: another account takes over meanwhile.
- **An agent whose folder is gone says it, and has a way out.** Windows' « The directory name is invalid (os error 267) » is replaced by the folder's path and **Choose the folder…**, for a project you moved or renamed. Once the folder is back, a drive plugged in again for one, the agent starts by itself with what you wrote meanwhile. On Windows, agents also start in folders whose path is very long, as terminals already did.
- **A command an agent sends to a terminal it just opened no longer fails on a Windows that has just started**, where the first terminal takes a few seconds to come: the command waits for it.
- **A launch command that names another agent no longer stops yours.** With `hangar-harness.exe` typed as the launch command (Settings › Sessions), Hangar Harness and Codex did not start: « was not found on the PATH ». HangarAI now runs its own Hangar Harness whatever the field calls it, and the field says when a command belongs to another agent.
- **An account whose plan ended no longer stops your agents.** It read as the one with the most room, so agents were sent to it and stayed on « Error ». HangarAI now remembers it, over a restart too, and never chooses it by itself. With « Change account by itself » on, whatever would start on it starts on another; turned off, what you set to run on it still does. Settings › Accounts says its plan ended and leads to where it is renewed. A turn that works on it, a new sign-in, or choosing it yourself for an agent brings it back.
- **What shows in the corner no longer covers where you write** (Hangar V4). The card of an update, what is new after one, or news of your computers stood over the end of the message box and its buttons when the bottom panel was folded. They now stand above it, and above the card of an agent that did not start, in the smallest window too.
- **Hangar Harness says why it waits, and why it stopped.** A busy provider shows as a wait, with when it is tried again. A turn cut short (an answer too long, an agent going round in circles, a budget reached) or failed ends the conversation on one line: why, and what to do. Such an agent no longer reads as finished, and its orchestrator is told the same.
- **Hangar Harness: big pictures leave, big files are searched, helpers finish.** A picture too big for the model is made smaller, its text still readable, instead of being refused. Big files are searched in pieces, and what could not be read is named. A helper is no longer stopped after 40 steps; one that goes round in circles hands back what it had found.
- **What git or a hook refuses says why, in full.** The end of what it said shows first, with all of it behind « Details », copied in a click. A pull, a merge, a push or a change of branch shows git's own progress and « Stop », with no time limit; stopped, it leaves your files as they were, or says which ones to look at.
- **Nothing you write is lost when it cannot be saved.** A memory entry says its length while you type and closes only once it is written; a comment, a block or a request for changes stays in its field, with why.
- The rest of a long diff is one click away, in Changes as in Compare, and the search for security holes looks at every file of a project.
- **A message from one agent to another arrives whole**, however long it is.
- **A meeting cut off in the middle comes back whole** (Hangar V4). What the notetaker could not send stays on your computer, is sent again by itself once the service answers, and is deleted once written; until then the note says which minutes are missing, with « Send now ». A dictation from the system shortcut that could not be sent is kept too, with « Try again ».
- **Accounts and settings say what is going on** (Hangar V4). An agent installs from Settings › Accounts; signing in has « Copy the link », « Open again » and a field for the code; after a purchase you can check now or stop waiting; a plan's figure says how old it is; a shortcut without Ctrl or Alt says why it is not taken; credits that cannot be read and a project that cannot be saved are said, with what to do.
- **A terminal says when the start of its history was dropped**, and Settings › Appearance sets how many lines are kept (Hangar V4).
- Settings › Privacy names the first steps and the active day among what is sent, and Settings › Cloud says how a file is shared in V4: by asking an agent.
- **Everything can be read, in the chat** (Hangar V4). A long output, command or answer shows its beginning and its end, where the error is, with how much is between them; **Show all** opens it in place, a log of 200 MB too, and **Copy** gives all of it. A permission shows the true end of what you are about to allow, not its first 4 KB alone. For an agent on another computer or from the phone, both ends are there; the rest is read on its computer.
- **A click in the chat is answered at once** (Hangar V4). Stop says « Stopping… » and comes back if the agent goes on. Another model or effort chosen while the agent works says it is for after this turn; an agent that has to restart for it waits for the end of its turn, with **Now, stops this turn** beside it, and your messages follow in their order.
- **Dictation says what it does** (Hangar V4): the time it has recorded and its last ten seconds, why it failed with the recording kept and the way out, and a way to cancel while it transcribes. A recording cut at two minutes is no longer sent by itself.
- The list of an agent's conversations says when its computer did not answer, with **Try again**, instead of showing none.
- On Windows, a script a hook names with backslashes (`tools\check.py`) is asked about again once it changed, as on Linux and on a Mac (Hangar Harness).
- The Windows installer's progress runs along the thin line at its foot; it covered the logo.

## [3.8.0] - 2026-12-27

### Added

- **Your orchestrator suggests, and waits for nobody** (Hangar V4). When the payment, sign-in, permissions or data code changed since it was last searched for holes, or when the project is due for a refresh, a card in the conversation says why. The conversation goes on under it: no sound, no notification, nothing in « Needs you », and nothing starts or is spent before you click. **Start** has an agent apart do it, **Later** puts it off until the work is over or until tomorrow, or never suggests it here again.
- **Look for security holes in a project**, from its menu in the sidebar (Hangar V4). Agents read the code the way an attacker would, others try to refute what they found, and what is left is tried on a copy of your app, on your computer: no site online is ever touched, and nothing in your project changes. You get what somebody could do, in plain words, with where it is and how to correct it. Tick, and each hole becomes a task on the board; once corrected, HangarAI tries the same attack again and says whether it is closed. What is found stays on your computer, out of git and of your commit messages. On Windows and on a Mac, holes are read in the code but not tried yet.

### Changed

- **HangarAI opens on a real Home** (V4), in the place of the HQ. Across its top, the last picture your agents made, with the project it comes from. Under it, what waits for you, answered right there; your projects, each with its cover; and, as you scroll, what was finished, day by day, in its own words. The box at the bottom speaks to your project manager, or to the project you pick, and its conversation opens without the box moving. Your HQ's conversation, its settings and its agent are as you left them.
- **Home is one gesture away**: at the top of the left column with what waits, in the title bar's menu, in the command palette, and Ctrl+Shift+H (⇧⌘H on a Mac). Nothing starts and nothing is spent before you write.
- Right-click a project's cover on Home, or the picture across its top, to choose its picture among the ones its agents showed, or to show none.
- **Two computers on the same network talk directly.** When your laptop drives your PC at home, at the office or over Tailscale, what they say goes from one to the other instead of through the internet: a key comes back at once, a 50 MB file in a moment. It happens by itself, with nothing to set up, and if the network goes, HangarAI carries on over the internet in the same terminals, with nothing lost. The computer's page says which way is in use: « Direct » or « Over the internet ». Everything stays encrypted end to end, and a computer signed out of your account is cut off at once on both ways.
- **Your agents keep working while HangarAI is updated.** HangarAI closes, is replaced and opens again, and each agent goes on in the middle of its turn: its commands are not cut, nothing it said is lost, a permission or a question asked meanwhile waits for you when HangarAI is back. The same holds if HangarAI crashes, and if you put the version before back. Quitting HangarAI still ends your agents. **This first update restarts them one last time**, on their conversations, as updates did until now: from the next one on, they stay. That is for Hangar V4 and for your servers; the classic window still restarts its agents at an update.
- If HangarAI is open already and no longer answers, opening it again says so, with a button that closes it and takes your agents over. It is never closed without your click.
- **From the first launch to an agent at work in two gestures.** HangarAI asks which AI you already have (Claude, ChatGPT, Google, or none), then what you want. It installs the AI, opens the sign-in in your browser and comes back by itself, with no terminal in sight. If your AI is already there and signed in, only the second question is left.
- **Your first message can be written while the AI installs.** It shows in its conversation at once, is kept even if HangarAI closes, and leaves by itself. If something fails, one sentence says why, with one button. « Choose another AI » is always there, and what you wrote stays.
- **No more form for a new project.** Say what you want: HangarAI makes the folder and names it. The last projects you opened with Claude Code or Codex are one click away, as are a folder and a Git address. « All the settings » still opens the full form.
- A new install opens on Hangar V4. If you had HangarAI already, you keep your window; the classic one stays one click away in the settings.
- **Every new project runs on Hangar Harness**, HangarAI's own agent, as soon as it has a subscription, a key or a local model to work with. The agent you chose in the settings still wins, and your existing projects keep theirs.
- Until the first answer of your first agent, HangarAI keeps its other news to itself.
- **Sign in with Google or Apple**, beside GitHub, in the app, on your account's page and on your phone: one click, and HangarAI comes back to the front by itself. The two appear when they open on HangarAI's side, with no update to do. If you already have an account with the same address, HangarAI says so and joins the two instead of making an empty one. Your account's page, under **Account**, lists your ways to sign in, adds one, removes one, and deletes the account; the iPhone app has **Delete my account**, at its next version.
- **The free trial has everything Pro has**: Cloud Builds, hosted servers, machines with a GPU, as many share links, and the agents' steps in plain words. Its 150 credits for the 14 days are the only limit. When they are used, HangarAI says so in one line, with the two ways to go on, Pro or a pack of credits, side by side; everything that needs no credits still works. When all the machines are taken, the paid plans go first.
- **Your cloud data after a trial**: they are kept 30 days once your free trial ends, and HangarAI says until which day, on the screen that says the trial has ended and on your account's page. A plan or a pack of credits taken before then keeps everything.
- **Deleting your account stops your cloud machines at once** and erases your cloud data with it: project data, caches, results, a hosted server's work and your share links.
- More people can use Cloud Builds at the same time: up to twelve machines run at once, instead of four.
- **What a cloud run downloads and uploads is charged whole**, 20 credits a GB at most, and HangarAI says so before you start one: in the run's sheet, on the Cloud page, and when an agent asks you for a run. Until now a run stopped paying for it past what it had set aside. Most runs move little and cost the same.
- **You never wait behind a machine a free trial keeps for nothing.** When all the machines are taken, one that only waits for its trial's next run gives you its place, once it has saved its work.
- **The state of an agent is drawn with HangarAI's own marks**, everywhere: the three panes of its logo, the third in the state's colour, always beside its word. They replace the dots in the agents' column, the conversations, the panes, the workspaces, Needs you, the search and the orchestration page, and on your phone. In the agents' column, the tall pane also fills up with the task's progress, so a row has one mark instead of two. Large, the mark carries its sign. Lit, there is something for you to read; dim, the agent rests; a colour says that it is live, waits for you, moves, stopped or is done.
- Your phone lists apart the agents that stopped, with why, those whose answer waits for you, and those that wait for their orchestrator. « For you » sums them up on one line.
- The menu bar's icon turns amber when an agent waits for you (Windows and Linux).
- **What you share is in the middle of its page.** The frame of a share link takes the shape of the video or the image it holds, with no more bands at its sides, and the title, the date and the buttons are centered over it, on a computer as on a phone. The links you already sent have it too.
- **A conversation of your other computer opens at once.** One you already read is there as you click, then brought up to date; one you never opened comes first, before the boards and the pictures, which no longer hold it back. What an agent writes there shows as it writes it. The gain is largest where it was slowest: a home connection, with a whole team at work on the other computer. Update HangarAI on both.
- **Your computers are linked by themselves.** Sign in on a second computer: within seconds each one has the other under « Your computers », ready, and a click opens its projects. No more « Connect », no more six digits. The computers you already had are linked at the update, and HangarAI says it once. Update HangarAI on each of them.
- **A computer that joins your account is announced** on your other computers and on your phone, once. **« It's not me »** signs it out of your account and ends at once what it was doing on your computers.
- **Installing an agent works the first time, on a computer nobody prepared.** One click on Claude Code, Codex, Antigravity or OpenCode: HangarAI does the download itself, goes on after a cut, repairs a half-made install, and tries the maker's other ways when the first one fails. The card shows how far it is, and when it cannot be done, one plain sentence and one button. OpenCode installs on Windows too.
- **Signing in to Antigravity asks for no code** when your browser is on the same computer, and Antigravity has HangarAI's tools at once.
- An agent you install in a terminal is seen without restarting HangarAI, and Hangar Harness runs on it at once.
- **Your phone needs no code any more.** Open account.hangarai.dev/mobile, tap **Sign in**, and all your computers are there, on or asleep: each opens at a touch. A computer that comes online appears by itself. Scanning the QR code of Settings › Mobile does it in one go, with nothing to type. A phone you paired before stays as it is.
- **A phone that joins your account is announced** once on your computers and your other phones, with « It's not me ». Your account's page lists your phones, and **Sign out** cuts one at once.
- **Connecting a server or a build machine** (`hangar-ai account sign-in`) shows a QR code and a link. The page names the computer and says where it asks from: one button connects it.
- **Hangar Mobile is on by default**, on a new install and, with this update, on a computer where it was never on: HangarAI tells you once, with a button to turn it off there and then. If you turned it off, it stays off.
- **HangarAI waits for your click to update.** While it runs, it no longer downloads or restarts by itself: it tells you once that a version is there, and one button does the rest. Your agents at work are named before you click, and you can let them finish first.
- **Update a computer from your other computers**: Settings › Computers says where each one stands, follows it step by step, and « Update all » does them together. Your servers have the same button. A computer that needs somebody in front of it says so before you click.
- **Update a computer from your phone**, with nobody in front of it: « Your computers » says which ones have a version waiting, one button does it, « Update all » does them together, and you follow each step until it is back up to date. Your agents at work there are named before you choose.
- **If a new version does not start, the one before comes back by itself**, with your workspaces, and HangarAI says why.
- On Linux, the `.deb` and `.rpm` no longer ask for your password to update while your session is open on the computer. This update still asks for it one last time.
- **What is new, in one page**, after an update: three or four things, in your language, once.
- **When a computer does not open, your phone says why** (Hangar Mobile off there, an update to do, a suspended account, a plan that ended, an organization that does not allow it) and takes you back to your computers.
- In Settings › Computers, a computer you remove stays removed until you take it back there.
- **What an agent asks is in its conversation, never only in its terminal.** The MCP servers of a project, the warning of the mode that asks nothing, instructions read outside the folder, a settings file it cannot read, new hooks, Codex's and Antigravity's question about the folder: each is a card in plain words with its buttons, in Needs you, on your phone and from your other computers. You answer there, and HangarAI answers the agent for you once its screen shows your choice. A screen HangarAI does not know, or a list longer than the agent draws, shows its text in the conversation, with a button to its terminal.
- **With Hangar Harness too, the tools a project brings are asked about in the conversation.** Its MCP servers and its other tools each have a box, with the program it starts or the address it calls written in full. Below, « Commands run by themselves » lists the ones the project wants to run around the agent's work, and when. Nothing is ticked for you, and the agent keeps working without them while you decide: in its conversation, in Needs you or on your phone. What you allow is there at your next message, without a restart. Your answer, yes or no, holds for that project and its workers' copies, until the command or the address changes, or the script a command run by itself names: then you are asked again. To change your mind, write `/mcp` in the conversation. A tool that does not start, or a settings file that cannot be read, now says so there too.
- **You trust a folder once.** Your yes to one agent holds for Claude Code, Codex and Antigravity, on all your accounts and in the copies your workers work in. It holds for that folder alone, and for the commands it had that day: if its hooks, its MCP servers or its settings have changed since, the next agent that does not trust it yet asks you again, and says why. As in its terminal, a folder Claude Code trusts runs its hooks without another question, and its settings can turn its MCP servers on; Codex still asks about its hooks.
- **Git is offered when it is useful, and not before.** When a second agent starts in a project on a computer without Git, one line in the chat offers to install it, so that each agent works in its own copy. It holds nothing back, and is said once. The button uses your system's own way and says beforehand if your password will be asked. HangarAI then asks whether to follow the project with Git, and touches nothing without your yes. **From Git** has the same button, and goes on with the clone by itself.
- **An organization has to prove its domain before its own sign-in works**, and it signs in the people whose address is of that domain. It shows among your ways to sign in, on your account page, and what it opened is signed out when you leave the organization.
- An administrator sees and signs out only the computers signed in through the organization. The others are yours alone.

### Fixed

- **Security: an organization's own sign-in is stricter about who answers it.** Each organization now has its own address to register at its provider, shown on its settings page.
- **Security: a share link extended twice at the same moment** gets exactly the days that were paid for, each time.
- **HangarAI stays light for weeks.** While agents work, its window takes about eight times less of the processor than before, and nothing at all when it is minimised, hidden or behind another window. Their marks breathe as they did, and each step still shows at once.
- **What a conversation took of the memory is given back**: when you close it, and as it goes on. An agent followed for days weighs what one started a minute ago does, and the whole conversation is still there when you scroll up.
- After a restart of HangarAI, a Hangar Harness agent that runs on an OpenCode account finds its conversation again. It said that its agent was no longer installed or signed in.
- Windows: ending what an agent left running can no longer reach a program that is not its own.
- **Windows: Claude Code, Codex and OpenCode installed with npm start in HangarAI on a PC left as it came.** PowerShell refused them. HangarAI now starts the program itself, without changing your computer's rules.
- An agent that waits for you to sign in says so in the Panes view too, where it said « Stopped ».
- A project opened from its Git address no longer has an agent ask whether you trust its folder.
- **An agent is no longer said « done, your turn » when it is not.** A worker between two turns waits for its orchestrator, and HangarAI says so: « Waiting for Leo ». An agent whose build, tests or subagents still run is at work, and says what it waits for, on Claude Code as on Hangar Harness. An orchestrator whose agents work follows its team, unless it ends on a question to you: then it is your turn, and you are told. Otherwise « your turn » is kept for your own agents and for an orchestrator with nobody at work. Notifications, badges, counts, your phone and Discord follow the same rule, and your phones are right as soon as this computer is updated. Update your other computers too: an older one is right when it connects, then says « your turn » by itself at the end of each turn it hears.
- A message with a very long word (a key, an encoded file) no longer freezes the conversation on your phone.
- After a restart of HangarAI, an agent that had only left a server running is no longer told to go on.
- On a Claude account other than your first one, the same questions no longer come back at each start: trust this folder, let it act without asking, read these files.
- An agent that waits for you to trust its folder still says so after a restart of HangarAI: your phone showed « No agent ». And its card no longer goes away when you press an arrow in its terminal.
- With OpenCode and Antigravity, an answer that ends on a question to you is « your turn » even when the question is not on its first line.
- **In "Allow everything", an agent on Claude Code no longer stops to ask before emptying a folder of its own.** « cd shots; rm -f out/* » kept it waiting for you, sometimes all night: Claude Code asks as soon as it cannot follow a change of folder. HangarAI now reads the whole command itself, and wakes you only when it may remove your home folder, the project or a folder of the system, or when a rule of your project asks for it.

## [3.7.0] - 2026-12-25

Talk instead of typing, with far fewer mistakes: you choose the model that writes. And HangarAI can say in one plain sentence what your agents are doing.

### Added

- **Choose who writes what you say**, in Settings › Voice: MAI-Transcribe 2.5 (Microsoft), recommended and chosen for you, Scribe v3 (ElevenLabs), the most precise, Voxtral Small 3.1 (Mistral), made in Europe, or Whisper Turbo (OpenAI), with which your credits last the longest. Each says what it is good at, what a minute costs and who receives your recording. Your meeting notes follow the same choice.
- **« Your words »**, in Settings › Voice: the names of your projects and your technical words, so that they are written as you spell them.
- If the model you chose does not answer, Whisper writes your dictation, and you pay Whisper's rate. The credits history names the model that wrote.
- In V4, **HangarAI can say in plain words what your agents do**, in your language: « Asking Apple where the review stands », then « Checked build 114 with Apple ». Turn it on in Settings › General. The commands of the conversations you look at then go to Groq through HangarAI, with passwords and keys taken out on your computer first; what they print, your files and your messages are never sent. Included with Pro, Max, Lifetime and Enterprise, without credits. Your phones show the same sentences.

### Changed

- Dictation makes far fewer mistakes, above all when you mix two languages. A minute with the recommended model costs 1.74 credits; it was 0.66 with Whisper.
- In V4 and on the phone, **the conversation says what an agent is doing in its own words** when it gave some, or names the file it reads and what it searches for, rather than « Running a command ». Steps that are over say what was done, not only how many there were; open them to see each command, as before.
- Under Hangar Harness, agents write those words in the language of your app.

### Fixed

- Dictation no longer loses what you say after a pause. This one was repaired on HangarAI's servers: 3.6.0 has it already.
- An orchestrator that starts an agent without naming it no longer fails because another computer already has an agent of that name: the new one takes the next free name.

## [3.6.0] - 2026-12-24

HangarAI has a new look: one calm conversation with your whole team in it, on the PC and on the phone. To see it from your phone or another computer, update both.

### Added

- **V4 has a new look**, the one of HangarAI's site: calmer, darker, one light. Everything stays where it was, and the theme you chose keeps its colours.
- In V4, **your team is in the conversation**: one line per agent, with what it is doing. When one waits for you, you answer or allow it right there.
- **Agents can show pictures in their answers**: a screenshot of the page they made, a before and after, a chart. They appear where the agent put them, on the PC and on the phone. Click one to see it large, copy it or save it.
- An answer keeps the picture it showed, even when the agent changes the file later. A picture on the internet is never loaded by itself: it stays a link.
- In V4, **« See it » under what an agent made**: an image, a document or a file opens beside the conversation. A web page opens in its window.
- The iPhone app is on TestFlight: Settings › Mobile has the link.

### Changed

- In V4, what HangarAI writes in the conversation by itself is in your language, and workers are called agents.
- In V4, a new project opens on one question and the field to answer it.
- The welcome page has the new look and the new mark, in both windows.
- **The phone's web app has the new look**, on every screen, in dark and in light. With a PC on this version, agents show their model and its version. A project's agents are listed with its orchestrator first, then who needs you.
- On the phone's web app, a message shows the instant you send it. While its agent has not read it, you can send it now; with a PC on this version, you can also edit it or remove it. What HangarAI says in a conversation is one line that opens.
- The iPhone app does the same: « Send now », Edit and Remove under a message its agent has not read, and what HangarAI says on one line that opens.
- In V4, **a message you send is in the conversation the moment you press Enter**, pictures included, even while the agent works. Until it is read, « Send now », Edit and remove are right under it.
- In V4, **the agents' column is a calm list**: the orchestrator first, then who needs you, who works and, folded, who has finished. Each agent shows its model with its version, and a ring that fills as its task goes on. In a large window, the column stays while an agent's conversation is open.
- In V4, HangarAI's news that follow each other are one line (« After the restart: 5 back at work, 6 waiting for work »); click it to read them one by one. A landing, a failure or an agent that needs you still stands by itself.
- In V4, steps you opened fold again once the agent goes on, and tools are named in words.

### Fixed

- **After a restart of HangarAI, the agents that waited for a command they had started in the background go on by themselves**, and so does an orchestrator stopped in the middle of its work. Before, they stayed asleep until somebody wrote to them.
- In V4, a question can be answered even in a very small pane.
- In V4, a narrow window no longer cuts the bottom panel's tabs, the project's name or the message field.
- The link to the iPhone app in V4's settings led nowhere.
- **The iPhone app no longer closes by itself** when a request to the PC is cut on its way, which happened most in Shared. Its videos and thumbnails there also take less memory.
- In V4, the model under the message field could lose its version or its effort.
- **From your phone, an agent on another of your computers shows its real conversation.** What you write, stop, allow or answer goes to that computer, and one that is off is named.
- What is left of your plans moves again with agents on Hangar Harness. Claude no longer gives a five-hour figure for some plans: the old one, stuck at 0 %, is gone, and comes back if Claude gives it again.

### Removed

- In V4, the conversation's replay button.

## [3.5.3] - 2026-12-24

Installing on Windows is one small file, and nothing HangarAI asks waits unseen any more, on your phone or on another computer. To answer from another computer, update both.

### Added

- **Installing HangarAI on Windows is now one small file**: open it, and HangarAI arrives. Nothing to choose, no administrator password. If the network drops while it downloads, it picks up where it stopped, by itself.
- Open that file again on a computer that has HangarAI: it updates it, opens it, or mends it if a file is missing. Everything is kept.
- **What HangarAI itself asks now waits on your phone too**: a share link, a paid image, a cloud run, a repository to clone. It rings, says the price and what is left, and is answered in one tap.
- Before an agent publishes a page, look at it first, on your phone or from another computer. What goes online is exactly what was shown.
- **Drive a computer from another one and nothing waits unseen there either**: the same requests are in Needs you and in the conversation, with the computer's name, the price and the same choices.
- In V4, work that waits for your go on another computer is in Needs you too: merge it or send it back from there.

### Changed

- HangarAI has a new mark: warm white on black, on every icon.
- The full Windows installer and the uninstaller have the same new look, and no longer ask whether to uninstall first.
- **Installing or updating on Windows with HangarAI open no longer stops your agents without a word**: it closes properly, and asks you first when one is working.
- A file shared with the phone no longer has a size limit.

### Fixed

- An agent stopped by its limit, or by an account to sign in again, says so on your phone and on your other computers, with what to do. The limits Claude Code and Codex announce are read too.
- If the other computer's HangarAI is too old to be answered from here, one sentence says to update it.

## [3.5.2] - 2026-12-24

Hangar Mobile, with far less in the way. What follows is for the app you open in the phone's browser or from its Home Screen: update your computer, it follows by itself. The iPhone and Android apps get what is on the computer's side, such as the end of the second code; their own screens come later.

### Changed

- **A paired phone is never asked for a second code.** It allows, lands and hands over at once, also after Hangar restarts. `HANGAR_MOBILE_STEP_UP_HOURS` brings the code back if you want it.
- **On the phone, a conversation reads as a conversation**: one line for all an agent did in a turn, opened with a touch, and one living line while it works.
- **On the phone, a message you send is there at once** and stays until it is read, even if you leave the screen or lose the network.
- **On the phone, you allow, refuse and answer straight from For you**, questions on the board included. Above a command to allow, you read what the agent says it is for.
- **Your phone rings about ten seconds after an agent asks you something**, instead of two minutes, says what is asked, and opens the right place when you tap. It stays silent while you have that conversation in front of you on the computer.
- Send a message from your phone and leave: it rings with the first words of the answer.
- On the phone, Save hands a shared video, picture or file to the phone itself, and the pictures agents make are shown in the conversation.
- On the phone, the orchestrator is one tap from its project, and the Home Screen app can be paired with a pasted link.
- The computer no longer falls asleep by itself while something waits for your answer and your phone receives its notifications. The same setting as before turns this off.
- **In "Allow everything", an agent no longer stops to ask about a harmless command** that could not be read with certainty. A script it hands to a shell is read before it runs, and a removal that may take your home folder or the whole project is refused or asked.
- **"Always allow" on Claude Code is remembered**: the card says which commands it lets through and where, and Claude Code no longer asks for them. It is not offered where Claude Code keeps nothing.

### Fixed

- On the phone, the picture button no longer disappears, and it takes several pictures at once.
- Claude Code's newer questions are answered from the chat and from the phone, even without Hangar's plugin.
- When Claude Code asks a second time about a dangerous removal, the card comes back with its warning.
- Two agents that ask at the same moment both reach your phone.
- From another computer, the header says the command an agent waits on instead of "dialog open".

## [3.5.1] - 2026-12-24

Driving a computer from another one: update both. Most of what follows needs 3.5.1 on each side.

### Changed

- **What you write while an agent works is read at its next step**, as in Claude Code and Codex in a terminal, no longer at the end of the whole turn. It goes with the results of the tool under way, several messages in their order. Until the agent has read it, you can edit or remove it, and the chat says when it will be read. Ctrl+Shift+Enter keeps a message for the end of the turn; a `/command` always waits for it. After Stop, what waits goes at once.

### Fixed

- **From another computer, Stop stops the agent**, and says so when it could not. With Hangar Harness it did nothing.
- **From another computer, you see a project's workers at their real size in Panes**, however many there are. From the third or fourth on, they were too thin to be seen; those layouts come right by themselves.
- **From another computer, the chat is live**: the reply as it is written, the tools that run, how long the turn has lasted. It said "Waiting for a model response" while the agent worked.
- From another computer, changing the model or the effort keeps the turn that runs, and the list shows that computer's models.
- From another computer, a plan is approved or sent back from the chat.
- From another computer, the chat says when an agent has stopped or did not start, with a button to try again, and a message for it is said to wait, not to be sent.
- From another computer, a project's deliveries show in its panes and in the list of workers; you land them or send them back. A folded list names the worker that waits for you, and a window opened late shows what it asks.
- From another computer, changing the permission mode reaches the agents already at work, and the title bar shows the project's branch.
- When the other computer is off, its workers say so, instead of "Idle" or "Stopped".
- **An instruction to every pane, or a meeting's notes, no longer runs as a command** in the hidden terminal of a Hangar Harness agent, on your own computer too. It reaches the agent, and "Sent" is said only when it did.
- **With automatic landing off, a delivery that passed says it waits for your go**, with Approve. It read "Stopped, not delivered", with no button.
- What you write when you send a plan back to Hangar Harness now reaches it.
- With Hangar Harness, your messages in the chat show only what you wrote, no longer a long list of tool names.
- Your messages sent to Claude Code from another computer or your phone show as yours, no longer as a folded "Hangar Event".
- **"Request changes" from another computer or your phone takes the delivery back.** It could still be landed with one click.
- From another computer, a message sent to Claude Code after a Stop is no longer lost.
- From another computer, pictures show in the chat instead of their path, and the effort can be chosen.
- **From another computer, a Hangar Harness conversation opens in its terminal and comes back to the chat**, wherever it was taken from. The keyboard stays in the pane when you switch between the two, on your own computer too.
- **"Allow" never answers "No" to Claude Code.** In its auto mode, some questions list "No" first, and Hangar pressed Enter without reading them. It now reads the question and picks the line you chose, on this computer, from another one and from your phone.
- A message sent while Claude Code asks for a permission no longer answers it: it waits its turn.
- **Following an agent at work on another computer uses about ten times less data**, and far less still while a long command runs.
- From another computer, the model menu lists that computer's accounts and models, its local ones included, and the chat says on which computer to sign in.
- From another computer, an agent that waits for you in its terminal says so.
- When the other computer is off, the time of what was running stops counting.
- **When an orchestrator or the night shift interrupts a Claude Code agent, its message reaches the agent at once.** When you press Stop yourself, everyone else's messages wait until you go on.
- A message kept for the end of the turn stays there when it is sent from another computer, or reordered from Discord.
- `/compact` works in Hangar Harness on a Claude account.
- The chat shows a slash command as you wrote it, with the program's answer when it refuses one, and no longer shows raw tags after a change of model or effort.
- When the other computer has an older HangarAI, most of what it cannot do says so, with its name and to update it.

## [3.5.0] - 2026-12-23

### Added

- **V4: make a project on another computer or a server without leaving yours.** The **+** of its line in the sidebar, the new-workspace dialog and the command palette make one there: pick or make a folder of that machine, or give a Git address and watch the clone, with the agents installed there. It opens here once it is made. When it cannot be made, V4 says why and what to do, also when the link is cut in the middle: ask again and what was made is found.
- **V4: a project on another computer, or on a server, has what one here has.** Its Git page shows and changes that machine's repository: diffs, commit, pull, push, worktrees. Its files open in the preview. Screenshots you paste, in the chat or in a terminal, reach the agent there. Its settings, its panes and one worker at a time are changed from here, with that machine's agents and accounts; the menus showed this computer's. Removing it says what would be lost there first.
- **V4: each computer and server you drive has its own page.** Click its line in the sidebar: its system, its HangarAI and what to do when it is behind, its coding agents with their accounts and limits, its projects. Install an agent there or sign one in from that page.
- V4: a connected machine without a project says so, with a button to make the first. Its line's menu opens its HQ, or makes it.
- **V4: refresh a workspace you have used for months.** Right-click it and choose "Refresh this workspace…": an agent of yours reads its notes, its board and its instructions, and proposes what is no longer true. Hangar adds finished tasks, landed branches and leftovers on the disk. You tick what you want, and "Undo everything" puts it all back until the next refresh. The agent only reads. Archived tasks still show when you search the board.
- **Hangar runs the checks for its workers, and never the same one twice.** A worker asks for its tests and goes on: Hangar runs them in its folder and tells it how they ended, with what failed. What passed already on the same files is not run again, a run made outdated by an edit is stopped, and a green check counts for the delivery when exactly that lands. You see it on the worker's pane and in its chat: "Tests · 1 min 12", then the result. The orchestrator can declare quicker checks beside the main one (one package, one test), and is told when one more worker would get nothing done sooner.
- **A failed check costs one short second look.** Hangar runs again only what failed, to be sure and to find whose change it is, and looks first whether a later commit repaired it already: nothing is undone then. What waits behind is reviewed meanwhile, and the card says what Hangar is doing and why. Any project's check can do it: see `docs/native/CHECKS.md`.
- **V4: your credits, and what they paid for, on one page.** Open it from the command palette ("Credits and cloud history"), from Settings › HangarAI Cloud, or as the first tab of the Cloud sheet. It shows what is left, when your plan's credits come back, what runs now, the links online under your name, then each image, link, run and server with what it used, its price in credits and euros, its project, its agent and its receipt. The packs are there with their prices: you pay on the website, and the figure updates by itself. "Buy credits" in the chat and the preview now leads there.
- **V4: your share links.** Each one says the day it ends. Open it, copy it, or delete it; Hangar says first what its visitors will read instead.
- **V4: Settings › HangarAI Cloud.** The agents' daily budget, the workspaces that may publish without asking, the use policy, and for each service what it costs now and what leaves this computer. A change made here holds in the classic window too, and the other way round.

### Fixed

- **A new project no longer stops on Claude Code's "Trust this folder?".** With a recent Claude Code, Hangar noted your trust in a way that no longer counted, and your first message waited behind a question that another computer did not show. Your trust also follows the project when an agent starts on another of your accounts.
- **V4: when Claude Code does ask, you answer in the chat.** "Trust this folder?" is a card with two buttons, in "Needs you", for a project on another computer and on your phone too. Your waiting messages then go by themselves. An agent that has not started says so, with a button to its terminal.
- **V4: edit or remove a message that waits on another computer or a server**, from here. That machine needs this version: when it is older, the chat says which one to update.
- **Your workers carry on by themselves after an update or a restart.** Closing Hangar ended their turn as if they had finished it, so nothing told them to go on when it came back.
- **A task is no longer closed over work that did not land.** When a worker commits again while its branch is being landed, its task stays open and Hangar asks it to deliver the rest.
- **An agent on Hangar Harness no longer reads as idle, or as gone, while it works.** Hangar looked for it in the pane's terminal, where it does not run.
- **A project on a server notifies your phone.** When one of its agents waits for you, a task needs you, a delivery is ready or its board is done, your phone hears of it once, even when several of your computers follow that server. Nothing arrived until now. You read the agent's conversation and answer it from the phone. It takes one of your computers open and following the server: with none, the phone hears of what still waits when one is back.
- **Windows: the firewall no longer asks about HangarAI when your first worker starts.** Hangar looked for free ports in a way that Windows takes for a program opening itself to the network. It never needed that, whatever you answered.
- **Enterprise: credits follow the seats.** Seats added or removed during a month change its pool of credits for the days that are left, and never take back what was used.
- **V4: the terminal of a Windows computer keeps every line when it is resized** from another computer, on Linux, a Mac or Windows. An agent that reads it sees the same lines.
- Windows: a terminal resized while its program hides the cursor keeps its lines too, each of them once.
- **Signing out, then in again right away, works the first time.** A late answer about the account you left no longer brings the sign-in screen back.
- **Your organization's rules hold while the sign-in screen is up.** Agents that were running go on with the same rules: the agents allowed, a worktree for every worker, workers that ask.
- **V4: nothing opens behind the sign-in and plans screens.** The shortcuts for the palette, a new workspace and the rest, and those of your kits, wait until the screen is gone, and the keyboard stays in it.
- **A new person who changes a setting before signing in is still a new person**: Hangar no longer takes those settings for an old version's.
- V4, on Linux: the window has its name on the sign-in and plans screens too.
- V4: a pane you hid comes back when you choose it in the command palette, on the board or in the chat. Nothing brought it back before.
- V4: Escape closes the preview after you open a file by its path.
- **A review by Antigravity only reads.** It could write files, and the hooks and MCP servers a branch carries ran while it was reviewed. Neither is possible now. On Windows, where this could not be checked, Antigravity is no longer offered as a reviewer, and the settings say why.

## [3.4.14] - 2026-12-23

### Added

- **V4 welcomes you like Hangar v3.** The first start asks to sign in (GitHub, Enterprise SSO, or a code for a computer whose browser cannot come back), and your 14 days start by themselves, with no card. The title bar says how many days are left. Already signed in, or coming from v3, you see nothing new. If you used V4 without an account, it says why it asks now, and your projects, panes and conversations are where you left them.
- **V4: plans, credits and pay as you go**, with today's prices. When the trial or a subscription is over, V4 opens on the plans, as v3 does: your projects and conversations stay on your computer, untouched, and a purchase in the browser opens it within seconds. Settings › HangarAI account shows your plan and your credits, and leads to managing them.
- **V4: your organization's rules apply**: the agents it allows, a worktree for every worker, workers that ask, zero cloud and the oldest version it takes, in the same words as v3.
- **V4: your agents make images, share links and cloud runs.** What they make shows in the chat as it happens: the image beside its price, the link to copy or open, the machine at work with its cost and a button to stop it. When one is not made, the chat says why and what to do. In "Needs you", the card of an agent that asks to spend says who, for what, how much and what is left of today's budget. Nothing is spent before you answer.
- **V4: a server over SSH is worked on like your own computer.** Add it on the Computers page: each step shows, then its projects open in V4, with their terminals, agents, chat, files and board. Make a project there, switch the server off without losing sight of its projects, or remove it, with hangar-node or without. A project that v3 drove there moves to the server in one click, and its agents keep working when this computer is off.
- **V4: agents of another computer or a server are answered from their chat**: allow, refuse, choose or type an answer, also when they asked before you connected. Files and pictures dropped, picked or pasted go there with the message.
- **Your agents make projects on your other computers and your servers.** Tell the project manager, or any agent, "clone acme/shop on my VPS" or "make a workspace on PC-Salon": that machine makes it itself, and it appears under it here. A repository that is not yours waits for your word in "Needs you". Both machines need this version. The project manager also reads, writes to, opens, restarts and closes the panes of your connected machines, which V4 refused.
- **V4: install and sign in your coding agents without leaving Hangar.** One click installs Claude Code, Codex, OpenCode or Antigravity with its maker's own installer, on Windows, macOS and Linux, then opens its sign-in; you see it move, and why when it fails. With no agent at all, the first screen starts there.
- **V4: open a project from its Git address**, https or ssh, and see the clone move. When it cannot, it says why in plain words and keeps what you typed. An agent can ask for it too, and you answer in "Needs you".
- **The computer stays awake while your agents work.** New, and on by default: it does not fall asleep by itself while an agent works or a delivery is checked. The screen still turns off, and closing the lid or asking for sleep still works. Settings › General turns it off, in both windows. V4 also has "Keep this PC awake" (Settings › Mobile) and "Keep awake while driven" (Computers).
- **V4: removing a project says what you would lose first**: the agents at work, the messages waiting for them, the branches that did not land and the files not committed. "Cancel" is the default answer. No folder is ever deleted.
- **V4: you open a kit's tab yourself**, from the **Kits** button of the title bar or the command palette. An extension opens its kit's tabs too (`kit_tab_open`).
- **The documentation of kits is on the site**, at [hangarai.dev/docs](https://hangarai.dev/docs/): a quickstart, guides, recipes to download and a complete reference, in English and French, and [everything in one file](https://hangarai.dev/docs/llms-full.txt) for your agents.

### Fixed

- **V4: Claude Code has Hangar's tools in every project**, the board, the memory and the rest, with nothing to connect. Nothing is written in your configuration or the project's. Settings › MCP servers turns them off for a project, or on again. A kit's MCP servers reach Codex too.
- **V4: idle agents are put to sleep**, as Settings › General says: a workspace nobody uses frees its memory, says "asleep", and its agents pick up their conversations when you open it or write to it. A command, a monitor, a wake-up or a subagent left in the background, or words not sent yet, keep it awake. When you put a workspace to sleep yourself and something may be lost, a sentence says what.
- **V4: a message to an agent that is not there** (not started, stopped, not installed, no account) is kept and leaves once that agent runs, and the sender is told that it waits and why. The same for an answer to a worker, for what the project manager passes on and for a note sent from Git.
- **V4: "Send after dictating" works**, in the chat and in a terminal, and your statistics can be synced from Settings › HangarAI account.
- **V4: an Antigravity worker can start.** The card that connects it is in "Needs you", and takes you to its sign-in or installation when that is what is missing.
- **V4, other computers and servers:** the same state is said everywhere, an agent that failed or reached its limit is seen as soon as you connect, a worker stopped or a pane closed on a server ends there too, and why a message did not arrive is said in your language.
- **V4: without a network, behind a hotel's sign-in page or with our server down**, Hangar opens on the last answer it had, for 72 hours, and says so.
- **V4: Esc closes Settings every time, and closing the window asks once.** The version is at the foot of Settings' list. With the chat clicked outside its message box, what you type goes in the box. Pictures pasted together keep their order.
- When two agents ask to spend at once, a double-click on "Allow once" answers the first one only.
- V4: signing out or removing an account names and restarts the Hangar Harness agents that run on it too. An account you sign out goes from the model lists at once, and the model shown for a new agent is the one it really starts on.
- Kits, in V4: an extension starts with Node.js 18, pictures and a canvas's background load, small buttons, menus, list widths and text areas are drawn, and a kit's failure says which kit and what went wrong, with the whole trace under **Details**. A setting Hangar does not have and a task without a title are refused, with what to send instead.
- **A delivery whose check is red, or could not run, is no longer closed as done.** When the build machine went away while Hangar looked for which delivery broke the branch, the tasks ended "done" with the branch still red. Now they stay open, Hangar says what it waits for and goes on by itself, even after a restart. Only the delivery that breaks the check is undone, never one on a guess, and the worker and the orchestrator are always told.
- **A worker's unsaved work is not closed with its delivery.** When its folder holds changes that were never committed, the pane and the folder stay, and you are told which files. A task deleted or marked done while its delivery is checked is told too when the landing is undone.
- **What a hosted server did comes back in your project**, where you left it: the branch, the commits, the work not committed, and secret files such as `.env`. Nothing here is written over: when both sides changed, both are kept and a notice says what and where until you have read it. One over 100 MB does not come back, and Hangar says which.
- Cloud: the history names every service, the pages say "hosted server" everywhere, and a run's receipt says what the machine kept for your next run costs.
- **Windows: a terminal keeps every line when its window is resized.** Lines could disappear when it was made wider or taller. An agent that reads another pane sees the same lines as you.
- Windows: the installer says that it is opening HangarAI as soon as you click Launch, and the classic window opens clear of the taskbar on a small screen.
- **Linux without a graphics card** (Ubuntu 22.04, Debian 12): HangarAI's window shows. It stayed black, without a word. When no graphics driver is installed at all, V4 says what to install.
- Linux: the sleep you ask for yourself is no longer refused while Hangar keeps the computer awake, and without `ps` a stopped kit command or sign-in leaves no program behind.
- **Hangar Mobile, back sooner.** When the PC changes network, or wakes from a short sleep, the phone reaches it again in seconds instead of up to half a minute. A pairing code that expired or was used says so, **New code** gives another one, and a notification still goes away after HangarAI restarted.
- Your computers: a pairing that fails says why, and a connection that drops says what to check.
- The classic window: an agent that stopped on an error or a usage limit says so in its pane's header. It said “Finished — your turn”. An agent that could not start is no longer shown as done.
- `hangar-ai account sign-out` on a computer without a keychain no longer says that something went wrong when it worked, a computer without a name is listed under its model instead of "localhost", and a server whose hangar-node is brought up to date says so, instead of “Installing”.

## [3.4.13] - 2026-12-23

### Added

- **V4: the project manager is there for everyone.** Its HQ card is always at the top of the sidebar, and one click makes the HQ and its manager. You choose its agent, model, effort and permissions there, and when it cannot start the window says why and what to do.
- V4's window has a title, the workspace's name then Hangar, for Alt+Tab, the task manager and screen readers.
- Servers: `user@host:port`, `ssh://user@host:port` and IPv6 addresses, git LFS files both ways, and shallow clones.

### Changed

- Hangar Mobile: a notification you answered on the PC or from another phone goes away from your phone with the next one, or when you open Hangar Mobile.

### Fixed

- **Security, Windows: Hangar Harness asks before every command it should.** Windows reads some command lines differently from the way the rules did, so a few could run without being asked, in a read-only session too.
- **Windows: you stay signed in to your accounts**, also when an antivirus or a backup holds a login file for a few seconds. Hangar took the file for a missing one, and Claude Code or Codex then asked you to sign in again.
- **Switching a pane to Hangar Harness, or to any agent, keeps your message.** Written right after, it leaves by itself once the agent runs. It was refused with "has not started", or typed into the terminal and lost.
- **Hangar Harness shows the real models of all your accounts**, with their versions, from the first start and on every system. Before, it could stay on "Opus, Sonnet, Fable, Haiku", mostly on Windows. A list that is missing says why, with Try again, Sign in or Install.
- **A project that lives on another computer or a server never touches this computer's files any more.** When the same path existed on both, "Discard", a commit, a new worktree, Night mode or a clean-up could act on this computer's copy. "Open in VS Code", file previews and pasted pictures follow the same rule in the classic window.
- **When an agent does not start, the chat says why at once**: its folder is gone, it is not installed, it has no account or model to run on, or the terminal's own words, with the button that solves it. It then starts by itself as soon as it can. An agent that you quit says that it stopped.
- **Your first project in V4 works as you chose.** Its orchestrator has Hangar's tools and your permissions. Most of the time it had no tools, and "Ask me" was ignored: it was allowed everything.
- **Windows: updating works with everything open**, V4, agents and Hangar Harness included, and uninstalling takes everything away.
- **Windows: Hangar Harness runs its commands in your project's folder**, with Git Bash or cmd, and ends what it started when it is closed. They ran in Windows' own folder, and lost their quotes.
- **Windows: your agents are found and start**, installed with winget, scoop, Volta, fnm, nvm, Bun, pnpm, npm or in your own folder, also while Hangar is open.
- **A restart no longer loses work under way**: a worker's brief, messages waiting for a busy agent, deliveries being checked and news for the orchestrator are picked up where they were.
- **An agent that dies is no longer waited for.** When its process is killed, crashes or never starts, the orchestrator is told within seconds, with the reason when there is one.
- **A command typed while the connection drops is never run in part**, on a server or another computer.
- The window's own buttons answer the first click with Settings or a dialog open, in V4 and in the classic window. On a first start the cross did nothing.
- V4: the chat open beside the project stays open, with your message, when its agent is changed. A pane whose agent or model changes keeps its size and the keyboard.
- V4: in Git, the cross that discards a file, "Stage" and "Stage all" work with the mouse. Cloud, Computers, Kits, Statistics and Preview fill their window again. An agent's error or limit goes away everywhere once it is over.
- Hangar Harness with no account signed in starts on a model Ollama has on this computer.
- Accounts: a proxy, a firewall or a hotel's Wi-Fi page no longer signs you out or closes a paid plan. HangarAI opens after eight seconds at most when the account server is silent. Signing out holds, whatever answer arrives late.
- **Hangar Mobile, notifications**: they work again with the V4 window, as do the statistics, what happened since your last visit and your workers' dev servers.
- **Hangar Mobile, messages**: what you send while an agent starts waits for it, arrives once, and in the order you wrote it. You can answer an agent that asks at its start whether to trust its folder. "Try again" stays until you use it.
- Hangar Mobile, networks: files go on over a slow connection, the PC is found again seconds after it wakes or its network returns, and a stall no longer cuts every phone. An expired code, a removed phone and a closed Hangar are said for what they are.
- **Your computers**: panes opened from another computer work again after its Hangar restarts, a change of network is over in a few seconds, and signing a computer out ends its session at once. Its agents already stopped on an error or a limit are shown, a request to drive this computer shows whole, and a terminal takes back your window's size.
- **Cloud Builds: a small command on a machine that is already there takes about a second**, instead of 8 to 11.
- Cloud Builds: scripts of your project start on the machine, submodules are sent, a lost machine no longer ends the run, and a run whose terminal is closed, or whose Hangar is killed, stops being charged. Its state and its cost are true as soon as they are known.
- A cloud machine lost in the middle of a session is followed to its replacement, with your workspaces. Before, it stayed "ready" with dead panes.
- Servers: a server that cannot be used says why and what to do: a changed host key, a password wanted, a refused key, a Linux too old, a disk full. A server whose hangar-node stopped is started again within seconds.
- Servers: several workers sent at once all start, workers that deliver together no longer stop each other, two computers can share a server, and an older Hangar no longer puts an older hangar-node back.
- Servers: V4 says which server a pane runs on and opens it in Hangar v3, since V4 cannot open it yet. It no longer starts such a project's agents on this computer.
- Kits: a text field keeps what you type, however fast you type and however late the kit answers, and a grid draws the columns it asks for.
- The Discord bot posts each answer once and comes back after a cut.
- Teams: an invitation stops working when whoever made it leaves the team or is no longer an admin.

## [3.4.12] - 2026-12-22

3.4.12 stops agent accounts from asking you to sign in again, lets you sign out and remove them while agents run, and reworks V4 from the chat to the settings.

### Added

- **Sign in, sign out and remove agent accounts from Settings**, in V4 and the classic window, whatever is open. Each account shows whether it is signed in, expired or signed out. When agents run on the one you leave, Hangar names them, then restarts them on another account or closes them. OpenCode still signs in to its providers from a pane.
- V4: Ctrl+Shift+J (⌘⇧J on macOS) goes to the next agent that needs you. It can be changed in Settings › Shortcuts.
- `hangar-node` can end the panes of an account it removes: `DELETE` with `?end=true`.
- Hangar Harness offers Opus 5.6 and Sonnet 5.6, and the current models have their own prices and context sizes.

### Changed

- **V4 window.** What needs you is pinned at the top of the navigator, each account's plan takes one line, the title bar has a search field, and workspaces say in words how they are doing.
- **V4 panes.** Headers say who the agent is, what it works on or waits for, and its model by its real name. An agent that waits for you has its whole pane outlined, and one stopped by an error says so. A strip above the grid shows every worker.
- **V4 chat.** It stays usable in the smallest pane, with Stop, Send and permissions always in reach. Finished steps name the files they changed, a queued message can be taken back, and questions are answered from the keyboard.
- **V4 board, orchestration and Git.** The board puts first what waits for you, the Orchestration page sums up the team in one line, and Git shows files beside their changes.
- **V4 settings.** Search takes you to the setting itself, and every page fits a small window.
- **V4 Cloud, statistics, preview, Notetaker and 3D viewer** fit a side panel, with what is live first.
- **Agents briefed for Opus 5.6.** Orchestrators pass on the full problem and your pictures, and workers, reviewers and delegated agents test what they changed once and list other work instead of doing it. Workers on Opus 5.6 start at medium effort unless one was chosen.

### Fixed

- **Accounts.** Claude Code and Codex no longer lose their sign-in when several panes start at once, when Hangar checks an account, or when a pane or Hangar closes during a renewal. A signed-in account no longer shows Claude Code's welcome screens, and one whose sign-in was emptied is shown as expired.
- **Chat.** Drafts, attached files and unsent messages survive a change of model and closing HangarAI. Messages go in order and only once, and the model and effort shown are the ones your message runs on. Text such as `Box<T>` or `5~10` is kept.
- **Models and limits.** Codex runs at the effort you chose, an account keeps its models when Codex is offline, and a usage limit counts only for its account and window.
- **Terminals.** On Windows, a shell that exits says so instead of freezing, Git Bash is found when Scoop installed it, and closing a pane asks its programs to end first. Long pastes arrive whole, and paths in a diff open their file.
- **Hangar Harness.** Conversations no longer stay "working" after the agent is done, lose a prompt, or leave a permission request unanswered. In the classic window its agents run on the accounts chosen for the workspace.
- **Git and worktrees.** Renames, conflicts and files in subfolders are staged correctly in V4, a branch and a tag may share a name, and stopping a worker keeps work that exists nowhere else.
- **Dictation.** The microphone no longer stays open after a quick press, the last word is kept, and with two windows each types only its own words.
- **Orchestration.** An answer goes to the worker that asked, and an agent that reads another pane gets its lines as they show there.
- **Hangar Mobile.** Messages sent on a weak connection arrive once, the phone reconnects by itself after sleep, and photos arrive in a format agents can read.
- V4: the "New task" window closes, zoomed panes stay zoomed, and a click on a Windows notification opens the right pane.

## [3.4.11] - 2026-12-20

### Added

- **Kit extensions in the V4 preview.** Trusted extensions can add commands, shortcuts and views, replace actions, and add, wrap or hide Hangar MCP tools for a project. Review the code before enabling an extension. It runs with your operating system permissions.
- **CLI updates.** Hangar checks installed agent tools at startup. In Sessions you can check again, update supported installations or opt into automatic updates.
- **Connected computers in V4.** Open a remote workspace, follow its terminals and conversations, and work with its board, notes and deliveries.
- **Mobile attachments.** Send photos and files up to 25 MiB each from an agent's chat or console. This desktop update also enables attachments for the project manager on compatible mobile clients.

### Changed

- **Large teams.** V4 pages the pane grid and shows delivery progress in worker headers and the worker picker. Delivery batches reuse completed merges and release workers sooner when a review asks for changes.
- **Hangar Harness.** Automatic provider selection prefers a signed-in subscription over an API key in the environment. Explicit provider choices still work.

### Fixed

- Restored interrupted Harness conversations more reliably and made provider errors and retired models easier to recover from.
- Kept MCP responsive during long calls and refreshed the tool list when extensions change.
- Fixed keyboard focus across pane pages, chat history and scrolling, local file links, and draft recovery after failed board edits.

## [3.4.10] - 2026-12-16

3.4.10 fixes Codex orchestrator conversations not appearing in the Chat view across Linux, macOS, and Windows.

### Fixed

- **Codex chat session discovery in GPUI V4.** Wired `SessionWatch` into `EngineHost` so floor Codex panes (and any agent without an active side channel) automatically capture their session ID from disk instead of staying on `NoSession`.
- **Codex side-channel attach reliability.** Retried `join_fresh` briefly on `no_rollout` while a fresh thread is active so the first turn is never missed, and re-ran thread discovery on `presence.tick()` when `current` is empty so late-starting TUI threads on Windows/macOS are always picked up even without bridge-queued messages.
- **Managed Codex shadow accounts & symlinked workspaces.** Scanned both main `CODEX_HOME` and unlinked managed Codex shadow account directories (`sessions/` and `archived_sessions/`) in rollout lookup and session listings, and canonicalized symlinked workspace paths when matching Codex `session_meta.cwd`.
- **Chat polling grace windows.** Kept `ChatPaneView` polling across a post-send grace window (preventing early `UserMessage` echo settlement from stopping the ticker before `activity` flips to `Working`), a post-turn / bridge-event settle window (catching delayed rollout disk flushes), and while a transcript-backed pane waits on `NoSession` or `NoTranscript`.

## [3.4.9] - 2026-12-15

3.4.9 fixes Hangar Harness live chat streaming for autonomous background turns and hardens the GPUI V4 chat experience across edge cases, while opening zero-marginal-cost remote features (Hangar Mobile Relay, Your Computers, and Stats Sync) to the Free plan.

### Changed

- **Free plan now includes Hangar Mobile Relay, Your Computers, and Stats Sync.** `HostedService::Relay` and `HostedService::Sync` are open to all signed-in plans (while paid external/compute services — Images, Share Links, Cloud Builds, Hosted Nodes, and credit-metered Dictation beyond 30 free credits/mo — remain gated, and Enterprise `OrgPolicy` locks continue to be enforced).

### Fixed

- **Autonomous CLI background turns & chat off-by-one desync.** `hangar-harness` now continuously reads stdout from running account CLIs (`claude-account`, `codex-account`) while idle, detects autonomous turns immediately on `message_start` / `turn/started`, streams them live to the chat, drains any buffered autonomous turn before sending the next user prompt, cleanly emits `TurnComplete(Cancelled)` or fatal `Error` on mid-turn cancel/crash, and transparently respawns on the saved session.
- **GPUI V4 chat edge cases.** Deduplicated in-flight streaming items against early CLI disk transcript flushes, surfaced fatal `harness_told` errors even on resumed sessions with pre-existing disk transcripts, prevented repeated short messages (`"continue"`, `"ok"`) within 5 s from settling against an earlier turn, and displayed an immediate `Working…` indicator beneath delivered messages while waking cold or hibernated CLIs.

## [3.4.8] - 2026-12-14

3.4.8 is a comprehensive stability and V3→V4 parity release covering Hangar Harness session persistence across restarts, reopening closed orchestrators, mounted Orchestration panel & dock routing, full terminal OSC/bell signal delivery into the engine, Windows ConPTY/path/link fixes, and GPUI crash/input hardening.

### Fixed

- **Hangar Harness restart `--resume` & chat history preservation.** Emitted `SessionStarted` mid-Turn 1 so the real CLI session ID is recorded immediately instead of `hangar-<uuid>`, checked `harness_told` and all CLI session stores before dropping `--resume`, preserved visible chat history across transient empty `NoTranscript` reads on restart, tracked `Init.provider` so switching models on the same provider uses `SetModel` without destroying the CLI session, and merged account-CLI sessions in the Session Picker.
- **Reopen / Start Orchestrator & V4 dock/action parity.** Added `AppState::reopen_orchestrator` with a title-bar **Reopen the orchestrator** button and Orchestration panel action; mounted `board.orchestration` in the bottom dock; opened the dock automatically on all `Open*` board actions; subscribed `Shell` to `HubEvent::FocusPane` (Needs You / status bar / palette jumps) and Chat-mode `+`/`Tidy`/`panes.*` actions; fixed `WorkspaceDialog` `"Ask me"` permission mode, per-agent account storage, and orchestrator pinning on creation; wired workspace `shell`, `kits`, login panes, `auto_resume`, `voice_enabled`, `pane_scopes`, and custom commands for every agent.
- **Orchestration & event delivery reliability.** Forwarded terminal `OSC 7501` (`ProgramStatus`), `OSC 9/777` (`Notification`), and VTE-parsed `Bell` events into `EngineHost::on_term`; retried failed `harness_attach` briefings and cleared stuck `busy` state on `Event::Error`; cleared `codex_attach` `blocked` state on `Idle`/switch; reset `OrchestratorEngine` state on unmount and released held batches on `Hello`; preserved queued images across restarts and synced `BridgeEvent::Limit` into `account-usage.json`.
- **Windows & GPUI crash/input hardening.** Added 512B/5ms ANSI- and UTF-8-aware ConPTY chunking in `pty_write`, normalized paste newlines to `\r`, fixed Windows `file://` URI links and `\\?\` / UNC session paths, rejected extensionless POSIX npm shims (`os error 193`), added `CREATE_NO_WINDOW` to harness/codex subprocesses, and fixed UTF-8 slicing, inverted `gsettings` bounds, `NaN` sorting, mutex poison panics, terminal-search key leakage, and shortcut recording deadlocks.

## [3.4.7] - 2026-12-14

3.4.7 isolates every V4 pane and agent server in its own Linux systemd OOM scope, fixes Codex orchestrator event delivery after switching from Claude and importing a session, fixes Hangar Harness on Windows and multi-account setups, and restores dual-mode voice dictation with direct terminal insertion in Panes mode.

### Fixed

- **Per-pane systemd OOM isolation in GPUI V4 (Linux).** Wired `settings.pane_scopes` across `hangar-engine` and `hangar-gpui-term`, and moved both the pane's shell and its agent server (`hangar-harness`, `codex app-server`, `opencode serve`) into a dedicated transient user scope (`hangar-pane-<name>-<id>-<n>.scope`) so `systemd-oomd` terminates only a runaway worker instead of killing all of HangarAI.
- **Codex orchestrator recognition & event delivery after Claude session import.** `codex_attach` now joins, briefs, and switches to late-loaded or imported threads on `TurnStarted`, `ItemStarted`, `ItemCompleted`, `on_status`, and queued `deliver()`; `pane_agent` falls back to typing queued events into Codex's composer if the user exits `--remote` and manually runs `codex resume <id>`; and GPUI V4 Panes menus now expose **Make orchestrator / Stop orchestrating**, sync `ws.orchestration.orchestrator_agent`, and automatically announce role changes on live panes.
- **Hangar Harness on Windows & multi-account setups.** Injected managed account environment variables (`CLAUDE_CONFIG_DIR`, `CODEX_HOME`, `CODEX_SQLITE_HOME`, Antigravity profile) into `HangarHarness` panes, routed streaming pane messages directly through `bridge_enqueue`, surfaced fatal pre-turn `Event::Error` messages visibly in Chat view, added Windows CLI install directories (`Codex\bin`, `%APPDATA%\npm`, `.claude\local`), and unwrapped npm `.cmd`/`.bat` shims directly to `node.exe` with `CREATE_NO_WINDOW`.
- **Dual-mode voice dictation & direct terminal insertion in Panes mode.** Read live `window.modifiers()` on `Ctrl+Space` and ignored OS key-repeat events while holding so both hold-and-release and tap-to-toggle work without spamming, and delivered transcripts directly into the focused terminal pane via bracketed paste in Panes view.

## [3.4.6] - 2026-12-14

3.4.6 upgrades the GPUI V4 Chat & Workers experience with live-enriched worker rail cards, a 1-click agent/harness switcher and context gauge in the composer, a compact chat header bar, accurate active-workspace indicators, denser board cards, and a fix for multi-line queued messages.

### Added

- **Rich live Workers rail cards.** Worker cards now display the model's official brand logo (`Claude`, `OpenAI`, `Gemini` even on Hangar Harness), the real board task title instead of a truncated branch slug, live current tool action (`Edit · lib.rs`, `Bash · cargo test`, or `report_progress` note), a 1-second live turn elapsed timer (`2m 14s`), animated delivery pipeline stage badges (`Merging`, `Checking`, `In review`, `Landing`, `Queued`), and a 2px bottom progress bar.
- **1-click agent / harness switcher in Chat composer.** Replaced the static harness badge with a clickable switcher (`Hangar Harness`, `Claude Code`, `Codex`, `Antigravity`, `OpenCode`) that respawns the pane directly from Chat view and keeps workspace `orchestrator_agent` settings in sync.
- **Discreet context usage gauge in Chat composer.** Added a compact fill bar + `%` indicator next to `Effort` with a detailed token usage tooltip (`used / window tokens`) and warning/danger tones at 75%+ / 90%+.
- **Compact Chat header bar.** Added a 34px top header bar in full-width Chat view showing live status dot, pane name, role pill (`Orchestrator` / `Worker`), agent · model summary, and docked tool-details (`⌄`) and replay (`↻`) controls.

### Fixed

- **Sidebar active workspace dot priority.** Prioritized `Working` over `Yours` in `Counts::dominant()` so workspaces with running workers keep their active green dot even after the orchestrator finishes its turn.
- **Multi-line queued prompt overflow.** Collapsed newlines to a single-line preview with `overflow_hidden` and a full-text tooltip in `Composer::render_queue` so multi-line queued messages (e.g. URL + instructions) never bleed vertically over `"Waiting for … to finish"`.
- **Denser Kanban board cards.** Reduced bottom-dock board card height from 96px to 82px (5px gap) so more cards fit per column without scrolling.

## [3.4.5] - 2026-12-14

3.4.5 defaults all CLIs to bypass permissions in Hangar, fixes Hangar Harness conversation history and session resume across restarts, redesigns the chat model picker with search & provider tabs + active harness badge, animates running tool spinners, fixes legacy `chat-team` layouts in GPUI Panes view, and ensures `hangar-ai-gpui` is always bundled in Linux `.deb`/AppImage and macOS packages.

### Fixed

- **Bypass permissions by default across all CLIs.** Every CLI launched by Hangar (`Claude Code`, `Codex`, `Antigravity`, `OpenCode`, `Hangar Harness`, both orchestrated and standalone panes) now defaults to bypass permissions (`bypassPermissions` / `full-auto`), with an explicit `ask` opt-out in Orchestration settings (plus live `switch_policy` on running Harness panes) and full respect for custom CLI command flags and Enterprise `AskOnly` policy.
- **Hangar Harness session resume & conversation history across restarts.** Passed `--resume <session_id>` through `hangar-harness` into account CLI backends (`claude-account`, `codex-account`, `agy-account`), preserved resumed session IDs without overwriting them with `hangar-` stand-ins, loaded underlying CLI transcripts (with internal briefing stripped + live streaming tail) on restart, and persisted `harness_told` JSONL logs to disk.
- **Hangar Harness orchestrators prefer Hangar Harness workers.** Added an orchestrator briefing fragment so a Hangar Harness orchestrator keeps multi-provider workers (`claude-account/...`, `codex-account/...`, `agy-account/...`) on `agent: "harness"` by default unless native external CLIs are explicitly requested.
- **Chat composer harness badge & redesigned model picker.** Added a compact badge showing the active harness/agent in the composer bar and rebuilt the model selector with an auto-focused live search input, clickable provider tabs, a pinned header + dedicated scroll list, and cleaner rows.
- **Animated `Running` and `Loading` spinners.** Replaced static `LoaderCircle` icons in GPUI chat tool cards and loading states with GPU-animated `Spinner` elements.
- **GPUI Panes view on legacy v3 `chat-team` workspaces.** Automatically switches legacy `chat-team` layouts onto the real tiled `terminals` layout when opening Panes view so Hangar Harness chat tiles and workers render cleanly instead of *"This view is not available yet"* placeholders.
- **Linux `.deb`/AppImage & macOS packaging.** Passed `-p hangar-app` to `cargo packager` and added build-time assertions so `hangar-ai-gpui` is always bundled alongside `hangar-ai`.

## [3.4.4] - 2026-12-14

3.4.4 fixes live account quota progress bars in the V4 GPUI preview (`hangar-ai-gpui`).

### Fixed

- **Account quota progress bars in GPUI V4.** Persisted `BridgeEvent::Usage` rate limits atomically to `account-usage.json` inside `EngineHost`, seeded and republished live figures to account rotation (feeding Plan cards, Night Shift, Connected Computers, and Hangar Account sync), and applied incoming usage reports immediately in `PlanCards` without waiting on disk reads.

## [3.4.3] - 2026-12-14

3.4.3 fixes Codex remote session resumes with permission overrides, deduplicates favorited workspaces in the V4 sidebar, makes stale « Needs you » cards dismissable and auto-cleared, and wires all custom **Settings › Shortcuts** bindings (including `Ctrl+Space` for voice dictation) live into GPUI.

### Fixed

- **Codex `--remote` resume with permission overrides.** Omitted permission overrides (`approval_policy`, `sandbox_mode`, `approvals_reviewer`) from the `codex --remote ... resume <id>` TUI client line while keeping them on `codex app-server` (and on fresh threads / floor launches), fixing `Error: Permission overrides are not supported when resuming a remote task.` on pane and Hangar restarts.
- **Custom Shortcuts in GPUI V4 (including `Ctrl+Space` for voice dictation).** Loaded and live-synced `settings.keybindings` via `KeyBinding::load` across `Workspace`, `Chat`, and `Terminal` contexts without restarting Hangar, and updated push-to-talk modifier tracking so releasing any custom chord ends recording cleanly.
- **Workspace Favorites no longer duplicated in the sidebar.** Starred workspaces now appear exclusively under **★ Favorites** instead of repeating inside **Workspaces** / folders below, while retaining full context-menu and inline-rename actions and returning to their original folder when unstarred.
- **Stale « Needs you » entries & one-click cleanup.** Forwarded GPUI terminal keystrokes to clear screen-detected prompts (like folder trust dialogs), stopped resurrecting waiting states for sleeping or removed workspaces, added a dismiss button to every « Needs you » card (including `Waiting` dialogs), and added a **Clear all** button in the section header.

## [3.4.2] - 2026-12-11

3.4.2 fixes Claude Code launching in Windows PowerShell / Command Prompt panes when MCP servers are attached.

### Fixed

- **Windows PowerShell / Command Prompt Claude Code `--mcp-config` launch error.** Adapted placeholder `--mcp-config` environment references to the actual shell spawned by the PTY (`$env:HANGAR_MCP_CONFIG` in PowerShell / `pwsh`, `"%HANGAR_MCP_CONFIG%"` in `cmd`, `"$HANGAR_MCP_CONFIG"` in POSIX / `fish` / Git Bash, `$env.HANGAR_MCP_CONFIG` in Nushell, and omitted in WSL), fixing `error: option '--mcp-config <configs...>' argument missing` on Windows.

## [3.4.1] - 2026-12-11

3.4.1 fixes top-bar navigation on Windows in the opt-in **Hangar V4 Preview** (`hangar-ai-gpui`), fixes a crash on voice dictation transcription, and adds push-to-talk key-release support so dictating never requires a mouse click to finish.

### Fixed

- **Windows V4 Preview top-bar navigation (`hangar-ai-gpui`).** Scoped `WindowControlArea::Drag` strictly to non-interactive title-bar drag regions (brand + spacer) instead of the whole `TitleBar`, preventing Windows `WM_NCHITTEST` (`HTCAPTION`) from swallowing clicks on Settings, Inspector, Navigator, Bottom dock, Command Palette, Notes, New Pane, and the Workspace Switcher. Also defaulted non-Linux windows to an opaque surface when translucency/blur is off.
- **Voice dictation crash on transcription completion.** Avoided re-entrant `GlobalDictation` reads during `on_window_closed` by mirroring the floating pill's `WindowId` outside the entity and deferring `window.remove_window()`.
- **Push-to-talk voice dictation on key release.** Holding the dictation shortcut (`Ctrl+Alt+V` globally or `Ctrl+Shift+D` in chat) and releasing any key in the chord now automatically stops recording and transcribes without clicking the mouse (quick tap remains hands-free toggle; `Escape` cancels).

## [3.4.0] - 2026-12-10

3.4.0 ships the opt-in **Hangar V4 Preview** alongside classic HangarAI v3 — bringing the brand-new native GPUI desktop interface (`hangar-ai-gpui`), the bundled **Hangar Harness** Rust agent runtime (`hangar-harness`), V4 multi-agent orchestration, workspace favorites, redesigned Voice & Settings, live dev-server previews, OS sandboxing, and major security & performance upgrades. **Existing installs stay on classic v3 by default**; you opt in whenever you want via the one-time startup prompt or **Settings › Experimental** (and can switch back anytime).

### Added

- **Opt-in Hangar V4 Preview (`Settings › Experimental` + one-time startup switcher).** HangarAI now bundles both the native GPUI app (`hangar-ai-gpui`) and the `hangar-harness` binary beside classic `hangar-ai` on Linux, macOS, and Windows. Classic v3 remains the default; opting into **Hangar V4 Preview** enables the native GPUI app, offers **Hangar Harness**, and unlocks V4 orchestration while sharing the exact same `state.json` (switch back at any time from **Settings › Experimental** or via `--classic` / `--gpui`).
- **Native GPUI desktop interface (`hangar-ai-gpui`).** Faster cold boot and lower memory usage, orchestrator-first 1+8 pane grid, redesigned Chat mode (compact composer, horizontal-scrolling diffs, copy buttons, unread jump pill), lazy-mounted bottom dock, live SSH Nodes management, native WASM kit tabs, 33 WCAG-verified themes, and a spacious 4-category Settings layout.
- **Bundled Hangar Harness (`hangar-harness`) — multi-provider Rust agent runtime.** Supports Anthropic, OpenAI, Google Gemini, OpenRouter, Groq, Ollama, and subscription accounts with lean child flags (~178 MB active RSS vs. ~406 MB), Wire v2 (`init`, `ControlResponse`, `RewindFiles`, `--output-schema`), prompt caching with 5m/1h TTL (`--prompt-cache-ttl`), `--max-budget-usd` per-model cost guard, deferred MCP `tool_search`, spill-to-file large tool outputs, Hook Engine v2 with zero-cost Rust per-edit security scanning, native `/code-review`, `/security-review` and `/context`, cross-provider Advisor mode (`--advisor`), auto-memory & `.claude/rules/` `@import`, read-only LSP tool, and OS sandboxing (`bwrap` on Linux / Seatbelt on macOS via `sandbox.enabled` or `HANGAR_HARNESS_SANDBOX=1|strict`).
- **V4 orchestration & delivery upgrades.** Typed agent mail (`task_ask`, `task_reply`, `worker_send --interrupt`, `.hangar/mail.jsonl`), worker resume across restarts, attempt records with identity fencing (`.hangar/attempts.jsonl`), idempotent `request_id` control receipts, `.hangar/project.toml` worktree setup, Chat↔Terminal adoption, docked worker approvals, 2-stage Find→Verify delivery review with trust-anchored `REVIEW.md` and 3-tier severity, and lock-free per-worker Cargo build lanes with automatic `sccache` wiring.
- **Desktop Live Dev-Server Preview Pane & Branch-Level Diff Review Notes.** Launch and supervise `.hangar/launch.json` or `localhost` dev servers inside the GPUI Preview pane with external-origin approval, console/network diagnostics, DOM element picker, PNG screenshots, and inline/branch-level diff review notes in Git › Changes.
- **Workspace Favorites.** Pin favorite workspaces to the top of the sidebar with one-click star or context menu (completely hidden when empty and orthogonal to folders).
- **Voice › Microphone picker, live VU meter & conflict-free shortcuts.** Pick any input microphone (PipeWire/cpal), test live input levels directly in **Settings › Voice**, and use conflict-free dictation shortcuts (`Ctrl+Alt+V` + GNOME-safe presets).
- **Zero-secret AI Accounts Roster & Plan usage sync.** Share your linked AI accounts roster and live Plan usage across connected PCs and Hangar sessions via your Hangar Account without ever uploading credentials.
- **Node & Cloud operational hardening.** `hangar-node` gains `/healthz`, `/metrics`, and `--retire-at`; `hangar-box` blocks cloud IMDS endpoints; Hangar Mobile adds Revoke-All sessions with 18-hour step-up.

### Security

- **Strict `deny → ask → allow` harness permissions & single-pass bash analysis.** Control-plane path protection, worktree confinement, sensitive environment scrubbing for bash commands, and symlink-safe shadow-repo restore (`dry_run`).
- **Workspace bundle secret filter & persistent approvals.** Cloud workspace bundles exclude sensitive files (`.env`, keys, credentials, LFS, `>100 MiB`) without losing local data on restore, alongside additive control-plane risk analysis, disk-persisted approvals, and worker worktree locks.

### Fixed

- **Windows Antigravity CLI MCP workspace resolution.** Exported `HANGAR_WORKSPACE` to PTYs and added a 3-tier workspace fallback (`HANGAR_WORKSPACE` → `PWD` → pane lookup via `HANGAR_PANE_ID`) so `board_*` tools resolve the right workspace on Windows instead of an empty fallback board.
- **Connected Computer terminal copy/paste & live peer Plan usage.** UTF-8-safe ConPTY input chunking prevents paste corruption/garbled `^V` on remote Windows PCs, and peer Plan usage refreshes its heartbeat cleanly.
- **GPUI stability & UI polish.** Fixed a UTF-8 slicing panic on terminal links containing multi-byte separators (`· /path`), fixed close-to-tray behavior (`keep_running_on_close`), resolved real worker task titles in pane headers, and fixed blank model chips showing an orphan `· high` badge.

## [3.3.1] - 2026-12-08

3.3.1 unhobbles HangarAI's multi-agent harness (simpler briefs, live time & budget signals, bounded retries, unattended issue reporting), replaces the `Fast / Balanced / Safe` speed selector with one unified fast & safe delivery pipeline, and fixes Codex 0.174+ floor delivery.

### Added

- **Unattended harness issue reporting (`report_issue` & `list_issues`).** Workers and orchestrators can now log environment, credential, task or silent tool problems to `.hangar/harness-issues.jsonl` (with `/api/issues` HTTP routes) without blocking unrelated work, giving future harness audits real evidence.
- **Live time and budget signals for Night Shift and orchestrator briefings.** Active Night Shifts now surface elapsed time, time remaining until stop, and plan/credit budget spent vs. remaining in Night Shift updates and post-compaction briefings; orchestrator briefings also report how long each active worker has been running.

### Changed

- **One unified delivery pipeline (removed `Fast / Balanced / Safe`).** Workers default to isolated git worktrees (with `worktree: false` still available), deliveries land immediately so downstream tasks stay unblocked, the workspace check runs in the background right after (reverting cleanly on failure), and review runs only on genuinely risky changes (auth, secrets, billing, migrations, CI/release, deletions, or large diffs). Existing `state.json` and `night.json` files continue to load seamlessly.
- **Unhobbled orchestrator, worker and reviewer briefs.** Removed the check-command contradiction between worker role and brief, eliminated redundant post-landing full re-checks, replaced rigid task-sizing buckets and templates with context-driven delegation and clear completion criteria, dropped all-caps boosters in favour of `effort`-first tuning, and added explicit persistence guidance against premature stops.
- **Bounded delivery retries (`3/3`).** Consecutive branch-fault failures (`CheckFailed`, `ChangesRequested`, `Conflict`) now track per-worker attempt rounds (`delivery failure n/3`) and pause cleanly at 3 with an actionable escalation to the orchestrator instead of looping indefinitely (environment and build-machine faults do not count against the budget).

### Fixed

- **Codex CLI 0.174+ worker brief delivery on Windows/floor panes.** Recognized Codex 0.174's horizontal rule dividers (`──────`) around the composer so floor briefs deliver reliably instead of stalling as an unrecognized screen.

## [3.3.0] - 2026-12-08

3.3 makes parallel multi-agent orchestration faster and calmer, redesigns the sidebar **Plan** cards, and fixes four desktop issues on Windows, narrow panes, update restarts and dictation.

### Added

- **Active team awareness for workers and reviewers.** Workers' briefs, live workspace briefings and delivery reviewers now list active sibling workers, their tasks and claimed paths so parallel agents stay out of each other's way without extra messages from the orchestrator.
- **Broadcast `pane_send`.** Send one message to several panes at once (`panes: [...]`, `"workers"`, or `"all"`), and get a clear hint naming the completed task when targeting a worker pane that just closed after landing.
- **GPU backend flags (`--software`, `--gpu-backend <backend>`).** Start HangarAI in CPU software rendering (`--software`) or force a specific `wgpu` backend (`--gpu-backend dx12|vulkan|gl`) whenever a graphics driver misbehaves.

### Changed

- **Redesigned multi-account Plan cards.** The sidebar **Plan** block now renders each account in a subtle rounded card with a status dot, compact agent pill, top-right reset time (with full localized tooltip), thicker rounded progress pills and clean `3P 5 h` / `3P 7 d` labels that never overlap the bar.
- **Smoother parallel worktree orchestration.** File `owns` declarations in isolated worktree mode are now soft coordination hints instead of hard claim locks, delivered tasks no longer block follow-up claims, `Fast`-mode briefs reflect auto-merge without waiting for a manual review, stacking failures report the conflicting files, and workers default to balanced effort unless asked otherwise.

### Fixed

- **Windows startup crash on hybrid AMD + NVIDIA laptops (`0xc0000005` in `atio6axx.dll`).** HangarAI on Windows now probes Direct3D 12 first and pins `wgpu` to DX12 when available instead of probing AMD's OpenGL driver on launch.
- **Dictation saying « Nothing heard » on quiet microphones.** Lowered the silence-trim threshold below the voice gate, switched silence detection to a peak 100 ms window instead of whole-clip RMS, and added gentle auto-gain for quiet speech so soft microphones transcribe reliably instead of being discarded.
- **Update banner « Restart » minimizing to tray.** Clicking **Restart** after downloading an update now exits the process directly to apply the update instead of triggering close-to-tray.
- **Close (`×`) button clipping on narrow panes.** Pane headers now clip their left title/chip cluster inside available space and hide branch/account chips earlier on narrow panes so action buttons and **×** stay reachable.
- **Calmer orchestration feed and Codex workers.** Codex workers launch with startup update checks disabled (`check_for_update_on_startup=false`), false `WorkerIdle` alerts during active delivery or blocked tasks are suppressed, restored idle workers are surfaced clearly after a restart, and noisy HQ `PaneWaiting` events are filtered out.

## [3.2.0] - 2026-12-03

3.2 introduces **HangarAI Enterprise** — organizations, seats, roles, a 0-credit software-only mode or shared team credit pool, cryptographically signed desktop policies, verified domains and OIDC SSO — alongside Antigravity, OpenCode and Chat View fixes.

### Added

- **HangarAI Enterprise.** Create and manage an organization from `hangarai.dev/account/#organization` (or provisioned on annual invoice contracts from `/admin`), with roles (**Owner**, **Admin**, **Billing**, **Member**), seatless admins and billing managers, instant seat assignment and revocation, remote sign-out of a member's computers, email and reusable team invite links, access request approvals, team usage overview, and a filterable audit log exported as CSV or JSON.
- **0-credit software-only mode or shared team credit pool.** Choose **Software only (0 credits)** for local, governed desktop licenses with zero cloud spend, or **Team credit pool** for shared credits across seats with optional per-member monthly caps, organization credit packs and capped PAYG. Hybrid billing supports self-serve per-seat Stripe subscriptions (with prorated seat and mode adjustments) and invoice contracts.
- **Cryptographically signed organization policies.** Policies (`OrgPolicy`) are signed inside the `hga1` account proof and enforced both on the server and offline-safely in the desktop app: **Zero-Cloud strict local mode**, per-service cloud toggles (Cloud Builds, hosted nodes, dictation, image generation, share links, Hangar Mobile relay, statistics sync), allowed AI agents, worker permission caps (**Ask only**, blocking `bypass` / `--dangerously-skip-permissions`), mandatory worktree isolation, and minimum app version. Controlled settings show a quiet **Managed by \<Org\>** lock in the app.
- **Verified domains and Enterprise OIDC SSO.** Verify company domains with a DNS TXT record (`_hangar-verify.<domain>`) with optional auto-join and auto-seat assignment, and configure OIDC SSO (Okta, Microsoft Entra ID, Google Workspace, or custom OIDC) for both web and desktop loopback sign-in, with JIT provisioning and optional enforced SSO.

### Changed

- **Faster releases.** `[profile.dist]` switches to parallel ThinLTO (`lto = "thin"`, `codegen-units = 16`) while keeping `strip = "symbols"` hardening on `hangar-app`; `hangar-node` x86_64 and aarch64 compile in one multi-target pass, Linux and Windows release phases run in parallel with `lld` and `sccache`, and macOS caches `cargo-packager`.

### Fixed

- **Chat View shows the active agent's real models and efforts.** Clicking the model or effort chip on an Antigravity (Gemini), Codex or Claude pane now lists that account's real models and each model's supported efforts instead of hardcoded Claude aliases, displays human-readable labels, and switches model/effort using the agent's real mechanism.
- **Queuing a message works while Antigravity or OpenCode is working.** `mobile::ops::side_channel` now reads each agent's side-channel setting generically instead of returning none for Antigravity and OpenCode.
- **No duplicate Cloud tile when a run starts.** Starting a Cloud Build no longer opens a legacy Cloud preview panel beside an existing native `Kind::Cloud` tile or on layouts where `tiles::arrive` manages the Cloud tile.
- **An Antigravity worker gets its brief by itself.** The brief was held until something else was sent to the pane: it is now typed as soon as `agy`'s prompt is drawn, past its announcement, once.
- **Antigravity's quota shows.** Panes started from the desktop lost the settings that report it, so Settings › Accounts and the Plan card had no figures.
- **A worker's permission mode is the one it runs with.** When your own launch command in Settings › Sessions carries a permission flag (`agy --dangerously-skip-permissions`), `worker_spawn`, `worker_list` and the orchestrator's briefing say that mode and where it comes from, instead of the workspace's.
- **An OpenCode pane started from the desktop runs attached to HangarAI.** On a HangarAI OpenCode account it started plain `opencode`, leaving its server unused and HangarAI blind to it (no chat view, no turns, no brief): it now connects to its own server, gets its role before its first turn, and picks its conversation up again after a restart.

## [3.1.1] - 2026-12-02

### Added

- **An orchestrator sees what its Antigravity workers run with.** `worker_spawn`'s answer, `worker_list` and its briefing say each worker's permission mode (« ask », « bypass »…, with `agy --dangerously-skip-permissions` for bypass) and that only you change it, in the workspace's **Orchestration… › Permissions**; a task that asks for Bypass while the workspace is not in it is pointed out. The briefing's **Models** has an Antigravity line, read from your account's `agy models`, each base with its efforts, and the answers name the model each worker really runs (`gemini-4-neon-high`): a worker takes a base with an effort or a full id, and HangarAI always starts `agy` on the base and the effort, which `agy` requires. An Antigravity worker's brief names HangarAI's tools as `agy` calls them (`call_mcp_tool` on `hangar_tools`).
- **Install any offered agent where you look for it.** Settings › Accounts lists every agent HangarAI offers; one that is not installed shows « OpenCode isn't installed on this computer » with **Install OpenCode** (and npm, Homebrew or winget when they are on the machine), running the same installer as the **Set up your coding agents** sheet with its output in the card, and turning into the agent's accounts once your `PATH` has it. The sheet opens on purpose from the command palette (**Coding agents…**) and from **Install or check your coding agents** in Settings › Accounts.
- **An Antigravity pane without Hangar's tools says so at once.** When its hooks have not spoken 20 seconds into its first turn, the Hangar plugin isn't loaded in it: the pane waits on you with « Hangar's tools aren't loaded here — connect Antigravity », the **Connect** card comes up in Needs you, and a worker's orchestrator hears it right away, to stop the worker and start it again once you connected, instead of learning at the end that it could neither read its task nor deliver.
- **Mark a question of Needs you done.** Each question has **Done** (✓ beside **Answer**, in the row's menu, or Shift+Enter): the row leaves at once with « Marked done · Undo » for 5 seconds, then the task's needs-you label goes and its orchestrator is told you did your part.

### Changed

- **Fable and Mythos only when you ask for them.** An orchestrator picks them for a worker only when you ask, and then at effort high at most; no worker runs above effort xhigh unless you ask, and a retry stops at xhigh. HangarAI 3.1.0 gets this guidance too, without updating.

### Fixed

- **A Codex orchestrator hands work to HangarAI's workers, not to sub-agents of its own.** Codex's own sub-agents are off in an orchestrator's and a project manager's Codex panes, HangarAI's tools come first in every Codex role instead of hidden behind a search, the role stays through Codex's compactions, and a Codex orchestrator reads it in Codex's own terms: start workers with `worker_spawn`, then end its turn. Workers keep Codex's defaults.
- **Codex workers on Windows get their brief.** A Codex pane on Windows showed « not attached » and never received its role or its brief: each one now has its own Codex server, ended with the pane. Without it, HangarAI types the role, the brief and your queued messages into Codex itself, so a pane no longer sits « Idle » with messages waiting.
- **A connected computer's panes look as they do on that computer.** A Windows PC's panes were drawn garbled (words run together, overlapping lines, leftover fragments): a pane now starts from the PC's own screen instead of replaying its last output, and takes the size of the screen that last showed it or typed in it, without **Take over**. A PC still on 3.1.0 or earlier is made to redraw its console.
- **A file or image dropped on a connected computer's pane goes to that computer.** Its agent was given this computer's path, where the file does not exist; the file is now sent over first, in the terminal and the chat view. Actions that cannot apply to a remote pane (its changes, its account, its shell, its queue) are greyed with the reason, and **New … pane** and the agent picker list that computer's own agents.
- **A connected computer's pane answers as fast as the network allows.** A keypress took about 10 ms more than the link itself to come back, and fast typing up to 35 ms more: frames now leave at once from a quiet link, and the links to the relay send small writes without waiting. Through the relay, a key's echo now costs only 3 to 4 ms more than the network.
- **Antigravity workers get their brief and HangarAI's tools.** The brief is submitted past `agy`'s announcement screen; turning on Settings › Sessions › Antigravity really installs HangarAI's plugin into `agy`; a worker refused for want of it asks you once in Needs you; signing in to Antigravity from HangarAI shows who signed in at once.
- **Workers are no longer named after you.** Pane names skip your own names (your git user name, your system account's name, your HangarAI account's name), whatever their case or accents.
- **Claude Code's chat view finds its conversation when the folder is a symbolic link**, and so do the context meter and the session list.

## [3.1.0] - 2026-12-02

3.1 replaces the license with your HangarAI account: you sign in once, and the account holds
your plan, your credits and your computers. There is no key to type and no seat to count.

### Added

- **Settings › Account.** Who is signed in, your plan and its renewal, your credits and their history, pay as you go, your subscription, **Invite & earn**, and your computers: every computer you signed in on, this one first, each with its name, its system and when it was last seen. **Rename** one, or **Sign out** one from here or from hangarai.dev/account; it shows its sign-in screen the next time it asks the server, and what runs on it keeps running until then. **Delete my account** says what you lose (the plan's remaining days, the credits), cancels your subscription first, then deletes everything.
- **A computer without a screen signs in from its terminal.** `hangar-ai account sign-in` prints an address and a short code: open the address on any device (or type the code in your account's Computers) and confirm with **Connect**, and the server, the build machine or the CI runner is signed in. `hangar-ai account status` says your plan and this computer, and `hangar-ai account sign-out` signs it out. Where the system has no keychain, the sign-in is kept in a file of the app's data folder that only you can read, and the command says so. Exit codes: 0, 64 (not a command), 70 (this computer's trouble), 75 (the server cannot be reached, or the code was not confirmed in ten minutes), 77 (a refusal, or, for `status`, no sign-in or an account HangarAI may not be used on). The [install guide](docs/guide/install.md) has the steps.
- **HangarAI opens when our server is down.** The app asks the server what your account is on when it starts and while it runs, and keeps the last answer that let it open for 72 hours: if the server cannot be reached at launch, HangarAI opens on that answer and the title bar says « Server out of reach · checked 5 h ago ». It never opens on it after a refusal (a signed-out computer, a suspended account, an ended plan).
- **OpenCode, a third agent.** Pick it in every agent picker, as a pane, an orchestrator, a worker, a delegate or the reviewer of a delivery. HangarAI installs it for you and finds it when it is already there. **Settings › Accounts › OpenCode** keeps one account per provider: sign in from Hangar with a key, in the browser, with a device code or with a command, or **import from my OpenCode**; the free models need no login. Its models are picked by provider, model and effort from your own account's list, and each pane has its own server so its account's limits, « limited until » and the usage of Go's windows and each key's spend show on the pane. At a limit, the panes and workers start again on another account connected to the same provider, with their session carried over. Its permissions (with **Always allow**) and its forms with typed fields are answered from the chat view, Needs-you, Hangar Mobile and Discord; images you attach reach it, and the images it generates show inline in the conversation. Its sessions are listed per folder, resumed, forked and carried to another account, and count in the statistics (models by provider, its own cost) and in the context gauge. Hangar's tools and kits reach it at each launch, and it runs on your nodes.
- **Antigravity CLI, beta.** Google's agent is offered beside Claude Code, Codex and OpenCode. Its **setup card** installs it (Homebrew or winget), signs you in with Google or an API key, and **Connect HangarAI to Antigravity** installs the plugin that lets it use your board, memory and tools. Its usage, quota windows and resets, cost, model and mode come into the pane from its status line. Its permissions and questions are answered from the chat view, Hangar Mobile and Discord, and its first-folder trust and survey are answered for workers. **Settings › Accounts** holds several Google accounts, with Google's terms said before you add a second or switch. Kits have **Add to Antigravity**, the delivery reviewer and the delegates can run on it, the history and statistics read its sessions, and it runs on nodes. The **Antigravity** weekly watch tells us when a new version changes something Hangar relies on.
- **Workers spread over your accounts.** Tick the accounts and the CLIs each workspace may use, and the orchestrator spreads its workers across them; a worker stopped by its account's limit moves to another ticked account, and the chat view and Hangar Mobile say which account each worker runs on. `worker_spawn` and the board take an account, and a task can suggest one.
- **Each agent's models are your account's own.** Claude Code, Codex, OpenCode and Antigravity ask their own account which models it can use; every model picker (panes, workers, Hangar Mobile, nodes) shows them with their age, a refresh, and a notice when a new one appears or one is retired.
- **Every agent leads and works with every other.** Any of the four can be the orchestrator of workers running another one, and a message one agent sends another goes through its channel, labelled « [Hangar] From agent », rather than typed in its composer. This was measured end to end on real panes, pair by pair, and the results are in the guide.
- **Hangar Mobile follows the agents.** Each pane is named by its agent, any agent's conversation opens on the phone, typed forms are answered field by field, « Limited until … » shows in the pane list, the header and the conversation, the account of each worker is shown, and the orchestrator can be reopened or switched to another agent from the phone.
- **Reopen the orchestrator, or change its agent.** After it closed or stopped, reopen the workspace's orchestrator, or switch it to another agent from **Switch to…** in the pane's menu or **Change the orchestrator's agent…**.
- **A memory per workspace.** Each workspace has its own memory, searched and written by default, and a global memory holds what is true everywhere.
- **Live data.** Hot values (model tables, agent versions, the briefs, the service switches) are updated from a signed pack without waiting for a release; **About** says what is live, and a pack that is not signed by our key is refused.
- **Report a bug from the app.** A sheet with the window's capture and masked recent logs goes to us, is kept offline and sent later; OpenCode and Antigravity have their own bug forms.
- **Usage statistics, only if you turn them on.** The first launch asks; **Settings › Privacy** changes it at any time. The site's footer, the FAQ and the privacy page say what is sent (anonymous, EU-hosted) and for how long it is kept.
- **HangarAI Cloud's use policy is accepted where you look.** An agent's first cloud run waits in Needs-you for your acceptance, **Settings › Cloud** shows it, and the agents' daily budget is yours to set.
- **Cloud builds with your own image.** A job can run in the image you name, and builds of Hangar itself run on HangarAI Cloud.

### Changed

- **HangarAI is used with a HangarAI account, not a license.** Sign in with GitHub at the first launch (no card; the 14-day trial starts there: one per account, and one per computer), and your plan is on your account. The key and the *Settings › License* page are gone, and so is the *license screen*: without a plan, HangarAI shows its plans' screen. Buying needs the account too, from the app or from hangarai.dev: what you buy lands on the account, and the page you come back to no longer shows a key.
- **No limit on computers.** The 3 seats, **Manage computers**, **Deactivate this computer** and the screen *Your 3 computers are taken* are gone: your plan works on every computer you sign in on, free ones included. An account seen on many computers in a day is flagged for a person to read; nothing is blocked.
- **Your 3.0 plan moves to your account by itself.** The first time 3.1 opens, it asks you to sign in once if you were not signed in, and the plan, the credits, the subscription and the trial you had are on your account from then on. Nothing is typed. A 3.0 license key you still have can be typed once, on hangarai.dev/account, if a plan did not find its account.
- **The free plan of installs from before 3.0 is on every computer of its account**, not 3. Everything else it gives is as before: 30 credits a month for dictation. It stays asked for until 2027-01-31.
- **The words.** The app, hangarai.dev, the guide and the pages that sell and describe HangarAI say « your account » and « your plan », not « your license »: *Settings › Account*, « Pro, Max or the trial », « the same account » for your computers. « License » stays in the legal terms as the right to use the software, and for the open-source licenses.
- **The privacy page, on the site and in the guide,** says what the account sends and stores: the computer's hash and a second signal, the app's version, the plan's signed answer, kept for 72 hours; deleting your account deletes the plan and the credits.
- **Codex 0.172 throughout.** HangarAI speaks Codex 0.172's protocol, and a Codex you delegate a task to now asks you its questions like a pane does: they wait in your needs-you list, the chat view, Mobile and Discord, and your answer goes back to it, even after its turn ended.
- **Lists are sorted by what needs you.** One rule everywhere: what waits on you first, then what runs, then what is starting, then « Finished · N » folded. It applies to the navigator, the palette, menus, the tray, the session picker, the Board, Activity, Files and Shared tiles, the Agents tab, Cloud runs, Deliveries, Machines, kits, nodes, Hangar Mobile, the Discord dashboard and `/status`, and the site's account area.
- **The Agents tab says what each agent is really doing.** Its real phase, in progress first and the finished apart.
- **Needs-you holds only what you can act on now.** A question or a permission that waits on you shows; Hangar's own notes do not, and the entry goes as soon as your part is done.
- **Every agent picker offers every agent**, and what an agent may do is read from what it can do, not from its name.
- **Every update is required.** An older HangarAI waits on the update gate until the newer version is installed; **Retry** puts the same release in place again.
- **The relay takes large uploads.** An upload to a relay is no longer cut at 30 seconds while it is still coming.
- **A pane says when it waits on its provider.** An agent held by its provider says so, and an orchestrator's wait is heard.
- **Tile headers fit their width.** The cross and the « … » menu always stay.

### Fixed

- **A Claude Code pane is always a Claude Code**, including one typed into a shell, for Hangar Mobile, the chat view and the toolbar menus; a pane launched without a side channel is no longer held as resuming.
- **Questions and trust are answered.** A Codex question asked in a message outlives its turn and is answered from your answer; a worker's folder on a node is trusted for Claude Code's account, and the wait is said when it cannot be.
- **The chat view rests when nothing changes.** No tick at rest, and a read that brings nothing new keeps its layout.
- **Hangar Mobile follows a pane started again under a new id** (a crash restarted, an account rotation) instead of taking it for gone.
- **A credit pack you bought is applied once**, with its receipt, and refunds find it.
- **A server restart no longer costs a cloud run its job**, no zombie Cloud Builds stay on a lost machine, and a job's image is kept off the machine's egress.
- **When the image provider refuses every request**, you are told it is unavailable for a moment, and nothing is charged.
- **The buy page no longer shows « Mock mode »**, and the Plan card's reset text is cut under the account's name instead of past the edge.

## [3.0.1] - 2026-11-26

### Added

- **Required updates.** HangarAI downloads required updates in the background and waits for you to restart. Older apps that cannot open Stripe checkout are asked to update before buying.

### Changed

- **HangarAI is sold through Stripe.** Pro, Max, credit packs and pay as you go are paid at Stripe's checkout, and Stripe is now our merchant of record: it sells HangarAI, takes the payment, applies the VAT of your country and sends your receipts and invoices. **Manage subscription** and **Upgrade to Max** open Stripe's customer portal. Your license key is no longer emailed: the page you come back to after paying shows it, with a *Copy* button, and **New key** in your account at hangarai.dev/account makes a new one when you need it (the old one stops working; the computers already using the license keep it); Link emails the receipt. Settings › License, the site, the pricing questions, the referral program's examples and the legal pages (sale, refunds, right of withdrawal, privacy and cookies) say so.
- **The free license of installs from before 3.0 runs on 3 computers, not 1.** Any computer signed in to the HangarAI account that holds it takes one of its 3 seats while one is free, whether it had 2.x on it or is a new install (which gets a seat of it instead of a trial), managed from **Manage computers** in your account as a paid license's are. With the 3 taken, HangarAI says so (*Your 3 computers are taken*), with *Manage computers* and *Try again*. Free licenses given before have 3 seats now too.

### Fixed

- **The numeric keypad works everywhere.** With NumLock on, its digits, `/ * - + .` and its Enter type what they show in the terminals (on Linux and Windows the digits sent Home, End and the arrows) and in every field of the app: in the command palette, its 8, 2, 9 and 3 type their digit instead of moving the choice. In application keypad mode (`ESC =`) the terminals send xterm's keypad sequences, modifiers included; with NumLock off the keypad is the navigation block, its middle key Begin. Mod+1 to Mod+9 and Alt+1 to Alt+9 work from the keypad's digits too.
- **The conversation (Chat + team) can be selected and copied.** Drag across paragraphs and messages, double-click a word, triple-click a paragraph, Shift+click to extend, and copy with Ctrl/Cmd+C or the right-click menu (*Copy*, *Select all*); copied text keeps paragraphs, list markers and code lines, and each code block has a *Copy* button on hover.
- **A new Codex pane takes its first message by itself.** With Codex 0.172, a session no turn has run in yet cannot be joined, so a worker's brief or a message sent to a Codex pane that had just started waited until someone typed in it. Hangar now starts that first turn itself and joins the session as soon as it has one.
- **Codex's questions can be answered from Hangar again.** With Codex 0.172, a question the agent asks you (« Which animal? Cat or Dog ») is a message rather than a dialog, so Hangar did not see it and a worker that asked one waited for an answer that never came. It now shows as a question in the chat, on Hangar Mobile and in Discord, the pane reads as waiting on you, and your answer goes to Codex as your own message: into the turn that asked, or as a new turn once that one ended. Typing in the Codex pane yourself, or stopping the turn, closes the question.
- **The chat view no longer blinks.** The « Meanwhile » line's count (« · 2 tasks created · 2 agents started »), the cards of the workers waiting and the lines of the cards shown in the conversation went blank at every refresh (every 2 seconds, and with a pane's output) and came back with the next read; they now stay still.

## [3.0.0] - 2026-11-22

HangarAI 3.0 is a paid app, with hosted features of its own, HangarAI Cloud, and an
orchestrator that lands finished work together in minutes. Installs of 2.5.1 and earlier keep
HangarAI for free.

### Added

#### Plans, credits and your account

- **Licenses.** A 14-day free trial: sign in with a HangarAI account (*Continue with GitHub*), no card asked, one trial per account. Then **HangarAI Pro**, 20 € a month or 192 € a year, with 3,000 credits a month, or **HangarAI Max**, 39 € a month or 374 € a year, with 10,000 credits a month and its Cloud Builds first in the queue, on up to 5 machines at once (Pro: 3). Move between Pro and Max at any time from **Manage subscription**, prorated. Prices include VAT; payments are handled by Polar. There is no Lifetime license. A license runs on 3 computers. Without a license HangarAI shows its license screen only, and your workspaces, board and memory wait for you untouched.
  - Already using HangarAI (2.5.1 or earlier)? Sign in to your HangarAI account at the first launch of 3.0 (*Continue with GitHub*, no card, nothing to pay) and your install gets a free license, held by your account, one per account: everything you had keeps working, with 30 credits a month for dictation. Then **Welcome to HangarAI 3.0** shows once what is new (one view in tiles and its layouts, the windows redone, the night shift, deliveries that land together, previews you act from and pasted images) and that your free license stays yours, with what Pro and Max add; **What's new in 3.0** in the command palette shows the new things again.
  - **Settings › License**: your plan, its renewal, its computers, your key, the rate of each hosted feature in credits and euros, **Upgrade to Max** and **Manage subscription**. A referral code can be given when you buy.
  - **Manage computers** frees a seat from your account. A license copied to more computers than it has seats is seen at its daily check; the copies then say so on a screen of their own, with *Manage computers* and *Try again*, never by stopping without a word.
- **HangarAI credits**, one balance for every hosted feature: Pro includes 3,000 a month, Max 10,000, the trial 150. Packs of 1,000 (3 €) and 5,000 (10 €) never expire. **Pay as you go**, off by default, keeps hosted features running past your credits up to a monthly limit you set. Every cost shows in credits with its euros beside it, at one rate across the app, before you spend.
- **Agents' spending.** What agents may spend on hosted features each day, per workspace (100 credits by default). Past it, and before any share link, an agent asks you in **Needs you**: *Allow once*, *Allow 200 more today* or *Deny*; it is told your answer and carries on.
- **Invite & earn.** Share your link from hangarai.dev/account and earn 30 % of what the people you bring pay, for as long as they pay; they get 1,000 credits.
- **Your HangarAI account** at hangarai.dev/account: your license and its computers, your credits and their history, pay as you go, your subscription and invoices at Polar, the downloads, and Invite & earn.

#### HangarAI Cloud

Hosted features that cost nothing until you use them, paid with your credits.

- **The Cloud space.** The cloud chip in the status bar, or **Show HangarAI Cloud** in the command palette: your balance; the machines and share links at work; the history of what each service spent, by day, filtered by service and period, with a receipt for every line. **Settings › Cloud** lists each service with its rate and what leaves this computer.
- **Dictation, hosted.** Hold the key and speak: the audio is transcribed on HangarAI's server (Groq's Whisper) and never stored. About 0.66 credit a minute, two minutes at most a dictation; a transcription that failed on the way can be tried again.
- **Image generation.** Ask an agent for an image: its `image_generate` and `image_edit` tools draw or edit one (*Draft*, *Standard* or *Best*). It opens in a preview pane while it is drawn, is saved in the workspace (`.hangar/images/`), and the agent's answer gives its path and what it cost. An image the model refuses or the safety filter holds back costs nothing. The conversation shows it as a card, the Cloud space as a line of its history.
- **Share links.** **Share link**, in a preview pane's header, publishes an image, a page, a PDF, a Markdown document or a 3D model, up to 100 MB, for 30 days: the sheet says what goes, until when and what it costs, then copies the link and shows its QR code. Anyone with the link opens it at hangarai.dev/s/…, served from share.hangarai.dev, apart from everything else, with a *Report* button. Extend a link up to a year, copy it or delete it from the pane's *Shared* chip or from the Cloud space. Agents publish with `share_publish` (after your OK, unless the workspace lets them), and list and delete their own links.
- **Cloud Builds.** Run a build, a test suite, a training run or a check on a machine rented for you alone, in Europe (Secure Cloud), billed by the second and destroyed afterwards. **Cloud: Run in the cloud…** in the command palette, or `hangar-ai cloud run -- <command>` in a terminal (with `cloud logs` and `cloud stop`): before it starts, a sheet shows the machine's rate, the files that go and the most the run can cost; the run gets a pane with its live output, and a receipt when it ends. Your dependencies are cached between runs, encrypted, for 14 days. Max's runs go first in the queue. For Pro and Max, as long as your credits pay, with no limit of hours; mining, proxies, scans and mail are not allowed.
  - **Delivery checks on HangarAI Cloud.** In a workspace's orchestration settings, *Run delivery checks on* **HangarAI Cloud**: each delivery is merged here and checked on a 32-thread machine, kept up 5 minutes for the next one, and deliveries checked together share one run. Its card says where the check stands (queued, looking for a machine, starting, running), and the task keeps the receipt. When credits run out, the check runs on this computer (said once) or waits for credits, as you choose.
  - **Machines for any need.** The sheet and `--class` offer classes: 32 or 64 CPU threads for builds and tests, 1 RTX 4090 (24 GB), 1 A100 80 GB or H100, or 2 to 8 GPUs for training and rendering, each with its rate now and how many are free (`hangar-ai cloud classes` lists them). **Advanced** says what the machine must have instead (the GPUs and their models, the memory of each, the threads, the memory, the disk): the sheet shows the machine it found and its rate or, when nothing free matches, the closest offers with what each one misses. A run's time limit goes from 15 minutes to 24 hours in the sheet (1 minute to 24 hours from a terminal), 30 minutes by default and 2 hours on a GPU. GPU machines are for Pro and Max, like every machine, with a watch against mining (a known miner, a pool's connection, a GPU held full for 10 minutes) that stops the run and holds Cloud Builds until a review. The machine you run on is the project's from then on.
  - **Choose what goes and where.** Europe first: a run leaves it only when you choose **Any region for this run**, said before it starts. A file named like a secret goes only if `.hangar/cloud-include` lists it, and an environment variable only if `.hangar/cloud.env` or `--env` names it. **Forget it**, or `hangar-ai cloud forget-cache`, deletes a project's dependency cache and its key at once. The machine stays up afterwards for none, 2 (the default), 5, 10 or 30 minutes, as the project's setting says.
  - **Agents pick the machine.** Claude Code and Codex have three tools: `cloud_classes` lists the catalog, `cloud_suggest` answers the smallest machine a piece of work needs (a GPU only when the work runs on one: a CUDA training job gets the RTX 4090, a `cargo test` 32 threads) with what it likely costs and the most it can, and `cloud_run` runs a command on it from the agent's folder and gives its output and receipt back. Within the workspace's daily budget for agents it starts at once; past it, **Needs you** asks with the machine, the command and the most the run can cost. The agent never accepts the acceptable use policy: you do.
  - **Big projects: data, caches and results.** A run can bring **data sets**, folders of any size kept out of git on your computer (games, datasets, models): `hangar-ai cloud data add <name> <path>…` makes one, `cloud data sync` sends it, `cloud data ls` and `cloud data rm` list and delete them, and `--data <name>` gives a run its files in their place in the project. They are cut into chunks and sealed on this computer with a key that never leaves it for HangarAI's server, sent once and then only what changed, and kept until you delete them. Named **caches** (`--cache ccache=.ccache`, `--cache pipelines/{gpu_model}/{driver}=.cache/shaders` for a shader cache per GPU model and driver) are restored before the command and saved after it, kept 30 days after their last use; what the command leaves in `$HGC_RESULTS` comes back as the run's **results** into a folder of yours (`--results <folder>`, or `cloud results <job>` later), kept 30 days. A machine kept between runs keeps what it fetched: a 200 GB game is downloaded once a machine. Storing costs 14.8 credits a GB-month, quoted before anything is sent; reading costs nothing. The server holds ids, sizes and ciphertext, never a name, a path or a byte. Agents name data sets in `cloud_run`; only you add, sync or delete one.
  - **Groups, priorities and your own image.** The runs of a **group** (`--group`) go to one machine, one after the other or side by side, and no other run shares it, so a benchmark is measured alone; it waits for the group's next run, up to a day. A run's **priority** (`--priority high|normal|low`) orders your own runs in the queue. A run can name **its own image** (`--image`), a private one with its registry sign-in, kept encrypted on the server and erased when the run ends. When a run brings data, the machine is chosen on what the run costs there, the host's traffic included.
  - **Full VMs.** The **VM** classes rent a whole virtual machine with its own Linux 6.8 kernel, root when the class says so, userfaultfd with write protection and `PAGEMAP_SCAN`, perf and bpftrace: for the work a container cannot run, such as a console emulator's game sessions. A VM is ready in about 2 minutes.
  - **Seen live.** The Cloud tile and the Cloud space show each run's group, priority, image and VM, its GPU and CPU while it runs, and the gigabytes coming down or going up as they move, whoever started it: you, an agent or a delivery check. The receipt keeps what moved and what the machine could do.
- **Hosted nodes.** **Keep running in the cloud…**, in a workspace's menu, rents a server for you alone at Hetzner, in Falkenstein, Nuremberg or Helsinki, puts a `hangar-node` on it and moves your workspaces there: their agents, board and memory keep working, and workers keep delivering, with your computer off. The sheet shows the size (Small, 2 vCPU and 4 GB, 34.0 credits a started hour; Standard, 4 vCPU and 8 GB, 61.4; Large, 8 vCPU and 16 GB, 119.4), until when (30 minutes to 24 hours from now), the place, the agents to install and the workspaces to move, and reserves the whole session at once: 11 hours on a Standard are 675.4 credits, and what you do not use comes back. A license runs as many at once as its plan runs machines, Cloud Builds' counted with them (Pro 3, Max 5); a session is extended for as long as your credits last, up to 24 hours ahead each time, with a reminder 30 minutes before the end, on the phone too. At the end the work comes back: straight over SSH when your computer reaches the node, otherwise parked, sealed to a key only this computer holds, in Cloudflare R2 for 7 days, and brought back by itself when HangarAI opens. For Pro and Max, not the trial; HangarAI's server never sees your code, your conversations or your agents' sign-in.
- **Hangar Mobile from anywhere**, without Tailscale: an end-to-end encrypted relay through HangarAI's server, which cannot read what passes, paired by QR code, for paid licenses and the trial. Settings › Mobile. The phone tries Tailscale first, then the relay.
- **Your computers.** HangarAI on your laptop drives HangarAI on your PC, on the same license: **Your computers**, in the navigator, lists your other computers with HangarAI open, and the PC's workspaces open on the laptop as if they were local, their terminals, conversations, board and deliveries included, while the work runs on the PC. Both connect out through HangarAI's relay, encrypted end to end; nothing listens on either. **Connect** shows six digits once, which you type on the PC, or on your paired phone in Hangar Mobile's **For you**, away from the PC. On the PC, **Driven from MacBook Air** with **Disconnect** for as long as it is driven; its own window stays usable, and it is kept awake while driven. A dropped link is dialed again by itself, and each terminal catches up with what it missed; a PC asleep or closed says so (« seen 3 h ago »). One terminal has one size, the size of the screen that last typed in it; the other draws it at that size, with **Take over**. **Settings › Computers**: this computer's name, *Show to my other computers* (on by default), the computers allowed to drive it with **Remove**, those it drives with **Forget**. For paid licenses and the trial.

#### Orchestration

- **Finished work lands together.** Every delivery that is ready joins one landing: HangarAI waits for those arriving (15 seconds without a new one, a minute at most), merges them all, up to 16, runs the check once, and has each one reviewed at the same time, every reviewer in a folder of its own. A red check and requested changes reach the worker together, in one message. A branch you merged by hand counts as landed. A delivery that waits for your go is checked and reviewed with the others, without holding them back, and lands on your go without a second review. Measured with ten ready deliveries, a 30-second check and 20-second reviews: 65 seconds, where one after the other took 500.
- **Delivery speed modes**, per workspace, under **Delivery speed** in its orchestration settings and in the new-workspace dialog:
  - **Balanced**, the default: a delivery lands as soon as it merges, then its check runs; a red check reverts it with a new commit (never a reset) and sends it back to its worker with the output. Only a risky change is reviewed before it lands (licensing, billing, sign-in, secrets, migrations, release scripts, CI, a deleted file, or more than 400 lines; the paths and the threshold can be changed).
  - **Fast**: workers share the workspace's folder, a delivery is done the moment it is submitted, and the check runs after it; a red check opens a fix task with its output, and nothing is reverted.
  - **Safe**: checked and reviewed before every landing, as before 3.0.
  - Delivery cards and the conversation say what the mode did: *Landed · checking…*, *Reverted after a red check*, *Review skipped · low risk*, *Fix task opened*.
- **The merge train.** Deliveries that touch the same files land in the order they came. When two of them only add lines at the same place, both are kept instead of one going back. A check that fails, then passes when run again, is retried once (never for a test the change touched), and the task's card says so.
- **Smart file scopes.** A new task gets a comment listing the files it should own, found in the code from its title and description. Files that every task adds to (a registry, a dictionary) can be named in `.hangar/shared`: tasks may add to them at the same time. A worker may make a mechanical one-line fix outside its files; it lists it, and the reviewer checks it is only that.
- **No task waits for another to land.** A task whose dependencies are delivered but not landed yet starts at once, on a worktree with their branches merged in; when they land, HangarAI brings the target branch into its own and tells its worker, which cannot deliver before them. The orchestrator hears at once when a task can start, and lands in batches.
- **About 12 % fewer tokens for the same work, and about 17 % less spent on models** (estimated on 15 days of real orchestration sessions). HangarAI's tools answer agents briefly: writing to the board returns a short receipt instead of the whole task with every comment, `board_list_tasks` returns a summary of the open tasks (`board_get_task` gives one in full), and workers start without the tools they never use: about 6 % fewer tokens on their own, where these answers reached 2.6 MB. The orchestrator now picks each worker's model and effort for its task: Haiku for mechanical edits, Sonnet for routine work, Opus for design and the hard parts, Fable for the hardest, with effort *high* by default (about 18 % fewer tokens written than *xhigh*) and *xhigh* for risky work, one step up on a retry. A workspace can fix either in its orchestration settings (*Auto* by default), and each worker shows what it runs, as in « Sonnet · high ».
- **40 panes per workspace** (it was 16), and up to 100 under *Panes per workspace* in its orchestration settings: past 16, a new pane also needs 1.5 GB of free memory and processors that are not saturated.
- **Night shift.** **Night shift › Plan a night…**, in a workspace's orchestration panel: leave it objectives, a delivery mode for the night (Fast or Balanced) and a budget (a stop time, points of your plan's weekly window, HangarAI credits), and the orchestrator works through them while you sleep. **Plan a night…** is in the command palette too, and the **Tonight** tile shows the night under way. The budget in points is read on each account the night's agents run on, named in the sheet (« not measured yet » until its agent first reports), never on the plan of whichever session reported last. Nothing is pushed, released, published or deployed during the night, and questions are parked for you instead of waited on. A **morning report** waits as a card at the top right of the window, and on your phone: what landed, the pictures the deliveries made, what waits for you, what did not make it and why, and what the night spent.
- **Replays.** **Export replay…**, in a workspace's menu, turns a period of its board (the last session, 24 hours, 7 days, or everything) into a page: the board moving, deliveries landing with their summaries, the agents and the time it took, with a timeline to scrub, in light and dark, on a phone too. Preview it and choose what goes: secrets, e-mail addresses, paths outside the repository and names are taken out before it leaves, and no file's contents ever go. It is published as a share link, which carries your referral code.
- **Accounts switch before a limit** (Settings › Accounts, off by default): a pane or a worker about to start on an account past 80, 90 or 95 % of its window starts on the account with the most room left. An agent stopped at its limit gets a card in Needs you to restart on another account, on the same conversation.
- **“Waiting for you” means a real dialog.** A pane shows as waiting, in the navigator, in Needs you, on Hangar Mobile and in the orchestrator's messages, only while its agent's dialog is up: the card and the message say what it asks, and the wait is taken back when the dialog closes, however it closed. A permission an agent refused by itself after its two minutes used to leave its pane waiting through the long command that followed, and the orchestrator was told at the two-minute mark.
- **Delivery events that tell the truth.** A branch you merged by hand while its delivery was queued or being checked ends the check and the review and is recorded as landed (HangarAI looks every 10 seconds), and a done task stays done. A check whose machine is gone (no build machine, a lost connection, a full disk, no network) is run again by itself after 1 minute, then 3, then every 10, with the worker told nothing; the orchestrator hears it once when the machine stays down and once when it is back. A main that fails the same check without the branch is not blamed on it: the worker is told once that it has nothing to fix, the orchestrator once per commit of the target, and the delivery is tried again every minute until the target moves. One fact is one event: the same event of a batch is told once with its count, and a session that ended after its task moved on is not announced.

#### The app

- **One view, in tiles.** A workspace is one view of tiles you place as you like: the conversation with the orchestrator, **Agents** (who does what now, one row each), **Needs you**, **Machines**, **Deliveries** step by step, **Cloud** runs, the **Board**, **Activity**, **Changed files**, **Tonight**, **Shared** links, **Accounts & credits**, **Memory**, **Statistics**, previews, kits, the 3D view and the terminals themselves. Two layouts come with it as tabs in the bar, **Chat + team** (the conversation first, the team beside it) and **Terminals** (every terminal in a grid); **+ Tile** (or a drag from its menu onto the grid) adds one where you drop it, **Arrange** moves and resizes them (each kind keeps a smallest size), and your own layouts get a name. The Board, Memory and Statistics open over the grid from the bar (`Ctrl`+`Alt`+`B`, `K`, `U`, `Cmd` on macOS; `Esc` goes back) and **Keep in this layout** keeps them. Tiles arrive by themselves when there is something to see: a question in Needs you, a cloud run started by you or an agent, a machine. Closing a terminal hides it without stopping its agent; the status bar counts them (« 8 tiles · 2 terminals hidden ») and brings one back with a click. In a small window the tiles stack, then become tabs, and the layout comes back intact when the window grows. Images, 3D models and kits shown by agents are cards in the conversation and open as a tile. **Needs you** says one count everywhere. A workspace from 2.x keeps its grid as **Terminals**; one that was in the chat view opens on **Chat + team**, its terminals hidden as the chat view hid them.
- **One HangarAI at a time, running in the background.** Opening HangarAI again brings back the window that is open, instead of starting a second copy. Closing the window leaves HangarAI running: agents keep coding, deliveries land and Hangar Mobile stays connected. The tray icon shows how many agents work or wait for you, with *Show HangarAI* and *Quit HangarAI*; **Quit HangarAI** (`Ctrl`+`Shift`+`Q`, `Cmd`+`Q` on macOS) asks first while agents are in the middle of a task. The window comes back at its size and place. Settings › General turns it off.
- **Clickable file paths in the terminal.** A path a pane prints (`src/a.rs:12:5`, `a.ts(12,5)`, a Python traceback's line, a `git status` line) is underlined under the pointer when the file is there. A click opens it in the workspace's preview at that line, marked; a folder opens in the file manager; Alt-click (Option on macOS), or *Open with VS Code* in its menu, opens it in VS Code at the line.
- **Drop anything on a chat.** In the conversation, drop a folder, a file, an image or several at once on the conversation: each becomes a chip in the composer, where the caret was, and goes in the message as its absolute path, the way the agent opens it. While a question or a plan waits for you, the path goes into its answer. In your messages, the paths that exist are links: a file opens in the preview at its line, a folder in the file manager.
- **Paste into a chat too.** Ctrl+V (Cmd+V on macOS) in the composer pastes a screenshot or an image copied from a browser: it shows as a thumbnail above your words, as in a chat app (× to take it out, a click opens it in the preview), is saved in the workspace's `.hangar/images/pasted/` and goes in the message as its path, the way the agent opens it; once sent, your message shows it in its bubble. A picture you drop shows the same way. Files copied in a file manager become a chip each, as if dropped, and text pastes as before; a question's or a plan's answer takes them too.
- **Previews you act from.** A preview's header has what you came for: copy the image (as a PNG) or the text, copy the path, show it in its folder, and under **More actions** open it with its app or in VS Code (at its line), save a copy, rotate an image, ask the orchestrator to edit it (its credits asked as usual), reload, share or close; a right click on the content opens the same menu. While it has the focus, `Ctrl`+`C` copies the image or the text, `Ctrl`+`Shift`+`C` (or `Ctrl`+`Alt`+`C`) the path, `Ctrl`+`S` (or `Ctrl`+`Alt`+`S`) saves a copy (`Cmd` on macOS) and `Space` or `Esc` puts a zoomed preview back; each says « Copied » or why not. A file of a workspace on a node copies its path and its picture but is not opened here. In the conversation, images an agent made and pictures you pasted have the same actions under the pointer and on a right click.
- **Long text never overlaps.** Menus, dropdowns, lists, tabs, chips, the palette, dialogs' titles and toasts keep a label on one line, cut with an ellipsis (in the middle where the end matters, as for a worktree's name), with the whole text on hover; the values on the right are never pushed aside.
- **Statistics by project.** Sessions run in a project's worktrees count under the project, even once the worktree is gone, on Hangar Mobile too.
- **Accounts in the status bar.** With several Claude Code or Codex accounts in use, the status bar shows one chip for each, with how many panes run on it; click one to see where its agents are and to switch.
- **Agents on any node.** A node's card, in Settings › Nodes and in the navigator, installs Claude Code and Codex there from their official installers (each step and the installer's last line shown, then *Installed · version x*), then signs them in: a pane on the node runs the agent's own sign-in, which you finish on the provider's page in your browser (Claude Code's `claude auth login`; Codex's device code, since its browser callback would reach the node, not this computer), or **Use an API key** of your own, which goes through the SSH tunnel to the node alone and stays there, never sent to HangarAI's servers. It works the same on a hosted node and on a machine of your own, and on a hosted node the first worker pane opens the sign-in by itself. HangarAI never reads or copies an agent's login.
- **Settings use the window's room.** The sheet takes 88 % of the window, from 760×540 to 1280×900, and follows a resize without a jump; its pages lay out for the width they get (the theme grid holds as many cards as fit, 3 at the least and 6 on a laptop, and Mobile, Kits, Accounts, License, Cloud, Discord, Shortcuts and Nodes take the whole width), with a row's label and hint wrapping at a reading width.

#### Security

- **A signed update feed.** HangarAI installs an update only when the feed and the build are both signed with its release key and named for that version, and it never goes back to an older one.
- **HTML previews off the network.** A page or an SVG an agent shows loads nothing from the internet and reaches no server, WebRTC included, until you let that page alone reach it, over HTTPS only.
- **A repository's own git settings run nothing.** HangarAI's git commands turn off a repository's file-system monitor, its clean and smudge filters, its textconv drivers, and its hooks on a status or a diff.
- **Kits from the Library are pinned to a commit**: a tag that moved is refused.
- **Two security audits**, of the app as shipped and of HangarAI's servers, and their follow-ups: the license is checked in more than one place, against a clock that cannot be wound back, on a sealed binary; a share link's files cannot be replaced once published; trials and free licenses cannot use up a hosted feature's monthly capacity before paying customers; the relay and the sign-ins hold up against floods.

#### The site

- **hangarai.dev, redone**: the pricing page (trial, Pro, Max, credits, questions), checkout, your account, Invite & earn with `/r/` links, the affiliates page and its terms, HangarAI Cloud's terms of use, a privacy page that lists each hosted service's providers and what they keep, the share-link viewer, a header and a footer on every page, pages that use the width of large screens, and new captures of the app, light and dark.

### Changed

- **HangarAI's source is private.** 3.0 is proprietary software; versions up to 2.5.1 stay under the MIT license. The public repository keeps the releases, this changelog, the guide, the site and the issue forms.
- Every workspace delivers in **Balanced** mode unless it is set to another: Safe, the only way before 3.0, stays where it is chosen.
- Up to 16 deliveries share one run of the check (it was 4).
- *Pin in place* keeps a pane exactly where it is: pinning or unpinning no longer moves it to an edge of the grid.
- Settings: "Shells only, without an agent" (it named Claude Code alone), and the messages that named Claude Code now name the pane's agent.
- The license is checked online on launch and about once a day (license id, a hash of the machine, a keyed hash of what the system says of the computer, the app version); see the privacy page.
- In French, HangarAI and Hangar Mobile say *tu* everywhere, and name things one way: workspace, panneau, fusionner. In both languages, the Hangar account is the HangarAI account, and the statistics' notes name Codex beside Claude Code.
- Nodes, the Discord connector and pane scopes (Linux) are no longer experimental: always offered, with Settings › Nodes and the Discord bot in Settings › Discord for everyone. Pane scopes are on by default where systemd's user manager runs, with **One systemd scope per pane** in Settings › General to turn them off; Settings › Experimental is gone while nothing is experimental.

### Removed

- The chat view and the Panes view, the Terminals · Board · Memory · Statistics tabs and the inspector: the tiles replace them (the inspector's files are the **Changed files** tile).
- On-device dictation (whisper.cpp), its model downloads, its cleanup pass and its vocabulary, and the option to dictate with your own Groq key: dictation is hosted now.

### Fixed

- Long names wrapped onto a second line inside fixed-height rows and overlapped the next one, in Statistics' project menu and in many other menus and lists.
- With several Claude accounts, the status bar showed only the last one used.

## [2.5.1] - 2026-11-19

### Fixed
- Codex: the reviewer set for a workspace (Settings › Agents, or the workspace's own choice) now reviews its deliveries, with an account of its own agent; it was always Claude Code.
- Codex: accounts follow the agent everywhere. A Codex pane, reviewer or new workspace picks among Codex accounts, and the new-workspace dialog's account picker follows the orchestrator you choose.
- Codex panes: the context gauge, the restart after an MCP change and Hangar Mobile's chat of a node's pane work for Codex too; a cloned repository gets your default orchestrator agent; the Discord presence no longer names Claude Code alone.

## [2.5.0] - 2026-11-19

### Added
- Codex (beta). HangarAI runs OpenAI's Codex CLI beside Claude Code, or on its own: Hangar works with either one installed, or both.
  - Setup: both agents on the first-run sheet, installed by their official installers and signed in from a pane; either one is enough.
  - Workspaces: choose the orchestrator's agent and the workers' agent when you create one; mixed teams work (a Claude Code orchestrator with Codex workers, or the reverse). Settings › Agents sets the defaults, Codex's launch command and models.
  - Panes: a Codex pane shows whether it works, waits or needs you, like a Claude Code pane. Hangar attaches to the pane's Codex server to follow its turns and answer its approvals (Settings › Attach Hangar to Codex, on by default); without it, the pane still runs, with less to show.
  - Board, memory, kits and Hangar's tools reach Codex too, through `-c` options: your `~/.codex/config.toml` is never edited. The playbook goes to `AGENTS.md` as well as `CLAUDE.md`.
  - Accounts: Codex accounts beside Claude ones, each in a home of its own, chosen per pane, workspace or folder.
  - Images: what Codex generates shows in the chat view, on Hangar Mobile and in Discord.
  - Delegate: an agent hands a sub-task to a Codex or Claude Code child that runs with no terminal, in its folder or a worktree of its own, and gets back its answer, files, images and branch (`delegate`, `delegation_status`, `delegation_cancel`, `delegation_list`).
  - Also: sessions resume and sleep for either agent, Hangar Mobile answers Codex's questions, Discord follows Codex panes, nodes run Codex, statistics per agent with OpenAI's prices, the reviewer can be Codex.
  - Codex is in beta: report what goes wrong with the « Codex bug » issue form.

### Changed
- README, guide and site speak of both agents.

## [2.4.6] - 2026-11-19

### Fixed

- hangarai.dev also shows in the title bar with the navigator hidden and in workspace windows.

## [2.4.5] - 2026-11-19

### Added

- Pin a pane: a pinned pane keeps its edge and its size while workers and other panes open and close, and presets never close it. Pin and unpin it from the pane's menu or the command palette; a pin marks it in its header.
- Window opacity, for every theme (Linux): Settings › Appearance › Window opacity lets the desktop show through the window, the panes and the terminals, while each theme keeps its own colours. Blur is the desktop's: KDE does it, GNOME with an extension such as Blur my Shell.

### Changed

- HangarAI: the new name, with hangarai.dev always shown in the title bar (a click opens the site). The program, its folders and its settings keep their names, so nothing moves on an upgrade.
- Contact: contact@hangarai.dev, for questions about your data, conduct reports and security reports by email.

### Fixed

- Discord: a message written in a channel while its agent was busy could lose its place in the queue, and its ⚡ then did nothing.

## [2.4.4] - 2026-11-19

### Changed

- Hangar's address is now hangarai.dev: the website at https://hangarai.dev and the optional Hangar account's server at https://account.hangarai.dev. The old addresses (hangar.simnjs.fr, hangar-account.simnjs.fr) keep working and lead to the new ones.

### Fixed

- Typing in a text field while a pane was selected went to the pane: the "Send the same instruction to all panes" bar, the terminal's search, renaming in the navigator and adding a card on the board lost the keyboard to the terminal, often after the first letter. A field that takes the keyboard now has it until you click a pane again, everywhere in the app.

## [2.4.3] - 2026-11-18

### Added

- Coloured badges for Claude accounts (Settings › Accounts, off by default): a colour and an icon per account, shown on the toolbar's account button and its menu, and wherever an account other than the default is named. Contributed by SimonB44470.
- A Claude account per navigator folder: workspaces without an account of their own run on their folder's, and follow it when moved; an explicit choice, "Default" included, still wins. A "+" on a folder's heading creates a workspace in it. Contributed by SimonB44470.
- With two Claude accounts or more, the navigator's plan block shows each account's own limits and next reset. Contributed by SimonB44470.

### Changed

- Choosing another Claude account no longer asks to restart running agents: each one moves by itself, on the same conversation, as soon as Hangar knows it has nothing to lose (its turn over, no draft in its prompt, no command of its own still running); meanwhile its header shows where it is going and why it waits. "Ask before moving running agents" in Settings › Accounts brings back the question. Contributed by SimonB44470.

## [2.4.2] - 2026-11-18

### Changed

- A quieter orchestrator on big projects. A worker waiting on a job of its own (a build, a benchmark, a CI run it watches) is no longer reported idle every ten minutes. A worker that is really idle is reported once, then again only after it did something or half an hour later. News that can wait (plain comments, idle workers) comes as one digest every five minutes at most, while deliveries, questions, a worker waiting for you or a crash still arrive at once.

### Fixed

- Enabling a kit works again. With its activation sheet open over a workspace's Kits dialog or over Settings, the click on "Accept and enable" went to the dialog underneath: the sheet closed and nothing was enabled, and in Settings the click could flip another switch. Only the dialog in front now takes the mouse and the keyboard.

## [2.4.1] - 2026-11-17

### Fixed

- The Hangar account reaches its server at `hangar-account.simnjs.fr`: 2.4.0 pointed at an address that does not exist, so signing in failed.

## [2.4.0] - 2026-11-17

### Added

- **An optional Hangar account.** Settings › Hangar account (« Compte Hangar ») lets you sign in with GitHub, in your system browser, to link your machines. It is off by default: Hangar works as before without one, never calls the account server until you sign in, and still sends no telemetry. Signed in, the page shows who you are, your machines (name, system, last seen, « This PC »; rename one, remove another with a confirmation), Sign out, and Delete my account (type the word to confirm; it deletes everything on the server, then signs this PC out). A « Sync statistics » switch, off until you turn it on, sends totals per machine, day, model and project name (tokens, active time and cost; never a path, a prompt or any code) at once, every 15 minutes, when you open Statistics, and on « Sync now », without ever waiting on the network in the window. A day's totals already sent are never replaced by lower ones, so Claude Code cleaning old transcripts does not shrink your history. Errors read as plain sentences (server unreachable, signed out from another machine). The token stays in your system's keychain. The details are on the [privacy page](https://hangar.simnjs.fr/privacy.html) and in docs/native/cloud.md.
- **Statistics of all your machines.** Once synced, the Statistics page has a « This PC / All machines » switch. This PC is the page as it was; All machines shows the merged totals of every machine of the account by machine, day, project and model, for the period chosen, with when the account was last synced.
- **The account server, ready to run with Docker.** `ghcr.io/hangar-ai/hangar-cloud`, built, checked and published by CI, and `crates/hangar-cloud/compose.yaml` to run it behind a reverse proxy or through a Cloudflare Tunnel (`docker compose up -d`), with its health check, a read-only root and no capability. For whoever hosts it; docs/native/cloud.md, « Deploy », walks through it.
- **Hangar on NixOS.** A Nix flake at the root of the repository: `nix run github:hangar-ai/hangar` builds and starts Hangar with its webview helper and Hangar Mobile, its package goes in a NixOS or Home Manager config, and `nix develop` opens a shell with everything a build needs. On Nix, the MCP configs and the login item name the `hangar-ai` on your `PATH`, not the store path, so they survive upgrades and garbage collections. Nodes are not in the package yet. Contributed by Kisakay.
  - On NixOS, the **Set up Claude Code** sheet offers Claude Code from nixpkgs instead of Anthropic's installer, whose `claude` does not start there without nix-ld: the line for the configuration (`environment.systemPackages = [ pkgs.claude-code ];`) and a `nix profile install` command, to copy, with what claude-code being unfree asks for, then **Check again**. The installer stays behind **Use Anthropic's installer anyway**.

### Changed

- **Discord: a thread per worker, shared files, and ⚡ to send now.** A worker's thread opens by itself when it starts (its « Ouvrir le fil » button stays only if Discord refuses it), a file an agent shares (`phone_share`) is posted in its thread, or the workspace's channel for the orchestrator (one too big for Discord becomes a line saying it is on the phone), and a message waiting for the agent's turn to end gets a ⚡ that you click to stop the turn and send it at once, as « Send now » does in the chat view.
- **The viewers open any file on the computer.** Images, PDFs, Markdown, code, video, web pages and 3D models shown by an agent (`preview_show`, `model_show`) or by you no longer have to be inside the workspace's folders, and a workspace whose folder is not a real path shows files too. What the viewer pages may load stays limited to what was shown (and, for a 3D model, the textures and buffers beside it): a page cannot read the rest of the disk.

## [2.3.0] - 2026-11-13

### Added

- **A Hangar with no window, on a server.** A node runs workspaces of its own now, with no desktop connected: their state is kept on the node, their panes start there with Claude Code, and their agents' requests (workers, deliveries, the board) are answered there, so they keep working with your computer off. Make one with `hangar-node workspace add <folder>` on the server (or from Discord); `hangar-node workspaces` lists them, and a connected desktop lists them in its navigator among the others, opens them with their terminals live, and changes them there (a rename, a pane opened, closed or restarted, a preset, a deletion: each is sent to the node, which stays their owner; while the node is offline they can be looked at, not changed). Merge on one of their deliveries and Stop workers are carried out by the node. A workspace made from the desktop with « Runs on » set to a node is the node's own from the start, and one made before, which still stops with your computer, has « Move to {machine} » in its menu in the navigator: its agents are restarted on the machine on their sessions. If the machine's answer is lost on the way, the workspace waits as it is and the machine's own list settles it at the next read; and a workspace a machine came back without after a restart is kept in the list, marked, with « Run on {machine} again » in its menu. `hangar-node service install` makes the node a systemd service that starts on its own.
- **The same repository on several machines (nodes, experimental).** Hangar knows a repository by its `origin`, however the address is spelled. When one is open on this computer and on a node, each of its rows says so in the navigator (a faint mark on a local row, « also on… » in the tooltip of a machine's mark), and its menu starts with « Also on », which goes to the other checkouts. « Open on another machine… » in that menu opens the new-workspace dialog ready to clone it where it is not yet. In that dialog « Runs on » is there for a clone too, and lists every machine (one that is offline or switched off is greyed, with its state; from four machines on, they are a menu): the node clones with its own keys, into a folder you pick there (`projects` in its home by default), shows its progress, and runs the workspace itself. If it cannot clone, git's own words are shown.
- **Hangar on Discord (experimental).** Control your Hangar from a Discord server of your own, as from the phone: a channel per workspace (those on your nodes included), its orchestrator's turns as cards and its answers under its name, each agent with its own face; what you write in the channel goes to the orchestrator, waits in its queue while it works (⏳, then ✅ when it is taken), and an edit or a delete changes what waits; permissions, questions and plans as cards answered with buttons; workers announced with « Ouvrir le fil », which opens a thread with their work since they started, then live, where you can talk to them; deliveries with Land and Send back; a pinned dashboard; `/stop`, `/model`, `/effort`, `/plan`, `/status` and `/workspace`. Only the account you pair with a code is heard. Turn it on in Settings › Experimental, then give the bot's token and your server's ID in Settings › Discord; it runs while Hangar runs, window closed or not. The same bot serves the workspaces your nodes run by themselves: the desktop hands it to them, and they keep answering in their own channels with your computer off. A node with no desktop can have a bot of its own (`hangar-node discord setup --guild <id>`).
- **Answers reach Claude Code as answers.** A permission allowed or denied, or a question answered, in the chat view or on the phone now goes to Claude Code as the decision itself, through the hangar-bridge mod, as an Agent SDK host's would: no keys typed into the dialog, no screen read back. The dialog stays up in the terminal meanwhile and either place can answer; a pane on a node, or a Claude Code without the mod, is still answered with keys.
- **Stop in the chat view.** While the orchestrator works, a button next to Send stops its turn, as Escape does in the terminal.
- **Model, effort and plan mode from the chat view's input.** Next to the input, the orchestrator's model, its effort level and Plan: a click shows the choices, and the choice reaches its Claude Code as `/model`, `/effort` or `/plan`, at once when it is idle, at the end of its turn otherwise. The hangar-bridge mod reports what the session runs with as it changes, so the input shows it. As in the terminal, `/model` and `/effort` also become the defaults of new sessions.
- **Files Claude names are links, in the chat view.** A file of the workspace that Claude names in a message (`src/search/index.ts:42` in code, or a link to a relative path) opens in the workspace's preview, beside the conversation, with a click. Only names that are files there become links; code blocks are left alone.
- **A queue you can see and change, in the chat view.** What you send while the orchestrator works now waits in its queue instead of being typed into the turn, and shows at the top of the input: each message can be edited (back into the input) or removed while it waits, and Send now stops the turn so the first one goes at once. Claude takes them when its turn ends. Through the hangar-bridge mod; without it, messages are typed as before.
- **What a delivery brought, in the chat view.** A delivery that landed or waits to land shows how many files it changed and their +/− on its line; a click lists the files, and a file opens the Changes window on exactly what that delivery brought (its commits, not the working tree). The orchestrator is told the same range (`git diff <base>..<merge>`), so it can look at the changes too.
- **Plans in the chat view.** When the orchestrator presents a plan (plan mode), the chat view shows it whole, formatted, in a card with Approve the plan and Keep planning; a field says what to change in it, and Claude plans again with those words, the turn going on. Through the hangar-bridge mod.

### Changed

- **Several machines, at a glance (nodes, experimental).** A machine goes by one icon, its kind's (server, cloud, laptop, desktop, mini PC, tower), chosen when it is added and changed from its row. In the navigator a workspace on a node wears its machine's icon, the filter finds it by the machine's name or narrows the list to one machine, and a line at the foot counts the machines and, in the warning colour, those that are offline (those switched off are in its tooltip); the palette and the new-workspace dialog name machines the same way. A node now connects as Hangar starts and reconnects for as long as it is down (2 s doubling to a minute, at once when you come back to the window or press Retry now; an attempt that hangs is given up after a deadline). A first connection that takes a while, an install for instance, reads as connecting, not offline. A link that drops says nothing for 5 seconds; then its rows step back with an unplugged mark, and its panes say why with Retry now and, after 20 seconds, Switch off, which hides the machine's workspaces, in Needs-you too, until it is switched on again in Settings › Nodes. That page lists the machines as rows, this computer first, each with a switch and a menu (Retry now, Rename, Remove from this computer). A failed connection reads as one short sentence (« Offline · retrying in 8 s: unreachable over SSH (Connection timed out) »), with what ssh said under it.
- **The chat view reads like a chat.** Claude's words sit open on the page, your messages in rounded bubbles on the right; its calls are quiet lines with an icon for what they do (a command, an edit, a read, a search, a task), folded in runs as before. While it works, a line at the bottom says so and for how long, and the header gives the model and how full its context is. The input is one rounded composer; while a question or a permission waits, its card takes the composer's place, with only the question being asked (no recap of the answers given before: Back goes to them).
- **The orchestrator's exchanges with its workers, short and in your language.** What Hangar tells the orchestrator about the workspace shows as one line per thing that happened, with an icon and a colour for what it means (Ada delivered “Search index”: merged, task done; Bo started on “Filters”; Cy has been waiting for you for 4 min) instead of the block written for the model. A worker's message to the orchestrator and the orchestrator's message to a worker each show as one line with their first words (Bo: “…”, To Bo: “…”), the whole message a click away, and a message is never folded into a run of calls. The state of the work handed to a conversation that starts is one line too.

### Fixed

- **A long question could not be answered from the chat view or the phone.** Claude Code now draws a bar down the left of a question's lines; when a question wrapped over several lines, Hangar no longer recognised it on the screen and refused to type the answer ("The question is not on the PC's screen…"), so the first, short questions went through and the longer ones that followed did not. The answer now goes through the mod with no screen involved, the screen check ignores the bar where keys are still typed, and a terminal the chat view hides starts at 160×50 instead of 80×24, so a long question is drawn whole.

## [2.2.1] - 2026-11-08

### Added

- **A delivery's progress is on its worker's pane.** A chip says where it stands (queued, merging, checking with the time it has taken, in a batch of N, reviewing, landing) and then how it ended; the chat view's tasks panel shows the same on the task.
- **Deliveries are checked together.** When several wait, Hangar merges them on the branch and runs the check once for all of them; if it fails, it splits them to find the one that breaks, and only that one is handed back. The branch stays exactly as safe: nothing lands on a tree the check did not pass. With five deliveries waiting and a one-minute check: 73 s instead of 315 s when all pass. The batch size is in the orchestration settings (4 by default).
- **Claude Code is set up with Hangar.** When it is missing, a first screen installs it in one click with Anthropic's official installer (its output shown as it runs), then opens Claude Code to sign in; a workspace cannot be created without it, unless you choose to use Hangar with shells only (Settings › General).

### Changed

- Releases ship Windows and Linux. macOS is no longer built for download: 2.2.0 is the last macOS release, and the README says how to build Hangar on a Mac.

## [2.2.0] - 2026-11-07

### Added

- **A new workspace starts with its orchestrator.** Creating a workspace now gives one Claude Code pane that is the orchestrator, ready to plan and hand work to workers; the layouts of several panes and shells are under More options. In a folder without git it still orchestrates, its workers sharing the folder (git init gives them worktrees).
- **Chat view (experimental).** Turn it on in Settings › Experiments, then switch any workspace between its panes and a chat with its orchestrator. Claude Code keeps running in the panes behind it; a side panel lists the board's tasks with the progress their agents report, and kits, previews and the 3D view open beside the chat as they do in the grid.
- Agents can report how far along a task is (`board_report_progress`, over MCP and HTTP): a percentage and a short note, shown with the task. Workers are asked to report at each real step.
- **Nodes (experimental).** A headless Hangar, `hangar-node`, runs on a Linux machine you reach over SSH: add it in Settings › Nodes and Hangar installs it, starts it and keeps a tunnel to it. A workspace can then live on the node: its terminals, Claude Code and board run there, and the window shows them like a local workspace's, catching up on what happened while it was away. Its memory, transcripts, chat view and orchestration work too: the orchestrator and its workers run on the node, in worktrees there, while the connected window drives them. A local workspace can also send a worker to a node (`worker_spawn` with `node`), for a heavy build or a GPU box: the worker runs there and its branch comes back to be checked, reviewed and landed here. Design in `docs/native/nodes.md`.
- **Pane scopes (experimental, Linux).** Each pane can run in a systemd scope of its own, so when memory runs out the system stops the pane that uses it (a build, say) rather than Hangar and every agent with it.

### Changed

- Released builds use link-time optimization across the whole program, rarely used code is built for size and unused image codecs are left out: Hangar's executable is 44 % smaller (119 → 67 MB, hangar-node 17 → 10 MB) and parses terminal output a few percent faster. TIFF and ICO images no longer show in kit tabs.
- Previews are lighter: a large image is shrunk when it is decoded and read in full only when zoomed (an 8000×6000 PNG: +554 → +143 MB), a Markdown page no longer colours its whole source unseen (38 % → 4 % CPU) and parses off the interface thread, memory freed by a closed preview goes back to the system, and the web view helper stops a minute after its last window.
- At rest, the panes no longer wake the window several times a second: about once every 20 s (43 wake-ups a minute → 3 with a shell pane), and Hangar's CPU at rest falls by about 40 %.
- Drawing costs half as much or less: a busy terminal 0.97 → 0.48 ms a frame, 16 printing panes 2.7 → 1.3 ms, scrolling back through history 4 → 1 ms (a scroll plans only the rows that came into sight), selection 3.9 → 0.9 ms, the statistics view 1.8 → 0.95 ms. The terminals' lock no longer makes the window wait behind panes that print.
- Output from panes that are not on screen no longer makes Hangar rebuild and redraw its window 60 times a second: with eight agents printing, Hangar's CPU falls from 8.1 % to 2.9 % in the chat view and from 6.4 % to 5.8 % in the panes view.
- On relaunch, the next wave of resumed sessions starts as soon as the previous one is under way (its agent printed and went quiet) instead of a fixed 2 s later: eight sessions in the chat view are all back in 3.2 s instead of 9.1 s. Agents that keep printing still hold the next wave as long as before.
- The login shell's PATH is read from the first instant of the launch, beside the window's start: with a slow shell profile (0.35 s), the first prompt comes about 90 ms sooner.
- In the chat view, the hidden terminals start their shells at once instead of waiting for a size they never get: a workspace in the chat view is ready in 0.38 s instead of 0.66 s.
- On Linux with a Vulkan GPU, Hangar no longer also sets up an OpenGL context it never draws with: about 27 MB less memory at rest and a faster start (0.40 → 0.36 s with 4 shells). A `WGPU_BACKEND` you set yourself is kept, and the one Hangar sets does not reach your panes' shells.
- Terminal output is parsed faster (+6 % on a listing, +8 % on an agent's interface): the scan for title and link sequences skips plain text in one search.

### Fixed

- Chat view: a question with several parts is asked one part at a time, as Claude Code asks it (1/3, Back, Next, then your answers and Send), its card scrolls instead of overflowing, and a missing answer or a refusal is said beside the buttons instead of Send doing nothing. Runs of tool calls fold into one quiet line ("3 commands, 2 tasks created · 1 failed") that opens on a click.
- Windows: a pane whose folder is longer than 258 characters starts its shell (in the folder's short 8.3 name) instead of failing with "The directory name is invalid".
- Windows: Hangar starts on a Windows without the Visual C++ Redistributable. The installer now puts the runtime's three DLLs beside the executables; before, they exited at once (STATUS_DLL_NOT_FOUND) on a fresh install.
- A Hangar started in a folder inside a worktree no longer removes other workers' worktrees: the sweep of orphan worktrees at start only removes the worktree of a task that is done, and never one a live process works in; landing a delivery and stopping a worker keep a folder another pane or process uses.
- Kits, Windows: removing a kit's clone folder retries for a moment when a git process that was just stopped still holds it, instead of failing.
- Tests remove the temporary folders they create, even when they fail; a full test run used to leave thousands behind in `/tmp`.

## [2.1.0] - 2026-11-06

### Changed

- On relaunch, the Claude panes on screen resume their conversations first; the others follow two at a time, or at once when they come into view, so a workspace full of big sessions no longer starts every Claude Code at the same moment.
- A change to the app's state no longer copies and compares the whole state on every action, the state snapshot is rebuilt only when it differs instead of on each keystroke, and saves are serialised off the UI thread.
- Less work while agents run: the session hunt lists transcript file names and dates only instead of reading the head of every transcript every few seconds, skips panes the mod already tracks, and settles to a 5 s cadence for resumed panes; the session picker reads at most 256 KB of each transcript and caches its labels.
- The context gauge and the phone's chat read transcripts without a lock shared by every pane, stream a transcript instead of loading it whole, and find it under `CLAUDE_CONFIG_DIR` and account profiles too.
- Kits ask again for your consent when a script, hook or MCP server file they run has changed since you allowed them, not only when their command lines change. An update is checked in full (manifest, permissions) before it replaces the installed kit, and a kit installed from a tag notices when that tag later points elsewhere.
- Each pane gets an API token of its own, kept across a restart or a hibernation and revoked when the pane is closed; a pane's token fixes who the caller is, so an agent can no longer act as another pane or as you through the local API. `~/.hangar/endpoint.json` now advertises a token for outside callers instead of Hangar's own.
- The terminal's scrollback is capped so a pane cannot hold tens of MB of history; box-drawing characters are cached instead of being redrawn from scratch every frame, and an open search no longer rescans the whole history on every chunk of output.
- The command palette filters once per keystroke instead of on every redraw; a native kit tab compiles off the UI thread; pictures, highlighted code blocks and the stats page are computed in the background.

### Security

- `~/.hangar/endpoint.json`, which holds the API token, is readable by its owner only (0600, folder 0700); trusting a folder keeps `~/.claude.json`'s permissions.
- The updater keeps its download in a private folder and checks the signature again right before installing, so the file cannot be swapped in between.
- Phone actions (send, allow, answer, land) carry a key and run once even when the phone retries; allowing a permission from the phone applies only to the prompt the phone showed.
- Voice models are pinned and checked against their SHA-256 before use.
- A kit tab cannot make Hangar hold unbounded logs, images or messages, or block the window with a long chain of updates.

### Fixed

- Hangar no longer replaces a `CLAUDE.md`, `.gitignore`, `board.json`, `.mcp.json` or `~/.claude/settings.json` it cannot read or parse (not UTF-8, unreadable, invalid JSON): it leaves the file alone and says so; a corrupt board is kept aside as `board.json.corrupt.<time>`. Every state, board and config file is written atomically and flushed to disk.
- One pane whose program stops reading its input no longer freezes typing in every other pane; panes get a short grace to exit on quit, so Claude Code can finish writing its transcript; on Windows, what a pane started no longer outlives Hangar.
- A `postCreate` hook that leaves a process running no longer blocks a worker's start; Hangar's git commands never wait for a password and stop after 2 minutes on the network; the delivery reads a task's `owns` exactly as the board does; check folders of deleted workspaces are removed.
- Copied history in resumed or forked sessions is counted once in the stats.
- A 3D model loader that crashes, or a snapshot of a model in a sleeping workspace, no longer leaves the 3D view waiting forever; a zoomed SVG is no longer rasterised at full zoom size.
- The terminal redraws the rows it scrolls to after a search, and clearing it during a synchronized update works.
- A field focused under a dialog loses the keyboard; menus taller than the window scroll to their last entry; the palette no longer jumps to the row under a resting pointer.
- The update banner no longer stays on "restarting" after a failed install; "Download again" repairs a damaged voice model; a voice transcription that cannot start no longer leaves the button stuck; Discord presence no longer lags one update behind.
- Deleting a workspace removes its delivery check worktree, and a last save that fails at quit is written to `hangar.log`.
- A worker is never given a block of ports one of which another process already listens on.
- Clicking a notification or a Needs-you item closes the settings cleanly, and a voice model download keeps showing its progress when you switch settings categories.
- A dialog opened over another one, such as a kit's activation dialog over the settings, is drawn opaque and on top: the settings' scrolled content no longer shows through it.
- A relaunch no longer leaves an agent pane on a bare prompt: its command is typed on an emptied line (keys that reached the focused pane first are no longer glued to its front) once the shell has printed its prompt and gone quiet (never before the launch delay, at most 3 s after it), is typed again if the shell runs nothing after it, and a launch lost twice is logged. A saved conversation whose transcript is not found once is started fresh but kept, and forgotten only after a second miss in a row.
- A pane started at launch before Hangar had finished looking for the machine's shells no longer runs the default shell instead of the one it was given: its shell starts once detection has answered.

## [2.0.0] - 2026-11-05

Hangar, rewritten as a native app. It keeps your data, your workspaces and the features
around the terminals, and needs a fraction of the memory and processor it did.

- **Native, in Rust.** The whole app is Rust now, drawn with iced, and runs no web view: 1.x
  was a web page in a Tauri window. The terminals are Hangar's own, on alacritty_terminal.
  - What only a browser engine can show, a kit's HTML tab, a PDF, a web page, a video,
    opens in a separate helper program, `hangar-webview`, in a window of its own.
  - Measured on the same Linux machine, 1.12.1 against 2.0.0:
    - starting cold: 0.96 s, now 0.57 s;
    - memory at rest: 238 MiB, now 166 MiB;
    - 16 terminals printing non-stop for 30 s: 8.1 GiB of memory, now 249 MiB, and 4.4
      processor cores, now 2.4;
    - the echo of text sent to a pane while 15 others print: none within a minute, now
      2.5 ms.
- **Claude Code only.** Hangar runs Claude Code and plain shells. Codex, Gemini CLI and
  OpenCode are gone, with their launch, session resume, statistics, prices and settings.
  - A pane saved with one of them opens as a shell in the same folder, says so once in its
    bar, and is saved as a shell.
  - The MCP panel writes Claude Code's `.mcp.json` only, and the agents' playbook goes to
    `CLAUDE.md` only. What earlier versions wrote for Codex, Gemini CLI, Cursor, VS Code or
    in `AGENTS.md` is left as it is.
  - The statistics read Claude Code's transcripts; the "By agent" card is gone.
- **Native kit tabs.** A kit's tab can be Rust compiled to WebAssembly. It describes its
  page as widgets that Hangar draws, in your theme and your language, with no browser
  engine, and runs in a sandbox that reaches only what its manifest declares.
  - The **kit SDK** (`hangar-kit-sdk`) has the `Kit` trait, view builders, the calls a tab
    makes, and a harness that runs and tests a tab without Hangar. The contract is in
    [docs/native/kits-native.md](docs/native/kits-native.md).
  - A native tab needs `"schema": 2`. A kit that must still open on 1.x keeps its HTML page
    and adds a `native` module beside it: 1.x opens the page, 2.0 the module.
  - HTML tabs keep working, with the same `window.hangar` API and the same permissions.
  - A compiled tab is kept on disk, so it opens at once after a restart.
- **Same data, same updates.**
  - 2.0 reads the same folders and the same `state.json` as 1.x: workspaces, panes, boards,
    memory, settings, theme, language, shortcuts, kits and Claude accounts are all there. It
    writes the file back in the shape 1.x reads, fields it does not know included.
  - A 1.x install updates to 2.0 through the same update feed, signed with the same key. The
    executable is still `hangar-ai`, so the MCP configurations agents already have keep
    working.
  - Two things 1.x kept in its web view's storage are not carried over: the kit tabs left
    open, and each Claude account's cached usage. Open the tabs again once; the usage comes
    back at its next refresh.
  - A `state.json` that cannot be read is moved aside as it is, never replaced by an empty
    one.
- **Hangar Mobile is unchanged**: the same phone app, the same pairing, the same
  notifications.
- **Hangar draws its own title bar, on Linux and Windows.** Its windows open without the
  system's title bar: the toolbar and the top of the navigator are the bar, in your theme.
  Press on it to move the window, press twice to maximise or restore it, right-press for the
  window menu; the edges resize the window.
  - On Linux, the buttons are the ones your desktop shows, on its side (GNOME's button
    layout), and the corners are rounded as GNOME's own windows are.
  - On Windows, minimize, maximize/restore and close sit on the right as in Windows 11, the
    close button red when you point at it. A window still snaps to the screen's edges, and
    Windows 11 rounds the corners and draws the shadow.
  - **Appearance › Use the system's title bar** brings the system's back, on Linux and
    Windows. macOS keeps its own.
- **A Linux icon shaped like the others.** The dock and the app grid now show Hangar on a
  rounded tile with room around it, the shape GNOME and KDE give their own app icons,
  instead of a square from edge to edge; the packages carry it from 16 to 512 px and as an
  SVG.
- **Images paste into Claude Code.** With an image on the clipboard (a screenshot), Ctrl+V
  in a pane now reaches Claude Code, which attaches the image as it does in any other
  terminal; before, Hangar took the key to paste text and, finding none, did nothing.
- **The arrows and Escape stay in the pane.** The sidebar's filter answered Down and Escape
  wherever they were typed, so the first Down arrow in Claude Code's choices took the
  keyboard to the workspace list; the status bar's line took Alt+Enter the same way, the
  board's new-card field Escape. Those fields now hear keys only while they have the
  keyboard. A click in a pane also always takes the keyboard back from the sidebar.
- **Agents' panes are laid out, not stacked.** A pane an agent opens or closes (through
  Hangar's MCP server, or the orchestrator's workers) no longer halves the pane beside it,
  which ended in a row of slivers: the workspace is laid out again, with the orchestrator
  on the left in the biggest pane and the others in an even grid beside it. `pane_create`
  no longer takes a `direction`; `near` says which pane the new one goes after.
- **Previews and kit tabs are panes of the grid.** What the side preview panel showed, a
  native kit tab, an image, code or text, Markdown, a 3D model, opens as a pane beside the
  terminals, with a terminal pane's header: drag it onto another pane, resize it with the
  dividers, zoom it, close it, reach it with `Ctrl`+`1`…`9`, which count every pane on
  screen. Build your own layout of terminals and kit tabs.
  - A new one opens beside the focused pane, split along its longer side as the + button
    splits; one already open takes the focus where it is. What an agent opens or closes
    lays the workspace out again, as its panes do.
  - A PDF, a web page, a video, a sound or an HTML kit tab still shows in a window of the
    helper: its pane holds a card with the button that brings the window forward, and
    closing the pane closes the window.
  - A workspace holds 16 panes, terminals and previews together. A preset sets the number
    of terminals and keeps every preview.
  - Kit tabs come back after a restart as the panes they were, where you left them. Files
    do not come back, as before.
  - The panel is gone with its tab strip, its drawer, its expanded mode, its toolbar button
    and its shortcut (`Mod+Alt+P`). 1.x still reads the file: it keeps the panes as
    `viewPanes`, a field it does not know, and lays out its terminals without them.
- **A shorter toolbar.** The four layouts are one button with a menu, and the activity
  capsule in the middle is gone: the pane's own header and the inspector say what it is
  doing.
- **No limit on the workers.** The orchestrator decides how many workers run at once and
  how many times a task is tried: **Workers at once** and **Attempts per task** are gone
  from the orchestration settings, and Hangar no longer hands a task back to you after its
  second worker or its third failed delivery. 1.x, reading the same file, goes back to its
  defaults, 3 workers and 2 attempts.
- **Faster orchestration.** The delivery check was the slowest step, and most of it was
  rebuilding the same code.
  - **The check has a build folder of its own.** Every check of a workspace runs in one
    folder with a short path (no more paths too long to build in on Windows), put back on
    each merge's files and cleaned of what the last check left, and builds into a target
    folder only checks use. A fresh checkout for every check made the build start over;
    in the same folder, only what changed is rebuilt.
  - **A shared build cache for the workers, if you want it.** It is off by default:
    workers building different branches in one shared folder can mix their builds, so turn
    it on in the orchestration settings only if they rarely build at once. The settings
    show its size and can empty it.
  - **Workers build what they touch.** They iterate with targeted builds and tests, and
    the full check runs once per delivery.
  - **A check that could not fail is skipped.** A delivery that changes only
    documentation (Markdown, text, `docs/`, licence and changelog files, issue templates)
    runs no check, and neither does one whose merged files are exactly a tree that already
    passed the same check. The review still runs, and the delivery says why.
  - **The orchestrator sees what the check costs.** Its briefing gives the last check's
    time and verdict ("last check 12 min, passed").
  - **Leftovers are removed.** At start, Hangar removes the delivery folders earlier
    versions left in the temporary folder and has git forget the worktrees whose folder is
    gone.
- **The orchestrator has a free hand.** Your instructions come first: its role says so at
  the top, and everything else in it is a default, not a wall.
  - It does small things itself (the changelog, docs, configuration, a fix to the check),
    commits, and can merge a finished branch into the target branch without waiting for the
    delivery queue. It decides when a delivery check and a review are worth their minutes.
    It pushes, tags or releases when you ask, never on its own.
  - A worktree per task is its choice now: `worker_spawn` with `worktree: false` starts a
    worker in the workspace's own folder, beside the others, with no branch and no
    delivery.
- **No worktree left behind.** After a delivery lands, what Windows kept of its folder (a
  `node_modules`, read-only files, paths too long) goes too, and the worktrees nobody uses
  any more, merged, clean and with no pane, are removed with their branch when Hangar
  starts or a workspace opens.
- **Not there yet.**
  - Windows and macOS are built and tested by CI, but nobody has used 2.0 on them yet. Linux
    is where it was used.
  - No screen-reader support (iced has no accessibility tree yet), and buttons do not take
    the keyboard focus: `F6` moves between regions, and the command palette reaches every
    command.
  - Text cannot be selected with the pointer in the diff, in native kit tabs and in most
    panels; a Copy button stands in. Terminals, code and Markdown previews select as before.
  - PDFs, web pages, video, audio and HTML kit tabs open in a window of their own rather
    than in their pane. On GNOME under Wayland, one that an agent opens waits for your click
    on **Open in a window**.
  - On Linux, video and audio previews may not play.
  - Dropping a file on a pane does not work under Wayland.
  - The 3D preview does not read Draco, meshopt or KTX2 compressed glTF files, nor USDZ, and
    plays no FBX animation.
  - A window last left on a second screen reopens centred on the first.

## [1.12.1] - 2026-11-03

- **Terminals no longer lag on Linux.** On Linux the webview is WebKitGTK, where drawing a
  terminal with WebGL was slow and, with some NVIDIA drivers, broken: typing, spaces and
  deletions came late, and a dead key followed by a letter could leave the accent stuck
  (`'` then `e` on a US International keyboard). Terminals are now drawn without WebGL
  there. Windows and macOS are unchanged.
  - To get WebGL back on a Linux machine where it is fast, run
    `localStorage.setItem("hangar.webgl", "1")` in the developer tools; `"0"` turns it off
    anywhere.
- **An Experimental page in the settings.** A place for features that are not finished: off
  until you turn them on, and free to change or disappear. The page stays hidden until a
  version ships one, so nothing shows up yet.

## [1.12.0] - 2026-11-02

- **Tell it where.** Ask any Claude to create a workspace from a repository and say where
  it goes, on any drive: "put it on my second SSD". The clone lands in that folder, and
  missing folders are made. An empty folder already there is used, and put back empty if
  the clone fails. Your **Projects folder** setting is not changed.
  - A repository that is not yours still asks for your click first, and the card now
    shows where it would go. For your own, the agent tells you the folder.
  - Still refused, with a message saying what to do next: a relative path, a path with
    `..`, the operating system's folders and Hangar's own data. A folder that already
    holds something else is refused untouched.
- **Blocked tasks.** A task that waits on something outside the board (a package release,
  a decision, a date) can be blocked with a reason, from the Board or by an agent with
  `board_block_task`. It goes back to To do holding no worker and no files, and agents are
  no longer handed it. The tasks that depend on it keep waiting.
  - Give it a day to look again: the day after, it unblocks itself.
  - Or choose **Only a person can unblock it**: no agent can lift that block, and the
    day only reminds you.
  - A worker that blocks its own task is told to stop.
  - Unblock from the Board, or with `board_unblock_task`. The Board can filter by blocked
    state, and the activity log records each block and unblock.
- **`board_next_task` skips tasks that need you.** Agents are no longer handed them.

## [1.11.1] - 2026-11-02

- Hangar's repository moved to hangar-ai/hangar, with the kits. Old links redirect, and updates keep coming.

## [1.11.0] - 2026-11-02

- **A workspace from a Git repository.** Ask any Claude "create a workspace for
  `owner/repo`", or pick **From a Git repository** when you create a workspace. Hangar
  clones the repository and starts an orchestrator in it. The orchestrator reads the
  project, installs its dependencies, sets the check command, runs the tests once, sums
  up, and waits for your objective. It changes no code.
  - If the repository is not yours or one of your organizations', an agent's request
    first asks you for a click: **Clone** or **Refuse**. Claude Code's own question about
    trusting the folder stays, and you answer it yourself.
  - If it is yours, Hangar records that trust for that folder alone, in Claude Code's
    config.
  - A new **Projects folder** setting chooses where the clones go.
  - Each answer to the click is written in the activity log.
- **Open with VS Code** when you right-click a workspace.
- **Kit tabs use less memory.** Tabs restored at startup load only when you first show
  them.

## [1.10.0] - 2026-11-01

- **The git branch in each pane's header.** You see at a glance which branch a pane's
  folder is on.
- **Worktrees, easier to keep tidy.**
  - Remove the worktrees whose branch is already merged in one go, from the worktree
    panel.
  - **Bring changes back** moves a worktree's uncommitted work into the main checkout.
    If a file was modified on both sides, nothing is moved.
  - A workspace can run a command after a worktree is created and another before it is
    removed, workers' worktrees included. Only you set them. They run on this machine,
    as you, and a command that fails or takes more than five minutes is reported.
- **Fixed: Board, shortcuts and Hangar Mobile.**
  - Moving Board cards by drag and drop now works on Windows.
  - The fullscreen shortcut works again.
  - Sending a file from the phone in Hangar Mobile finds its workspace's folder.
- **Fixed: sessions and panes.**
  - Compressed Codex sessions are now read by the session picker and the context gauge.
  - A pane pinned as orchestrator gets Hangar's tools: it restarts on the same
    conversation.
  - A pane moved to another window while it launches still starts its agent.
  - Launch notes stay visible when Claude Code starts, in a bar under the pane's header
    that you can dismiss.
  - After a delivery on Windows, worktree folders are no longer left on disk.
- **Fixed: the global memory.**
  - It warns you when it nears its limit, and never deletes anything by itself.
  - `memory_list` takes a limit.
  - Creating an entry with a title already taken asks before replacing it.
- **Fixed: agents' tools.** `board_list_tasks` and the other tools that filter ignore an
  empty filter instead of matching nothing.

## [1.9.1] - 2026-11-01

### Fixed

- The review of a delivery now runs on the Claude account of its workspace, as its panes do, not on the machine's default login. When that account hits its usage limit, the delivery says so plainly, and it no longer counts as a failed delivery.

## [1.9.0] - 2026-11-01

- **A kit Library.** **Settings → Kits → Library** lists the kits of the
  [hangar-ai](https://github.com/hangar-ai) organization, read from a static file: no
  server, nothing of yours sent.
  - Each kit is pinned to a tag the catalog names. An update reaches you only when the
    catalog names a new tag.
  - The organization's kits carry a **Verified** badge. Any other kit says that Hangar
    did not review it. Installing and accepting work the same for both.
- **Public kits**, ready to install from the Library.
  - **Guardrails** refuses dangerous commands and the reading of secrets.
  - **Editor**: an agent that needs a secret opens the `.env` for you to fill in, and
    never sees the value.
  - **Checklist**: you work through the manual checks an agent lists, and the result
    goes back to it.
  - **Annotate**: circle a problem on a capture, and the agent gets the image and your
    notes.
  - **CI status** follows a GitHub Actions run after a push.
  - **Tests** shows the last test run per project and agent.
  - **GitHub** shows pull requests and issues, and hands any of them to an agent.
  - **Dependencies** lists vulnerable and outdated packages, and hands them to an agent.
  - **Services** shows listening ports and Docker containers, tied to the worker they
    belong to. It stops nothing: an agent is asked to.
  - **TODO** groups the `TODO`, `FIXME`, `HACK` and `XXX` comments of the project.
  - **Database** is a read-only look at a SQLite file of the workspace.
- **Kits that do more.**
  - An agent, or a hook of a kit, can open one of the kit's tabs.
  - A kit can declare commands its tabs run. You accept them when you enable the kit.
  - A kit can be turned on for **all workspaces** from Settings → Kits, accepted once.
- **You see everything a kit starts.** Before enabling it, you see all that its plugin
  runs by itself: hooks, commands, MCP servers.
  - A kit from GitHub that runs more than hooks is asked again, once, after this update.
    Until you accept it, it stays out of new panes of the workspace.
- **Hangar UI, for kit makers.** A shared look for kits' tabs, following your theme and
  language, described in [docs/kit-ui.md](docs/kit-ui.md). The rest is in
  [docs/kits.md](docs/kits.md).
  - A kit's SVG icon now takes the theme's colour, so it stays visible on a dark theme.

## [1.8.0] - 2026-10-31

- **Kits can do more, and show more before you accept them.**
  - A kit's tabs can keep their own data, in a folder of the kit outside your projects.
    A kit can never reach another kit's folder.
  - A kit's tab can talk to a local server on a port it declares, such as a game editor's
    bridge. You accept each port when you enable the kit. Hangar makes the call: the
    tab's page still has no network of its own.
  - Before you enable a kit, you now see the hooks of its Claude Code plugin, exactly as
    they will run, since Claude Code runs them by itself. A kit from GitHub whose hooks
    change in an update stays out of your agents until you accept it again. A kit linked
    from a folder, which you are writing yourself, is not asked again.
  - The details for kit makers are in [docs/kits.md](docs/kits.md).

## [1.7.0] - 2026-10-31

- **Claude accounts.** Use several Claude subscriptions from one Hangar — say a work Max
  and a personal one — and give each workspace its own.
  - **Settings → Claude accounts** adds an account: name it, and a pane opens for you to
    log in through your browser. Rename, remove, and pick the default account there.
  - Each workspace can have its own account, from its right-click menu in the sidebar
    or when you create it. A workspace that is not on the default shows a small badge
    with the account's name.
  - The toolbar's account menu shows the account of the workspace on screen and each
    account's 5-hour and weekly usage. One click moves this workspace to another
    account, or every workspace that follows the default. Hangar then offers to
    restart the workspace's agents now, with their conversations kept, or at their
    next launch.
  - A single pane can run on another account too, from its menu.
  - Every account has the same setup: conversations, settings, skills, plugins and MCP
    servers come from your main Claude Code configuration. Only the login differs.
    Change the setup from a pane on the main account: the other accounts copy it again
    at each launch.
  - Hangar never switches account by itself, not even when a limit is reached.
  - On macOS, each account keeps its own login in the Keychain.

## [1.6.0] - 2026-10-31

- **Kits.** A kit brings a domain — a game engine, a framework, a studio's own tools —
  into the workspaces you link it to, without Hangar knowing anything about that
  domain. A kit can bring a Claude Code plugin (skills, commands, agents and MCP
  servers), tabs of its own, and setup commands.
  - **Settings → Kits** adds a kit from a folder, linked and read live while you make
    it, or from a GitHub link (a whole repository or one of its folders), checks for
    updates, updates and removes kits.
  - Enable a kit on a workspace from its right-click menu in the sidebar (**Kits…**) or
    when you create it. Before anything is enabled you see what the kit brings, the
    permissions its tabs ask for in plain words, and its setup commands exactly as
    they will run.
  - Setup commands run only when you click **Run**, in a visible pane, once per
    machine. A command that changes in an update is asked again.
  - Every Claude Code pane of the workspace, workers included, gets the kit's skills
    and MCP servers, also when the workspace picks its own MCP servers. Nothing is
    written into your project, and other workspaces are untouched.
  - A kit's tabs open in the side panel, from the toolbar's **Kits** menu or the command
    palette. They run isolated, with no network, and talk to Hangar only through a
    small API, with the permissions you accepted: see the workspace and its panes,
    write to its Claude Code agents, read its text files, open a file in the preview,
    raise a notification.
  - How to make a kit: [docs/kits.md](docs/kits.md).

## [1.5.0] - 2026-10-29

- **See the app an agent is building, on the phone.** In Hangar Mobile, a project whose
  worker runs a dev server shows **See the app**: it opens full screen, live, with hot
  reload, and a button to open it in Safari. Workers' servers are found by themselves
  on their own ports. Under **Settings → Mobile** you can add ports of your own for
  each workspace, such as your own `pnpm dev`.
  - Each app gets an HTTPS port of its own on your Tailscale address (8443 to 8448).
    Only your paired phones get through, and the dev server never sees the phone's
    session.
  - The first time an app is opened, Hangar adds that port to Tailscale Serve, which
    keeps it after a restart.
- **Merge from the phone.** A delivery ready to merge opens on the phone with the files
  it changes, their diff, the check's result and the review's verdict. **Merge** lands
  it, or says what stands in the way. **Send back** gives the worker an instruction to
  fix before it delivers again.

## [1.4.0] - 2026-10-29

- **Stats on the phone.** Hangar Mobile has a **Stats** tab with your agents' usage. Your
  plan's limits come first, when Claude Code reports them: how much of the 5-hour and
  weekly windows is used, and when each resets. Below them are the figures of the
  desktop's statistics page, computed the same way: a period (7, 30 or 90 days, or all),
  tokens or the API-equivalent cost, a chart per day, and rankings by project, agent and
  model.

## [1.3.0] - 2026-10-29

- **Preview any file.** The 3D panel becomes **Preview**: one tab per open file, whatever
  its kind. Agents show you a render, a screenshot, a recording, a report or a page with
  the new `preview_show` and `preview_close` MCP tools.
  - Images zoom and pan, and video and audio play with loop and speed.
  - Code and text get syntax highlighting, Markdown is rendered with a source view, and
    PDFs open in the panel or in your default app.
  - HTML pages run in an isolated sandbox that reaches neither Hangar nor your other files.
    Their scripts and styles must be inline.
  - 3D models work as before.
- **Shares open in place on the phone.** In Hangar Mobile, a file an agent shares opens
  right in **Shared**, whatever its kind: video and audio play, text and code are
  highlighted, Markdown renders, a PDF opens in the phone's viewer, and an HTML page
  renders isolated. Images open in a zoomable view.
- **Wake a sleeping project from the phone.** An asleep project has a **Wake up** button.
  A message, an answer or a permission sent to one of its agents now waits until that
  agent's session has resumed, instead of being lost while it started.
- **The phone layout holds on iPhone.** The app no longer shifts down, under the Dynamic
  Island, and pushes its bottom bar and composer off screen after the keyboard or a
  return to the app.
- Agents' instructions now mention `preview_show` and `phone_share`.

## [1.2.0] - 2026-10-29

- **A real chat on the phone.** In Hangar Mobile, a Claude Code pane (and the project
  manager) now opens as a conversation instead of a copy of its terminal: your messages,
  Claude's answers with their formatting, and between them one line per action ("Edited
  src/a.ts", "Ran pnpm test") that opens its detail. Older messages load as you scroll up.
  Codex, Gemini CLI and shells keep the terminal view, and a **Terminal** button still
  shows any pane's raw screen.
- **Claude's questions as buttons.** When Claude asks you something, the phone shows each
  question with its options as large buttons, several choices when it allows them,
  "Other" with a text field, and Next / Send across several questions. Your answer
  reaches the session on the PC as if you had typed it there.
- **Permissions say what they are for.** A permission shows the tool and what it will do
  (the command, the file) with Allow and Deny.

## [1.1.0] - 2026-10-28

- **Hangar Mobile.** Follow and steer your projects from your phone while Hangar keeps
  running on your PC. It is a web app that Hangar itself serves and that you add to the
  phone's Home Screen: no app store, no account, no server of ours in between. Set it up
  in about a minute under **Settings → Mobile** (see the README).
  - **For you** lists what waits for you in every project: an agent asking for a
    permission, a question for you, a delivery ready to land.
  - Read any pane's screen as it updates, answer an agent, allow or deny a permission,
    press `Esc` or `Enter`, attach a photo or a file, and talk to the project manager.
  - Agents can share images and files with your phone through the new `phone_share`
    MCP tool; images show in **Shares**.
  - Push notifications reach the phone even with the app closed, sent by the PC itself.
  - **Since your last visit** shows what happened while you were away, kept across
    restarts for 30 days. For a few days away, two options: keep the PC from sleeping
    while Hangar Mobile is on, and start Hangar when you log in.
  - Security: it listens on `127.0.0.1` only and is reached through Tailscale Serve over
    HTTPS; each phone pairs with a one-time code and can be revoked. Off by default.

## [1.0.3] - 2026-10-28

- **Project manager.** One agent to talk to instead of every project's agents. Open it
  from the top of the sidebar or the command palette: Hangar creates an HQ workspace
  with its own folder and one Claude Code agent (Opus by default) that follows every
  workspace, with or without an orchestrator.
  - Ask it where your projects stand: agents, boards, what waits for you, deliveries
    ready to land, each plan's status.
  - Ask it to pass an instruction on: it is queued for that project's orchestrator,
    and a sleeping workspace wakes up.
  - It speaks up by itself only for what waits for you: an agent waiting for an answer
    or a permission, a task marked needs-you, a delivery ready to land, a board whose
    tasks are all done.
  - It keeps a tracker of what you want from each project, handed back after every
    compaction. It never writes code, never acts on its own, and the HQ never sleeps.
- **New MCP tools for it:** `project_list`, `project_status` and `project_send`, which
  only the project manager can call.

## [1.0.2] - 2026-10-28

- **Orchestrator mode without git.** A workspace that is not a git repository, such as
  a UEFN island, can now run workers. They start in the workspace's own folder, side by
  side, with no worktree and no branch. When a worker delivers, nothing is merged,
  checked or reviewed: its task is done and its pane closes. Since nothing keeps two
  workers' changes apart there, a task that does not list the files it owns never runs
  beside another one. The orchestrator no longer asks you to make the folder a
  repository.
- **A pane that just started is no longer shown as working.** A Claude Code pane stayed
  "working" until its first turn, in the navigator, in `pane_list` and for sleep, so a
  workspace of fresh sessions never went to sleep. It now shows idle once its session
  is ready.

## [1.0.1] - 2026-10-27

- **Put a workspace to sleep by hand.** Right-click a workspace in the navigator, or run
  **Put to sleep** from the command palette. It is the same sleep Hangar applies on its
  own, without the idle delay, and with the same guards: the entry is greyed out, with
  the reason, while an agent works or waits for you, a shell runs a process, an agent
  could not resume its session, or a worker or a delivery is running. The workspace on
  screen hands over to the one you used last.
- **A delivery waiting for you can be redone.** When a worker fixes its branch after its
  delivery passed and waits to be merged, `delivery_submit` withdraws the waiting one and
  runs the whole chain again. **Merge** never lands a version the worker changed since it
  was tested, and the reason a merge was refused stays on screen.
- **No personal path on the launch line.** Orchestrator and worker panes read their MCP
  configuration from `HANGAR_MCP_CONFIG` instead of typing its full path, so a screen
  share or a recording no longer shows your user folder.

## [1.0.0] - 2026-10-27

The first stable release. It adds orchestrator mode on top of what the 0.12 to 0.15
releases brought the day before: the Pro interface, the 3D preview, usage
statistics, workspace sleep and per-workspace MCP servers.

- **Orchestrator mode.** Pin one Claude Code pane per workspace as its orchestrator
  (Opus by default). It plans on the board, with owned files, labels and dependencies
  per task, and delegates the work instead of writing code.
- **Workers.** `worker_spawn` claims a task, checks out a git worktree on a branch named
  after it, and opens a Claude Code worker there (Sonnet by default) with a brief, its
  own port range (`HANGAR_PORT_BASE`, `HANGAR_PORT_COUNT`) and its model.
  `worker_list` and `worker_stop` complete the set. Two tasks that own the same files
  cannot be in progress at once.
- **Delivery queue.** `delivery_submit` merges a worker's branch onto the target's
  current head in a temporary worktree, runs the workspace's check command if one is
  set, has a fresh `claude -p` session with read-only tools review it, then lands it
  locally. Hangar never pushes. A failure goes back to the worker with the conflicting files
  or the failing line; repeated failures are handed to you.
- **Event-driven orchestrator.** Board moves, comments, workers that wait for you, stop
  or exit, and delivery outcomes reach the orchestrator as batched messages, so it
  never polls.
  Orchestrators and workers get their role and the workspace's state when a session
  starts, resumes or is compacted.
- **"Needs you" inbox.** Agents waiting for an answer or a permission, tasks handed back
  with a question, and deliveries waiting to land, across every workspace.
- Per-workspace orchestration settings: maximum workers, attempts, automatic landing (on
  by default),
  check command, models, target branch and permission mode.
- A prompt queued by an agent or by Hangar is labelled with its sender, and the
  inspector shows who queued it.
- A workspace stays awake while its workers run or one of its deliveries lands.
- PowerShell panes start without the PowerShell banner.
- The workspace board (`.hangar/`) is kept out of `git status` through the repository's
  local `.git/info/exclude`.

## [0.15] - 2026-10-26

- Each workspace has its own 3D preview; a model shown in a workspace you are not
  looking at waits there, and the agent is told whether you can see it.
- Sidebar folders read as headings, and each workspace row sums up its agents.
- Changes agents make to the layout show as news rather than as a warning.
- The workspace path left the toolbar.
- A Dockerfile to self-host the website.

## [0.14] - 2026-10-26

- **Usage statistics**: a view built from Claude Code and Codex transcripts on disk,
  with tokens, API-equivalent cost, rankings by project, agent and model, and an
  activity heatmap. Prices are API list prices, not a plan's price.
- **Workspace sleep**: an idle workspace has its processes ended after a delay you set,
  and its agents resume their sessions when it is opened again. Agents acting on a
  sleeping workspace over MCP wake it.
- **MCP servers per workspace**: a panel lists the servers Claude Code would load in the
  workspace and lets you pick which ones its Claude Code panes start with.
- hangar-bridge no longer holds an agent on a file another pane just edited: the edit
  goes through and the model is told who edited it before.
- Closing a pane can end every process its shell started.

## [0.13] - 2026-10-26

- **3D preview over MCP**: `model_show`, `model_snapshot` and `model_close` let an agent
  open a model in a panel beside the terminals and render it to a PNG to check its work.
- Reads glTF/GLB, OBJ with MTL, STL, PLY, FBX and USDZ, only from the workspace's
  folders and its git worktrees, and reloads when the file changes.
- Captures of the preview can be saved where you choose.

## [0.12] - 2026-10-26

- **The Pro interface**: a three-column window with a navigator, the work area and an
  inspector, on a new default theme, Graphite (33 themes in all).
- The navigator shows workspaces as a tree with their agents, plan meters and a filter
  for the ones waiting on you.
- The inspector shows the focused pane's session, context and cost, board task, prompt
  queue, changed files and recent activity.
- A command palette (`Mod+Shift+P`) finds panes, commands and workspaces, in English or
  French.
- Keyboard access throughout: F6 walks the regions, pane boundaries resize from the
  keyboard, and focus returns to where a dialog was opened from.
- Contrast held to 4.5:1 for secondary text, light themes included; one icon set
  across the window.
- Side panels without room become drawers; a layout preset asks before closing busy
  panes.

## [0.11] - 2026-10-07

0.11.0 (2026-10-06), 0.11.1 (2026-10-07).

- Every pane has a first name unique across all workspaces, and Claude Code sessions
  run as "Ava (Shop)" so neighbouring agents know which project they work on.
- A pane resumes only a conversation that was actually written, and starts fresh
  otherwise, instead of failing with "No conversation found".
- A Tidy button lays the open panes out as an even grid without restarting anything.

## [0.10] - 2026-10-05

- **Pane tools over MCP**: `workspace_list`, `pane_list`, `pane_create`, `pane_close`,
  `pane_restart`, `pane_send`, `pane_read`, `pane_focus`, which a setting can turn off.
- A workspace can move to a window of its own, on another screen, with its agents
  still running; `workspace_window` does the same over MCP.
- Agents sign the board with their pane's name.
- `HANGAR_ENDPOINT_FILE` lets a development build run beside an installed Hangar.

## [0.9] - 2026-10-03

- **hangar-bridge**, a Claude Code mod loaded into Hangar's panes: it reports turns,
  permission dialogs, context, plan usage and edits, and submits prompts held until
  the agent is free.
- Agent state (working, waiting for you, done) in each pane header and per workspace
  in the sidebar; plan usage at the bottom of the sidebar.
- Reset every agent of a workspace to a new conversation.
- Zoom a pane, search a terminal, drop a file or image onto a pane to paste its path.
- WebGL rendering in the terminals.
- Board cards with assignee, blockers and filters; the board as a side panel; a diff
  view of what changed in a pane's folder or worktree.
- The Groq key moved to the system keychain.

## [0.8] - 2026-10-03

- A gauge of how full each agent's context window is.
- Saved commands, run from any pane.
- Folders to organise workspaces in the sidebar.

## [0.7] - 2026-08-11

- **Git worktrees**: create, open and remove linked worktrees from a panel.
- **Global memory over MCP**: `memory_*` tools give every agent a store of facts shared
  across workspaces, with a view to browse it.
- Clicking a desktop notification brings Hangar back on the right pane (Windows).
- The website and its browser demo joined the repository.

## [0.6] - 2026-08-10

0.6.0 and 0.6.1, both 2026-08-10.

- Dictation transcribes in seconds rather than minutes, on a smaller local Whisper
  checkpoint.
- whisper.cpp is built for AVX2 instead of the build machine's CPU, so releases run on
  CPUs without AVX-512.
- The custom Windows installer's buttons work.
- MCP registrations pointing at a missing executable are reported as stale and can be
  repaired; internal identifiers moved from `iabench` to `hangar` with fallbacks.

## [0.5] - 2026-08-09

0.5.0 (2026-08-08), 0.5.1 and 0.5.2 (2026-08-09).

- **Dictation**: hold a key, speak, and the text is typed into the focused pane. It
  runs locally on whisper.cpp, with Groq's hosted Whisper as an optional fallback.
- Dictation has its own section in the shortcut settings.
- One Windows installer, the per-user `.exe`, which needs no administrator rights.

## [0.4] - 2026-08-07

0.4.0 and 0.4.1, both 2026-08-07.

- macOS (universal `.dmg`) and Linux (`.AppImage`, `.deb`, `.rpm`) builds.
- Open a VS Code `.code-workspace` file; its extra folders are passed to Claude Code.
- A launch command of your own per agent, for wrappers and aliases.
- A new pane starts with the agent of the pane it was split from.
- Closing a pane no longer freezes the window.
- Shift+Enter inserts a newline in agent panes and still submits in a plain shell.

## [0.3] - 2026-08-05

- Renamed **Hangar.AI**, after shipping as the misspelt Hangar.IA in 0.2.0; updating
  replaces the old install and keeps its data.
- A logo, for the app icon, the installer and the sidebar.
- Twenty more themes ported from popular VS Code palettes, 32 in total.
- Settings rebuilt around a searchable list, with rebindable shortcuts.
- Discord Rich Presence, off by default.

## [0.2] - 2026-08-05

- Renamed from IaBench to Hangar.IA.
- The pane grid rewritten so a layout change no longer restarts every terminal: split,
  close, drag to move or resize, up to 16 panes, each with a first name.
- A desktop notification when a pane falls quiet after real work.
- Switching workspace no longer kills their shells.
- A custom Windows installer.

## [0.1] - 2026-08-05

0.1.0 and 0.1.1, released as IaBench, Windows only.

- Workspaces with saved pane layouts and a per-pane agent or shell.
- Real terminals in a resizable split, with 12 themes.
- Session resume for Claude Code and Codex.
- A shared task board per workspace, served to agents over MCP by the same binary run
  with `--mcp`, with atomic claims.
- One-click MCP registration for Claude Code, Codex, Gemini CLI, Cursor and VS Code.
- Automatic updates from signed GitHub releases.
- An interface in English and French (0.1.1).

[2.5.1]: https://github.com/simnJS/hangar-ai/releases/tag/v2.5.1
[2.5.0]: https://github.com/simnJS/hangar-ai/releases/tag/v2.5.0
[2.4.6]: https://github.com/simnJS/hangar-ai/releases/tag/v2.4.6
[2.4.5]: https://github.com/simnJS/hangar-ai/releases/tag/v2.4.5
[2.4.4]: https://github.com/simnJS/hangar-ai/releases/tag/v2.4.4
[2.4.3]: https://github.com/simnJS/hangar-ai/releases/tag/v2.4.3
[2.4.2]: https://github.com/simnJS/hangar-ai/releases/tag/v2.4.2
[2.4.1]: https://github.com/simnJS/hangar-ai/releases/tag/v2.4.1
[2.4.0]: https://github.com/simnJS/hangar-ai/releases/tag/v2.4.0
[2.3.0]: https://github.com/simnJS/hangar-ai/releases/tag/v2.3.0
[2.2.1]: https://github.com/simnJS/hangar-ai/releases/tag/v2.2.1
[2.2.0]: https://github.com/simnJS/hangar-ai/releases/tag/v2.2.0
[2.1.0]: https://github.com/simnJS/hangar-ai/releases/tag/v2.1.0
[2.0.0]: https://github.com/simnJS/hangar-ai/releases/tag/v2.0.0
[1.0.1]: https://github.com/simnJS/hangar-ai/releases/tag/v1.0.1
[1.0.0]: https://github.com/simnJS/hangar-ai/releases/tag/v1.0.0
[0.15]: https://github.com/simnJS/hangar-ai/releases/tag/v0.15.0
[0.14]: https://github.com/simnJS/hangar-ai/releases/tag/v0.14.0
[0.13]: https://github.com/simnJS/hangar-ai/releases/tag/v0.13.0
[0.12]: https://github.com/simnJS/hangar-ai/releases/tag/v0.12.0
[0.11]: https://github.com/simnJS/hangar-ai/releases/tag/v0.11.1
[0.10]: https://github.com/simnJS/hangar-ai/releases/tag/v0.10.0
[0.9]: https://github.com/simnJS/hangar-ai/releases/tag/v0.9.0
[0.8]: https://github.com/simnJS/hangar-ai/releases/tag/v0.8.0
[0.7]: https://github.com/simnJS/hangar-ai/releases/tag/v0.7.0
[0.6]: https://github.com/simnJS/hangar-ai/releases/tag/v0.6.1
[0.5]: https://github.com/simnJS/hangar-ai/releases/tag/v0.5.2
[0.4]: https://github.com/simnJS/hangar-ai/releases/tag/v0.4.1
[0.3]: https://github.com/simnJS/hangar-ai/releases/tag/v0.3.0
[0.2]: https://github.com/simnJS/hangar-ai/releases/tag/v0.2.0
[0.1]: https://github.com/simnJS/hangar-ai/releases/tag/v0.1.1
