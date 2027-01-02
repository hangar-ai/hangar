# Hangar Harness

[← Hangar](../../README.md) · [Guide](README.md)

Hangar Harness is the way Hangar runs your agents. Behind it are the same Claude
Code, Codex and Antigravity, installed on your computer and signed in to your own
accounts, so the quality and the speed are theirs. What you gain:

- **Less memory used.** An agent that has waited five minutes gives back the
  memory of its CLI. The next message starts it again on the same conversation.
- **An orchestrator that directs its team better.** It hands work only to workers
  you can see, each with a task on the board, and picks for each the account and
  model that suits it, Claude, ChatGPT or Gemini.

It also runs on an API key (Anthropic, OpenAI, Gemini, OpenRouter, DeepSeek) or on
a model of your own computer with Ollama. In Hangar V4 it is offered beside Claude
Code, Codex and the others; **Settings › Hangar version** turns it off.

| Your account | What Harness runs |
| --- | --- |
| Claude | Claude Code (`claude`) |
| ChatGPT | Codex (`codex app-server`) |
| Google | Antigravity (`agy acp`) |

A Claude account used through Harness spends your plan's own limits, but it runs without
Claude Code's terminal (`claude -p`), and several people measured that the 5-hour window
fills faster that way for the same work. If you prefer the terminal's count, choose
**Claude Code** instead of Harness: Hangar runs it in its own terminal, on the same account.

## Recover a conversation after a model refusal

If Harness reports **Model unavailable**, check the provider before changing
anything. `openai/…` uses an OpenAI API key. `codex-account/…` uses the Codex
CLI and its own model list. Updating Codex cannot restore a retired API model.

- **Terminal holding the conversation** — In the Harness terminal UI, type
  `/model` to choose another model on the same provider, or `/provider` to
  change providers. For OpenAI API, try `/model gpt-5.4-mini`. Continue in
  the same conversation. **Back to chat** returns control to Hangar and
  releases queued messages. If the pane explicitly pins the old model,
  change it in the chat picker too.
- **Chat** — Click **Change model** above the input. Pick a model under the
  intended provider, then send a follow-up. Switching to another provider
  shares conversation context with it on the next prompt.
- **Stream JSON** — A recoverable `error` whose first line is
  `Model unavailable: <provider>/<model>` is followed by `turn_complete`
  with `stop: "error"`. On the same stream, send
  `{"type":"set_model","model":"gpt-5.4-mini","request_id":"m"}` for OpenAI,
  or explicitly switch with e.g.
  `{"type":"set_provider","provider":"codex-account","model":"default","request_id":"m"}`.
  Wait for a successful `control_response` before sending a new prompt.
  The switch itself does not replay the failed request.

## When it waits or stops

- **It waits.** When the provider is busy or the connection drops, the agent says
  whom it waits on and when it tries again. It goes on by itself.
- **It stopped before the end.** The conversation ends on one line that says why:
  the answer was too long, it was doing the same step again and again, or it
  reached a number of steps, a time or a budget you set. Write « continue » to go
  on. Its orchestrator is told the same.
- **The turn failed.** The line says why and what to do: try again, add credit,
  check the key, or choose another model.
- **A picture is too big.** Harness makes it smaller before sending it. If it still
  cannot go, the conversation says so.

## MCP servers

An MCP server gives an agent more tools: a database, a design file, your issue
tracker. Ask for one in the conversation, « add this MCP server » with its page or
its command: the agent writes it in the project's `.mcp.json`, a card asks you
whether to use it, and it is there from your next message.

**Where they come from.** Harness reads these files. A name that comes back takes
the place of the one above it.

| File | Whose | Asked first |
| --- | --- | --- |
| `config.json` in your `hangar-harness` settings folder | Yours, for every project | No |
| `.mcp.json` at the project's root, then in the agent's folder | The project's | Yes |
| `hangar-harness.json` in the same places | The project's | Yes |
| What you added to Claude Code (`claude mcp add`), for every project or for this one | Yours, in Hangar | No |
| The servers of the kits this workspace uses | Yours, in Hangar | No |
| What `--mcp-config` or `HANGAR_HARNESS_MCP_CONFIG` gives | Whoever starts Harness | No |

The two « in Hangar » lines hold on every provider, a Gemini account or a key too, unless
the workspace chose its own list of servers. A server you turned off in Claude Code stays
off.

Your settings folder is `~/.config/hangar-harness` on Linux,
`~/Library/Application Support/hangar-harness` on a Mac and
`%APPDATA%\hangar-harness` on Windows.

