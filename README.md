<p align="center">
  <a href="https://hangarai.dev"><img src="docs/images/readme/hero.webp" width="100%" alt="HangarAI. Stop juggling your AIs. HangarAI turns the AIs you already have into one team, on your computer. Around the words, a dozen dim windows, each with an AI waiting, failing or undoing the others' work."></a>
</p>

<p align="center">
  <a href="#download"><b>Download</b></a> &nbsp;·&nbsp;
  <a href="https://hangarai.dev">Website</a> &nbsp;·&nbsp;
  <a href="docs/guide/README.md">Guide</a> &nbsp;·&nbsp;
  <a href="https://hangarai.dev/docs/">Make a kit</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">What's new</a> &nbsp;·&nbsp;
  <a href="https://discord.gg/hangarai">Discord</a>
</p>

You already have Claude Code, Codex (beta), Antigravity (beta) or OpenCode. HangarAI makes them one
team, on your computer and on your accounts. You say what you want once; they share the work, test
it, carry on while you sleep, and ask you on your phone when it is yours to decide. Any one of them
is enough to start.

<table>
  <tr>
    <td width="50%"><img src="docs/images/readme/once.webp" width="100%" alt="You say it once. A conversation with Ava: “Let my customers pay in one tap, and email them the receipt.” Four agents share the work."></td>
    <td width="50%"><img src="docs/images/readme/asks.webp" width="100%" alt="The question comes to you. On a phone, Ava asks: “Do you ship outside Europe?”, with two answers to tap."></td>
  </tr>
  <tr>
    <td valign="top">One agent plans and hands out the parts. Each works in its own copy of the project, so nobody undoes anyone else's work.</td>
    <td valign="top">Questions, permissions, finished work waiting for your go: one list, for all your projects, on your computer and on your phone.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/readme/night.webp" width="100%" alt="Go to sleep. It keeps going. The morning report: three things ready, one waits for you."></td>
    <td width="50%"><img src="docs/images/readme/ready.webp" width="100%" alt="It's ready. The finished payment page of the example shop, on a phone."></td>
  </tr>
  <tr>
    <td valign="top">Leave what you want done and a budget. In the morning, one report: what is ready, what waits for you, what it cost.</td>
    <td valign="top">Your project's own tests run on what the team brings back. What fails goes back to whoever did it. HangarAI never pushes for you.</td>
  </tr>
</table>

## Download

