# HangarAI on Discord

[← Hangar](../../README.md) · [Guide](README.md)

Your projects on a Discord server of your own. Each has its channel, where you talk to the
agent that leads it as you would to someone. A home message says what waits for you, what
runs and what is finished. What an agent asks is answered in one tap, from your phone too.

![The home on Discord: what waits, what runs, what is finished](../images/discord/home-phone.png)

## Link your server

Open **Settings › Discord**. There are three steps, and each opens the next by itself.

1. **Make your bot.** Discord wants the bot to be yours. The button opens the right page:
   give it a name, press **Create**. On the left choose **Bot**, press **Reset Token**, then
   **Copy**. Paste it in HangarAI, which checks it and sets up the rest.
2. **Add it to your server.** The button opens Discord's page: choose your server, then
   **Authorize**. With no server yet, make one first: **+** under your list, then **Create My
   Own**. HangarAI sees by itself that the bot has arrived.
3. **Confirm it is you.** One click. HangarAI only ever listens to that account. If you use
   another one, choose **It's another account** and send the six digits from there.

It takes about two minutes, once. If you had already linked a server, there is nothing to do:
your channels and your conversations are the same ones, and the messages pinned in each
channel give way to the home.

**If something does not work**, the page says what and what to do. The three that happen:

- *Discord does not know this token.* It was reset since. Press **Reset Token** again and copy
  the new one.
- *The bot is no longer on your server.* Add it again, or press **Another server**.
- *The bot cannot read your messages yet.* On the bot's page, turn on **Message Content
  Intent** and save. HangarAI sees it by itself.

## On your server

- **#home** has one pinned message, always up to date. What waits for you comes first, then
  what runs, then what is finished, folded. Beside a project, a menu shows its team or stops
  it. Write in that channel to talk to Home, which knows every project.
- **A channel per project**, in a category per folder. Write there, attach a photo or a file:
  the agent that leads the project answers.
- **No thread opens by itself.** To follow one member of a team, open **See the team** and
  press **Follow**.

## Talking to an agent

The answer comes first, with its pictures and its files. What the agent did to get there is
one line under it, that you unfold if you want to know. While it works, one message says what
it is doing, with **Stop**.

What you write while it works waits its turn, marked ⏳. **Read it now** has it read at once.
Edited or deleted on Discord, your message changes or leaves the queue.

## What waits for you

![A permission and a question](../images/discord/asks-phone.png)

You are mentioned only when something waits for you:

- **a permission**: the exact command, then **Allow** or **Deny**;
- **a question**: its choices as buttons, or your own words. Several at once are one form;
- **a plan**: **Go ahead**, or **Change something**;
- **finished work**: what was done, before and after in pictures, then **Accept**, or ask for
  a change.

Answered, on Discord or anywhere else, the card shrinks to one line that says what was
decided. While a card waits, what you type in the channel is not sent to the agent.

## Commands

Nothing needs them. `/team` shows who works on the project, `/stop` stops its agent,
`/model`, `/effort` and `/plan` set how it works, `/project` makes a project from a folder.

## When it answers

While HangarAI is open on your computer. The projects that live on your other computers or
your servers keep answering with this one off: HangarAI lends them the bot by itself.

When you close HangarAI, the home says so.

## What Discord sees

What is written on your server goes through Discord, which can read it, as can whoever you
invite there: a server of your own, with you alone in it, is best. HangarAI hides the keys and
passwords it recognizes, and never attaches your code or your settings files. The bot's token
stays on your computer, in a file only you can read.

If your organization keeps everything on its own computers, HangarAI does not go on Discord,
and the page says so.

To move to another server, press **Another server** in Settings › Discord and choose it: your
projects get their channels there, and those of the first one stay as they are.

To leave, press **Disconnect** in Settings › Discord. Your channels stay as they are. Linked
again with the same bot, everything goes on where it was.
