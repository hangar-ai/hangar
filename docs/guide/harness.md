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
| What `--mcp-config` or `HANGAR_HARNESS_MCP_CONFIG` gives | Whoever starts Harness | No |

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

**On an account.** In Hangar, Claude Code and Codex do not load the servers of their
own settings: Harness hands them the ones above. Otherwise each agent would start all
of them, with their memory, and use some you never see in Hangar. In a terminal,
they load their own too, unless you pass `--strict-mcp`. Antigravity always reads its
own settings, and gets those of `--mcp-config` besides. The keys you give a server
are not put in the arguments of the CLI, which other programs of your computer can
read. One exception: with Codex, a key written inside an address stays there. Put it
in `headers` instead.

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
