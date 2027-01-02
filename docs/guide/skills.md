# Your skills, in every agent

[← Hangar](../../README.md) · [Guide](README.md)

A skill is a way of doing something, written down once: a folder with a `SKILL.md` that says
what it is for and what to do, and the files it needs beside it. An agent reads it when the
work calls for it. The « How we publish » you wrote for Claude Code can work in Codex the same
evening.

**Settings › Skills** (Hangar V4) lists every skill you have, what each one does and which of
your agents have it.

## Give one you already have to the others

Press **Give to all** on its row. It stays where it is: the other agents get a link to it, so
when you change it, it changes for all of them. Open the row to give it to one agent, or take
it from one. **Take back from the others** undoes it all; your own folder is not touched.

## Add one

Press **Add a skill** and give one of these:

- **an address**: a GitHub repository or a folder of it, or any repository that answers at an
  `https://` address without a password;
- **a folder** of your computer, or one that holds several;
- **a zip**.

Where your system has no file chooser (some Linux desktops), paste the path of the folder or
the zip in the same field.

Hangar brings it aside and shows you where it comes from and what it holds: the files your
agents could run, the commands Claude Code runs as it reads or follows it, the tools it lets
itself use without asking you. Nothing of it is run, and nothing is added before you press the button. One
that holds a path or a link leading out of its folder is refused.

When you already have one of the same name, the page says so with a button beside it. One you
added is removed there, and the new one keeps its settings: the agents and the projects it was
off for. One you put in an agent's folder yourself is yours to take away: the button shows you
where it is.

A skill is instructions an agent follows, and it may hold scripts. Add the ones you would let
a colleague run on your computer.

It is then kept in Hangar's own folder, `~/.hangar/shared-skills`, and each agent gets a link
to it where it looks. Where your disk makes no link, it is a copy. An agent you install later
gets it the next time the page opens.

## Turn one off for a project

Open its row and turn off **In** *your project*. The agents started there from then on do
without it, a worker in its own worktree and a session you resume included. Nothing is written
in your project nor in your agents' settings: Hangar says it to each as it starts it. Started
outside Hangar, they have it.

A skill you rename afterwards stays off where it was.

| | Have your skills | Off for a project |
|---|---|---|
| Claude Code | yes | yes |
| Codex | yes, if it says what it is for, under a name of 64 characters at most | yes |
| OpenCode | yes, if it says what it is for | yes |
| Hangar Harness | yes, if it says what it is for | yes |
| Antigravity | yes, if it says what it is for | **no**: it cannot be told, and the page says so |

If your own launch command for Claude Code has `--settings`, yours is kept and Hangar tells you
it could not turn the skill off there.

## Where each agent looks

OpenCode and Hangar Harness read Claude Code's folder too: what Claude Code has, they have, and
their switch says so. If you linked two of these folders together, they are one: the agents that
read either have the same skills, and their switches say so too.

| | Yours | A project's |
|---|---|---|
| Claude Code | `~/.claude/skills` | `.claude/skills` |
| Codex | `~/.agents/skills`, `~/.codex/skills` | `.agents/skills`, `.codex/skills` |
| OpenCode | `~/.config/opencode/skills`, `~/.claude/skills`, `~/.agents/skills` | `.opencode/skills`, `.claude/skills`, `.agents/skills` |
| Antigravity | `~/.agents/skills`, `~/.gemini/config/skills` | `.agents/skills`, `.agent/skills` |
| Hangar Harness | `~/.claude/skills`, `~/.agents/skills` | `.claude/skills`, `.agents/skills`, `.hangar/skills` |

The skills in your project's own folder are listed below yours. Hangar changes none of them:
they are for everyone who works on the project.

## What Hangar takes away

Only what it put. Each link and each copy is written down, and one that is not what Hangar put
any more, because you replaced or changed it, is left where it is.

## The rules files

Under the skills, the page shows the files of rules at the top of the open project and who
reads which: `AGENTS.md` for Codex, OpenCode, Antigravity and Hangar Harness; `CLAUDE.md` for
Claude Code and Hangar Harness, and for OpenCode when there is no `AGENTS.md`; `GEMINI.md` for
Antigravity; `HANGAR.md` for Hangar Harness. When one is missing, it says who would read it.

## Not here

The skills that come with a [kit](features.md) are the kit's. The ones of a project on another
of your computers are read there.