| | |
|---|---|
| **Windows** | [**HangarAI-Setup.exe**](https://github.com/hangar-ai/hangar/releases/latest/download/HangarAI-Setup.exe) · one small file, nothing to choose, no administrator password |
| **Linux** | [**AppImage**](https://github.com/hangar-ai/hangar/releases/latest/download/Hangar.AI_amd64.AppImage) · [.deb](https://github.com/hangar-ai/hangar/releases/latest/download/Hangar.AI_amd64.deb) · [.rpm](https://github.com/hangar-ai/hangar/releases/latest/download/Hangar.AI_x86_64.rpm) · x86-64, distributions from 2022 on |
| **Mac** | [**.dmg**](https://github.com/hangar-ai/hangar/releases/download/v3.3.1/Hangar.AI_3.3.1_aarch64.dmg) · Apple Silicon, macOS 11 or later · 3.3.1 is the latest version on the Mac for now |

After that, HangarAI is up to date each time you open it. It is free for 14 days, no card asked, then 20 €
a month (Pro) or 39 € (Max), VAT included: [what each plan has](https://hangarai.dev/pricing/). Your
AIs stay on your own plans or API keys. Installs of 2.5.1 and earlier keep HangarAI for free.

It needs one of [Claude Code](https://code.claude.com/docs/en/overview),
[Codex](https://developers.openai.com/codex), [Antigravity CLI](https://antigravity.google/docs/cli/)
or [OpenCode](https://opencode.ai), signed in; HangarAI installs any of them for you at its first
start. Then make a workspace (`Ctrl`/`Cmd`+`Shift`+`N`), and say what you want.
[Install guide](docs/guide/install.md).

## Everything it does

- **A team, of any agent.** An orchestrator and its workers, each with its own git worktree and
  branch. [Orchestration](docs/guide/orchestration.md)
- **Room for all of them.** Up to 40 panes by default in each project; set the limit from 16 to 100
  in orchestration settings. Layouts arrange up to 16 terminals.
- **A shared board and memory.** What one learns, the others know. [MCP tools](docs/guide/mcp.md)
- **Checked, then landed.** Your check runs on every delivery, a reviewer agent reads the risky ones,
  and it lands on your computer.
- **On your phone.** Read, answer, allow, save what they made, through your own network or an
  end-to-end encrypted relay. [iPhone, in beta on TestFlight](https://testflight.apple.com/join/zDSErGAQ) ·
  [Android](https://hangarai.dev/mobile/) · [How it works](docs/guide/mobile.md)
- **From another computer.** On the sofa with the laptop, you drive the big one in the office.
  The relay and the optional statistics sync come with any plan, including Free, and spend no
  credits. [Your computers](docs/guide/computers.md)
- **Several accounts.** When one gets close to its limit, the next piece of work starts on the one
  with the most room.
- **See it, right there.** A page, an image, a PDF, a video or a 3D model opens beside the
  conversation.
- **A bigger machine.** A check or a build on a machine rented for you alone, then destroyed. Paid
  with your credits; the rate shows before it starts. [HangarAI Cloud](docs/guide/features.md#hangarai-cloud)
- **Images, share links, dictation.** Draw an image, publish a page for 30 days, hold a key and
  speak.
- **Kits.** Tabs, skills and tools for what you do. [The kits](https://github.com/hangar-ai), and
  [how to write yours](https://hangarai.dev/docs/), or have an agent write it.

It is a native app, in Rust. No usage statistics and no error report leave it unless you accept them:
[what leaves your computer](docs/guide/privacy.md).

<details>
<summary><b>What works with which agent</b></summary>
<br>

Hangar asks each agent what it can do, never which agent it is, so every feature works with
any one alone, and says so where one does less:

| | Claude Code | Codex (beta) | Antigravity (beta) | OpenCode |
|---|---|---|---|---|
| Orchestrator, workers | yes | yes | yes, once HangarAI is connected to it (a plugin) | yes |
| Delivery reviewer | `claude -p` | `codex exec`, read-only | `agy -p`, read-only | `opencode run`, read-only |
| Chat view, answers from Mobile and Discord | yes | yes; keys checked on screen when Hangar cannot attach | yes; keys checked on screen | yes, questions with typed fields too |
| Context gauge, plan limits | yes | yes, exact, with their reset times | yes, with their reset times | context yes; limits per provider: OpenCode Go's windows with their reset times, « limited until » where a provider refuses |
| Several accounts | yes | yes | yes, after a warning about Google's terms | yes, one login per provider per account, apart from your own OpenCode |
| Kits | everything | MCP servers; skills and hooks once added to Codex; commands and agents: Claude Code only | everything but output styles, once added to Antigravity | MCP servers, skills, commands and agents at each launch; no hooks, no output styles |
| Usage statistics | yes | yes | yes | yes |
| Generates images | no | yes | no | yes, where a connected provider has an image model |
| `delegate`, as the one asked | yes | yes | yes | yes |

The full tables, and what Hangar does when it cannot attach to Codex or OpenCode or is not
connected to Antigravity: [Codex (beta)](docs/guide/codex.md),
[Antigravity (beta)](docs/guide/antigravity.md), [OpenCode](docs/guide/opencode.md).

Codex support is **beta** until its users confirm it. Hangar was written against the protocol
OpenAI publishes for Codex, without a recorded session, and relies on a few things only
Codex's source shows: that Codex's own terminal draws a turn Hangar started, that it resumes
a session through Hangar's server, that the first of two answers to an approval wins, and how
an image is written in its newer session files. On Windows, Codex panes run without Hangar
attached ([what that changes](docs/guide/codex.md#attached-or-the-plain-terminal)).
Something wrong in a Codex pane? Use the
[Codex bug form](https://github.com/hangar-ai/hangar/issues/new?template=codex-bug.yml).

Antigravity support is **beta** too. Google's Antigravity CLI is closed source and ships about
a release a day with no published schema, so Hangar was written against its documentation and
a recorded run of one release. Its panes reach Hangar through a plugin that Antigravity installs
when you choose « Connect HangarAI to Antigravity »; approvals and questions are answered by
typing the dialog's keys, checked on screen; several Google accounts rest on options Google does
not document ([what it can and cannot do](docs/guide/antigravity.md#what-antigravity-cannot-do-in-hangar)).
Something wrong in an Antigravity pane? Use the
[Antigravity bug form](https://github.com/hangar-ai/hangar/issues/new?template=antigravity-bug.yml).

OpenCode is offered like Claude Code, with no beta label: its whole path, from an OpenCode
orchestrator to OpenCode workers and from each of the other agents to OpenCode ones, was run on
the real OpenCode 2 (2.4.3) before it appeared, and a weekly check watches OpenCode's own
interface for changes. It needs **OpenCode 2**; OpenCode 1 runs as a plain terminal. An OpenCode
account in Hangar is separate from your own OpenCode, which Hangar never runs on nor
reconfigures; Windows panes run without Hangar attached
([what it does and does not do](docs/guide/opencode.md)). Something wrong in an OpenCode pane?
Use the [OpenCode bug form](https://github.com/hangar-ai/hangar/issues/new?template=opencode-bug.yml).

</details>

## Bugs and ideas

[Open an issue](https://github.com/hangar-ai/hangar/issues/new/choose): there is a form for bugs, one
for each agent and one for ideas. Or come to [Discord](https://discord.gg/hangarai). Security
issues: [SECURITY.md](SECURITY.md). Logo, colours and pictures: [brand.hangarai.dev](https://brand.hangarai.dev).

This repository holds HangarAI's releases, its guide, its website and its issue tracker. The source
code is not public.

## Contributors

<table>
  <tr>
    <td align="center" width="25%">
      <img src="https://github.com/simnJS.png" width="100px" style="border-radius:50%" alt="simnJS"/><br/>
      <b>simnJS</b><br/>
      <i>Creator</i><br/>
      <sub>He/Him/Femboy</sub><br/>
      <a href="https://simnjs.fr">Website</a> / <a href="https://github.com/simnJS">GitHub</a>
    </td>
    <td align="center" width="25%">
      <img src="https://github.com/Kisakay.png" width="100px" style="border-radius:50%" alt="Kisakay"/><br/>
      <b>Kisakay</b><br/>
      <i>Contributor · NixOS</i><br/>
      <sub>She/Her</sub><br/>
      <a href="https://github.com/Kisakay">GitHub</a>
    </td>
    <td align="center" width="25%">
      <img src="https://github.com/McSon2.png" width="100px" style="border-radius:50%" alt="McSon2"/><br/>
      <b>McSon2</b><br/>
      <i>Contributor · macOS</i><br/>
      <sub>He/Him</sub><br/>
      <a href="https://github.com/McSon2">GitHub</a>
    </td>
    <td align="center" width="25%">
      <img src="https://github.com/SimonB44470.png" width="100px" style="border-radius:50%" alt="SimonB44470"/><br/>
      <b>SimonB44470</b><br/>
      <i>Contributor · Accounts</i><br/>
      <sub>He/Him</sub><br/>
      <a href="https://github.com/SimonB44470">GitHub</a>
    </td>
  </tr>
</table>

## License

HangarAI is proprietary software, © simnJS. All rights reserved: see [LICENSE](LICENSE).
Versions up to 2.5.1 were published under the MIT license, which still applies to those
versions.