```json
{
  "mcpServers": {
    "db": { "command": "npx", "args": ["-y", "some-db-mcp"], "env": { "DB_KEY": "${DB_KEY}" } },
    "docs": { "type": "http", "url": "https://mcp.example.com/mcp" }
  }
}
```

**What is asked.** A project's server is a program somebody else may have chosen, so
nothing of it starts before you say yes. Your answer holds for what you read: if
its command, its address or its keys change, you are asked again. A no stays a no.
A file of yours that the agent can write without asking, in the project or in the
temporary folder, is trusted for what it said when the session started. What it
says later is asked about.

**When a change is taken.** The files are read again before each message and after
each answer, never in the middle of one. A server you add, change or remove is
followed at the next message, in the same conversation; the others keep running, and
the agent is told in one line what came or went. A Claude or ChatGPT account's CLI
is started again on the same conversation to take the new list. If it left a
command running, that waits for the command to end. A file that is half written or
cannot be read changes nothing, and the conversation says so. Hooks and model
providers, in the same files, are read when the session starts.

**See them, and find what is wrong.** `/mcp` lists the servers and how each is
doing. `/mcp approve NAME`, `/mcp refuse NAME` and `/mcp reconnect NAME` act on one.
A server that does not start says why: its program is not installed, a variable is
missing, its key is refused. To try some without opening a session:

```sh
hangar-harness --mcp-check .mcp.json
```

It really starts them, and prints one line of JSON for each.

On an account it is the account's own agent that starts the servers. When one fails there,
Harness tries it itself to find out why, and the conversation says it as with a key.

**On an account.** In Hangar, Claude Code and Codex do not load the servers of their
own settings: Harness hands them the ones above. Otherwise each agent would start all
of them, with their memory, and use some you never see in Hangar. In a terminal,
they load their own too, unless you pass `--strict-mcp`. Antigravity always reads its
own settings, and gets those of `--mcp-config` besides. The keys you give a server
are not put in the arguments of the CLI, which other programs of your computer can
read. One exception: with Codex, a key written inside an address stays there. Put it
in `headers` instead.

## What it may do without asking

The permission you choose in Hangar decides, for a project or for one conversation:

- **Ask me**: Harness reads the project, and asks before it changes a file or runs a
  command that does more than read, from its start.
- **Accept edits**: it changes the project's files, and asks for the rest.
- **Automatic**: it works by itself, and asks only for what a person should decide:
  sending something out (`git push`, `npm publish`, a deployment), changing the computer
  beyond the project, throwing away work (`git reset --hard`, deleting a folder that no
  build makes again). Claude Code and Codex each use their own reviewer for it. With
  Antigravity, a key or a local model, Harness follows its own rules. It also asks before
  it changes what Git or your agents obey (`.git`, `.claude`, `.hangar`, `git config
  --global`), and before it runs a script it has just written that sends something out.
- **Allow everything**: it asks nothing.

Reading a page asks nothing, unless a key of the project (its `.env` files, the
environment) is in the address: then it asks, in every choice but « Allow everything ».
The same holds for an MCP tool that says it only reads.

**Your keys are asked for.** Reading, listing or searching in a folder of keys (`~/.ssh`,
`~/.gnupg`, `~/.aws`, `~/.kube`, `~/.config/gh` and the like) asks you first, in every choice
but « Allow everything », when it only plans too. The card names the folder. `git push`,
`ssh` or `gpg --sign` use your keys without showing them, and ask nothing more. « Always
allow » opens that folder to that tool, or that very command, and nothing else. The rest of
your files outside the project can still be read without a question. On a ChatGPT account
Codex reads files by itself and this does not hold; [what each agent does](../native/permissions.md).

A change holds at once, in the middle of a conversation too.

**Hangar's own tools** go ahead whatever you chose: the board, the notes, the team, the
deliveries. A team does not stop at each of them. Three still ask, unless you allow
everything, because what they delete does not come back: deleting a task, a note or a
shared link. What spends or publishes keeps the question Hangar itself asks.

**« Always allow »** holds for what the card showed and nothing wider: the same kind of
command (`cargo test`, not all of `cargo`), the files of that folder, that site, that tool.
It opens nothing in a conversation that only plans or reads. It is kept for the project, on
every provider and after a restart, until you take it back:
`/allowed` lists what you allowed, `/allowed remove 2` takes one back, `/allowed clear`
all of them. A question that comes from a rule of yours (`permissions.ask`) stops only once
you answer « Always allow » to that very question.

## Your commands and kits

**A line that starts with `/` acts.** It never goes to the model as words.

