# Hangar Harness · Recover a conversation after a model refusal

[← Hangar](../../README.md) · [Guide](README.md)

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
