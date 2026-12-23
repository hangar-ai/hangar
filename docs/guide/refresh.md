# Refresh a workspace

[← Hangar](../../README.md) · [Guide](README.md) · [Privacy](privacy.md)

A workspace you have used for months keeps notes that are no longer true, a
board with hundreds of finished tasks, and branches that landed long ago. Your
agents read all of it. **Refresh this workspace…** brings it up to date. You
choose what changes, and you can undo it.

## Start one

1. Right-click the project in the sidebar and choose **Refresh this
   workspace…**. It is in the command palette too.
2. Check what it will look at, and pick the agent, the account and the model
   that read. The dialog says roughly what it takes.
3. Click **Explore**. You see what is being read and what is found, as it comes.
   **Stop** keeps what was found so far. You can also close the dialog: the line
   under the project says when the proposal is ready.
4. Untick what you want to keep as it is. Each line says what it does and why,
   with the text before and after. The lines Hangar is not sure of are marked
   **Not sure** and start unticked.
5. Click **Apply**. The list of what was done stays on screen, with **Undo
   everything**.

**This workspace is in good shape** means there is nothing to change.

## What it can propose

| | |
| --- | --- |
| **Notes** | remove a note that is false or doubled, correct one that is out of date |
| **Board** | archive the tasks finished for more than 14 days, mark as done an open task that is done, set aside one that another covers |
| **Instructions** | correct a passage of `CLAUDE.md`, `AGENTS.md` and the like that no longer holds |
| **Disk** | remove the worktrees and branches of landed work, set aside what Hangar does not use in `.hangar` |

It never touches your code, changes that are not committed, work that has not
landed, or tasks in progress. The notes you share between all your workspaces
are read, never changed.

## What the agent can do

It reads, and that is all. It has no tool to write a file or run a command:
Hangar gives it the text, and Hangar makes the changes you ticked. Just before
each one, Hangar checks that nothing moved since. If you or an agent changed a
note in the meantime, it is left alone and the list says so.

Passwords, keys and tokens found in the text are masked before it is sent. The
rest goes to the maker of the agent you picked, as in any conversation with it.

An agent that Hangar cannot keep from writing is not offered, and the picker
says why. This is the case of Antigravity on Windows.

With no agent signed in, **Look without an agent** still finds what Hangar can
count by itself: finished tasks, landed branches, files left on the disk.

## How long, and how much

On a big workspace, Claude Code with Sonnet took about 25 seconds, for about
$0.45 at API prices. With a subscription, it counts towards your plan instead.
Antigravity took about 6 minutes.

## Undo

**Undo everything** puts back the notes, the tasks, the files, the worktrees and
the branches as they were. It stays available until the next refresh, in the
workspace's settings under **Last refresh**. What you changed yourself since
then is not overwritten: the list says what could not be undone. A file
another program has open is named: close it there, then choose **Try again**.

Files are set aside, not deleted, so they still take space. **Free the space
now** deletes them for good. They can then no longer be brought back.

## Find an archived task

Search the board: archived tasks show after the others, marked **Archived**.
Open one to read it, or to **put it back on the board**. Agents find them too.

## The line under a project

When a workspace would gain from a refresh, a quiet line says so under its name.
It counts finished tasks, landed branches, files left in `.hangar`, and tasks and
notes nobody touched for a long time. Click it to see what, or click its cross and
it never comes back for this workspace. Hangar counts this on your computer,
without an agent.

## A project on another computer

Its files and agents are on that machine, so refresh it there. The dialog tells
you which one.