- Harness's own: `/compact`, `/context`, `/usage`, `/mcp`, `/allowed`, `/undo`, `/doctor`;
  `/help` lists them. The answer shows in the conversation and the model does not read it.
  `/compact` summarizes on every account; on Antigravity, once its CLI offers it.
- Yours and the project's: what you wrote for Claude Code in `~/.claude/commands` and
  `.claude/commands`, with `$ARGUMENTS`, and your skills by their name. They work on
  every provider.
- A command that belongs to another agent, or that Hangar has a button for, is
  answered by a line that says so.

**The kits of the workspace** work on every provider too: their skills, their commands
(`/kit:command`), their MCP servers and their hooks. Harness has no equivalent for the
agents and output styles of a kit, and leaves out the plugins you installed in Claude Code
yourself: each agent would load all of them.

## Going on with a conversation

« Resume a conversation » says which account each one is from: Claude, ChatGPT, Antigravity
or a key. It opens on that account.

Change provider, even just after a restart, and the next one knows what was said: Harness
reads the conversation again where the first agent recorded it. If it cannot, the
conversation says so, and the next model starts without it.

When a conversation is summarized, by you or by the agent itself, an orchestrator or a
worker is given its role again, on every provider.

## Harness as the reviewer

Choose Hangar Harness as the reviewer and it is the one that reads the deliveries, on the
model chosen for that role. It only reads. What the branch under review declares for an
agent, its settings, hooks and servers, is not loaded, and no MCP server starts. A model of
the Google account is read by Antigravity directly, which does not review on Windows.

From a script, `--untrusted` with `-p` does the same for any folder you do not trust.

## Your rules and hooks on an account

**What you set in Claude Code still holds.** On a Claude account, Harness keeps, from
your `~/.claude/settings.json` and the project's `.claude/settings.local.json`:

- what you forbid (`permissions.deny`) and what you want to be asked (`permissions.ask`),
  with « Allow everything » too;
- your hooks. The same hook written in two files runs once.

Change them, and the next message takes them. The rest of these two files is left out:
the model and the effort are the ones you see in Hangar, and your plugins, your
`permissions.allow` and your variables stay with Claude Code. Each agent would otherwise
load all of them, with their memory. A file that cannot be read is named in the
conversation. The project's own `.claude/settings.json` is read as before.

**The hooks written for Harness run there too.** Those of `hangar-harness.json` and of
your `config.json` run on a Claude or ChatGPT account as they do with a key or a local
model: before and after a tool, on a prompt, for a subagent, when the conversation is
summarized, at the end of a turn. A hook that is also in Claude Code's settings runs
once. When one cannot run on an account, a line at the start of the conversation names
it. Three limits:

- Antigravity runs the hooks of the session, of a prompt and of the end of a turn only.
- What a `pre_compact` hook prints joins the summary you ask for with `/compact`, not
  the one a CLI starts by itself.
- The search for security holes in what the agent writes runs with a key or a local
  model only.

## Which account a conversation uses

For a new conversation with no provider selected, Harness prefers a signed-in
CLI account over API keys in the environment. It checks Claude, ChatGPT
through Codex, then Antigravity. If you give only a recognized model such
as `--model gpt-5.4`, Harness looks for a provider in that family first.
The same preference applies when a subagent requests another model family
without naming a provider.

For example, with Codex signed in to ChatGPT and `OPENAI_API_KEY` set,
`hangar-harness --model gpt-5.4` uses Codex. The Codex process receives
neither `OPENAI_API_KEY` nor `CODEX_API_KEY`. Your shell keeps both.
To use the API deliberately, select **OpenAI API** or run
`hangar-harness --provider openai --model gpt-5.4`.

Without a detected account, Harness tries environment keys, then CLIs
configured for key or platform access, then local Ollama. A key saved
inside Codex is API access. A CLI must be installed and its login visible
to Harness for automatic selection.

Hangar passes a picker selection as `--provider` and `--model`. Both front
ends honor those flags first. With `--resume FILE`, the file supplies the
provider and its last selected model unless overridden. An explicit
`--base-url` keeps automatic selection on HTTP providers. A model refusal
never selects another provider automatically.

The OpenAI API default is [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini).
[GPT-5.4](https://developers.openai.com/api/docs/models/gpt-5.4) is also
offered. Both support streaming Chat Completions and function calls.
[OpenAI’s retirement schedule](https://developers.openai.com/api/docs/deprecations)
lists December 11, 2026 for GPT-5 and GPT-5 mini and January 14, 2027 for GPT-4.1.
Explicit and saved ids stay unchanged until you choose a replacement.
Availability depends on your API project.
