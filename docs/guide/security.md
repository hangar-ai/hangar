# Look for security holes

[← Hangar](../../README.md) · [Guide](README.md) · [Privacy](privacy.md)

**Look for security holes…** has agents read your project the way an attacker
would. They look for what somebody could do that they should not, try to prove
it, and tell you what to correct. They change nothing in your project.

This is in Hangar V4's window, on your own projects, on your own computer. It
never touches a site online.

## Start one

1. Right-click the project in the sidebar and choose **Look for security
   holes…**. It is in the command palette too.
2. Choose whether the holes are **tried for real**, how deep to go, and the
   agent and the model that read. The dialog says roughly what it takes, and
   that it counts towards your plan.
3. Click **Start**. You see how many ways in there are, how many were followed,
   and what holds so far. You can close the dialog: the line under the project
   says when it is over, and your phone says how many holes there are to correct.

Your orchestrator can also [suggest one](orchestration.md#what-the-orchestrator-suggests)
in its conversation, for the whole project or for the part that changed: payment, sign-in,
permissions or data. A search of one part leaves the rest to the next whole search, and
the dialog says so.

**Quick** follows the ways in that are most exposed. **Complete** follows every
one, twice, with different eyes. On a small project, both read everything. On a
big one, Complete can take tens of millions of tokens: look at what the dialog
says before you start it, and begin with Quick.

## What it does

1. **It lists every way in**: pages, forms, files, commands, what other services
   call. Each one ends followed, safe, or not looked at, and you are told which.
2. **It follows each one** to where it could do harm: accounts, other people's
   data, what people send, money and rights, keys and dependencies.
3. **Another agent tries to refute each finding.** One reason it does not hold,
   with the line of code that proves it, and it is gone.
4. **It tries what is left on a copy of your app**, started on your computer
   with made-up people. **Tried on your copy, it works** is only written when
   Hangar played the steps itself and saw it. Otherwise it says **Read in the
   code, not tried**.

## Have them corrected

Untick what you want to leave as it is, then have the rest corrected. Each hole becomes
a task on the project's board. If the project has an orchestrator, it is told
and hands them out. Once a correction lands, Hangar tries the same attack again
by itself and says whether the hole is closed, still open, or cannot tell.

What you leave is not told again, unless that code changes. You can take it back
at any time.

## Look again

A search that was stopped, or that a closed Hangar cut, goes on from where it
was with **Go on**. After that, **Look again** only reads what changed and what
was not looked at. **Read everything again** starts from nothing.

## What stays with you

- **What is found is secret.** It is in the project's `.hangar/security` folder,
  which git ignores, on this computer alone. It is not in the tasks' titles, in
  commit messages, in shares, in what your phone is told or on our server. If
  you move a whole workspace to another machine, it stays behind, on this
  computer.
- **Your real keys leave with nothing.** Passwords, keys and tokens found in the
  code are replaced with made-up ones before an agent reads it, and in the copy
  too, with or without quotes in your settings files. A password made of plain
  letters written in the code itself, or a phrase of plain words anywhere, looks
  like any other text and can stay readable: keep those in your `.env`. Your `.env` is
  neither read nor copied. The rest of the code goes to the
  maker of the agent you picked, as in any conversation with it.
- **The copy is kept in.** It has no network but its own, cannot read your
  folders, and is deleted at the end. One copy of your app runs at a time.

## What it cannot do yet

- **On Windows and on a Mac, holes are read and not tried**: nothing we have
  tried there keeps a copy of the app off the network. The same goes for a Linux
  computer without `bubblewrap`.
- **An app that needs a service of its own** (a database server, a payment
  provider) may not start on the copy. Its holes are then read, not tried, and
  the dialog says why.
- **Packages** are checked against what the model knows: nothing is asked
  online, so a hole published last week may be missed.
- **No hole found is a good sign, not a proof.** For an app that handles money or
  health, have people look at it too.
