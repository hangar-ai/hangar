# Build a kit for Hangar

Kits are like the extensions of VS Code, for HangarAI. Each one adds what a project needs.

![Hangar with a kit at work: its panel lists the tasks in progress beside the terminals of three agents](https://hangarai.dev/docs/img/home.webp)

Say your agents drown in the output of your tests. Turn on [Project tests](https://hangarai.dev/docs/recipes/project-tests.md): they get one tool that runs them and gives back only what failed, and you see the state in the status bar. That is a kit: a folder with a manifest and some code. You install one from the Library, or write your own.

## Start here

New to this? The [quickstart](https://hangarai.dev/docs/quickstart.md) goes from an empty folder to a command, a view and an MCP tool in five minutes. You need Node.js 18 or later and [Hangar V4](https://hangarai.dev/docs/quickstart.md#before-you-start).

## Choose what to write

A kit can hold one of these, or all of them.

| You want to | Write | What it is |
| --- | --- | --- |
| Add commands, shortcuts and panels, replace a part of Hangar, give your agents a tool, follow the board | An [extension](https://hangarai.dev/docs/guides/commands.md) | Your own process, in Node.js or [any language](https://hangarai.dev/docs/guides/any-language.md). It starts with the project and has your full rights. |
| Show a page of your own in a pane, with only the rights it asks for | A [tab](https://hangarai.dev/docs/guides/tabs.md) | An isolated page beside the terminals, in HTML or in [Rust](https://hangarai.dev/docs/guides/native-tabs.md). The person accepts each permission. |
| Teach your agents: skills, slash commands, hooks, MCP servers | A [plugin](https://hangarai.dev/docs/guides/agents.md) | Files that Claude Code, Codex, OpenCode and Antigravity read. |

Not sure? Take an extension. It does the most, and it is what most of these pages are about.

## What an extension does

- [Commands and shortcuts](https://hangarai.dev/docs/guides/commands.md): add your own to the palette, or replace one of Hangar’s.
- [Views](https://hangarai.dev/docs/guides/views.md): draw panels, status items and cards from [45 widgets](https://hangarai.dev/docs/reference/widgets.md), or take the place of a native panel.
- [MCP tools](https://hangarai.dev/docs/guides/mcp-tools.md): add a tool for your agents, wrap one of Hangar’s, or hide it.
- [Panes, board and memory](https://hangarai.dev/docs/guides/panes-board-memory.md): open terminals, send them text, create tasks, keep facts.
- [Events](https://hangarai.dev/docs/guides/events.md): hear when a task moves, an agent finishes or another kit speaks.

## Where a kit runs

A kit runs on the computer that has the project. You enable it project by project, in **Settings › Kits**, and its next agents get it. The classic window can also enable one for all your projects.

| The project is on | What happens |
| --- | --- |
| This computer | Everything a kit brings works. An extension asks for your trust in each project. |
| Another of your computers | Its own kits are used. With Hangar V4 up to date on both, **Settings › Kits** shows them by the name of that computer: you install, enable and disable them from here, after reading what its copy runs. An extension is trusted on that computer, and tabs open there. |
| A server | Kits do not run there. Its agents start without them, and the page says so. |

A kit linked from a folder stays on the computer that has the folder. To use it on another one, copy the folder there and add it there.

## Look it up

| For | Pages |
| --- | --- |
| Any kit | [Manifest](https://hangarai.dev/docs/reference/manifest.md), [permissions](https://hangarai.dev/docs/guides/permissions.md), [limits and errors](https://hangarai.dev/docs/reference/limits.md) |
| An extension | [API](https://hangarai.dev/docs/reference/api.md), [widgets](https://hangarai.dev/docs/reference/widgets.md), [events](https://hangarai.dev/docs/reference/events.md), [rules that make it work](https://hangarai.dev/docs/with-an-agent.md#rules) |
| A tab | [Calls and events](https://hangarai.dev/docs/reference/tab-api.md), [Hangar UI](https://hangarai.dev/docs/reference/hangar-ui.md), [Rust SDK](https://hangarai.dev/docs/reference/rust-sdk.md) |

## Have your agent write it

The whole documentation is also [one file](https://hangarai.dev/docs/llms-full.txt), about 58,000 tokens, written for a coding agent. Give it this:

```text
Download https://hangarai.dev/docs/llms-full.txt and read all of it, then write a Hangar kit in ./my-kit that <what you want>.
```

[More on writing a kit with an agent](https://hangarai.dev/docs/with-an-agent.md). The [recipes](https://hangarai.dev/docs/recipes.md) are complete kits to start from.
