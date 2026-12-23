# Skills, hooks and MCP servers

You write one plugin, in Claude Code’s own format. Hangar gives each agent the parts it can take.

## A plugin in a kit

```text
review-kit/
├── hangar-kit.json
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   └── review/
│       └── SKILL.md
├── hooks/
│   └── hooks.json
└── .mcp.json
```

`hangar-kit.json`

```json
{
  "schema": 1,
  "id": "review-kit",
  "name": "Review kit",
  "description": "How this team reviews a change.",
  "version": "1.0.0",
  "agents": ["claude", "codex", "opencode", "antigravity"]
}
```

`.claude-plugin/plugin.json`

```json
{ "name": "review-kit", "version": "1.0.0", "description": "How this team reviews a change." }
```

`skills/review/SKILL.md`

```text
---
name: review
description: Review a change the way this team does. Use it before you say a change is ready.
---

Read the whole diff first. List only what is wrong, with the file and the line.
Run the tests. Say what you did not check.
```

Hangar finds the plugin when `.claude-plugin/` is at the root of the kit. If it is elsewhere, name its folder in [`plugin`](https://hangarai.dev/docs/reference/manifest.md#fields).

`agents` says who the plugin is for. **Without it, only Claude Code gets it.**

## What each agent gets

|  | Claude Code | Codex | OpenCode | Antigravity |
| --- | --- | --- | --- | --- |
| MCP servers | yes | yes | yes | after **Add to Antigravity** |
| Skills | yes | after **Add to Codex** | yes | after **Add to Antigravity** |
| Hooks | yes | after **Add to Codex** | no | after **Add to Antigravity** |
| Slash commands | yes | no | yes | as skills, once added |
| Agents | yes | no | yes | once added |
| Output styles | yes | no | no | no |

“Yes” means at each launch, in the projects where the kit is enabled, with nothing installed anywhere. Restart the panes that were open.

**Add to Codex** and **Add to Antigravity** are buttons in the kit’s activation. Those two agents load skills and hooks only from their own configuration, so Hangar builds a plugin from your kit and installs it with the agent’s own command. From then on it reaches **every session of that agent on the computer**, not only the projects of the kit. The person reads what is added first.

The kit’s page in Hangar lists, for each agent, what loads and what is left out, with the reason.

## MCP servers

`.mcp.json`

```json
{
  "mcpServers": {
    "tickets": {
      "command": "node",
      "args": ["${CLAUDE_PLUGIN_ROOT}/server/index.mjs"]
    }
  }
}
```

`${CLAUDE_PLUGIN_ROOT}` is the plugin’s folder. Every agent understands it. Any other `${…}` keeps the server out of OpenCode, Codex and Antigravity, unless it passes a variable on as it is, as `"TOKEN": "${TOKEN}"`.

The name of a tool depends on the agent:

| Agent | A tool `search` of the server `tickets` |
| --- | --- |
| Claude Code | `mcp__plugin_review-kit_tickets__search` |
| Codex, OpenCode, Antigravity | the server is `review-kit_tickets` |

Only Claude Code takes a server over SSE or WebSocket. Use standard input and output, or HTTP, for all of them.

> **Note.** A tool that acts on Hangar itself, or that needs the project’s board, is simpler as a [tool of an extension](https://hangarai.dev/docs/guides/mcp-tools.md): there is no server to write.

## Hooks

`hooks/hooks.json`

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/format.mjs\"" }]
      }
    ]
  }
}
```

A hook is a command the agent runs by itself. The person sees its whole line before they enable the kit.

- **Claude Code** takes them all. The command gets JSON on standard input, with `tool_name`, `tool_input` and `cwd`. A `PreToolUse` hook can refuse what the agent is about to do: it exits with code 2, and the agent reads what it wrote on standard error.
- **Codex** takes hooks of kind `command`, on the events it knows, when the matcher selects a tool it has: `Bash`, `Write`, `Edit`, `Agent` or an MCP tool. The person then trusts them in Codex, with `/hooks`.
- **Antigravity** takes `PreToolUse`, `PostToolUse`, `Stop` and `SessionStart`. What the hook receives and may answer are Antigravity’s.
- **OpenCode** takes none.

A hook can keep files in `$HANGAR_KITS_DATA/<kit id>`, a folder Hangar makes for your kit and that updates leave alone.

## Open a tab from a hook

A hook runs in the pane, where Hangar leaves an address and a token. This one opens the kit’s tab after a `git push`.

`hooks/open-ci.mjs`

```js
// Whatever goes wrong here is no reason to bother the agent.
process.on('uncaughtException', () => process.exit(0))
const { HANGAR_API_URL: url, HANGAR_API_TOKEN: token, HANGAR_PANE_ID: pane } = process.env

let input = ''
for await (const chunk of process.stdin) input += chunk
const command = JSON.parse(input).tool_input?.command ?? ''

if (url && token && pane && /\bgit push\b/.test(command)) {
  await fetch(`${url}/api/kit/tab/open?pane=${encodeURIComponent(pane)}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ kit: 'review-kit', tab: 'ci', reveal: true }),
    signal: AbortSignal.timeout(2000)
  }).catch(() => {})
}
```

The body is what [`kit_tab_open`](https://hangarai.dev/docs/reference/native.md#show-something) takes. Give it two seconds, say nothing, and always end with 0: Hangar can be closed, or the kit disabled.

## Setup steps

A kit that needs something installed says so in its manifest.

```json
{
  "setup": [
    {
      "id": "server",
      "title": "Install what the server needs",
      "run": {
        "windows": "npm install --prefix server",
        "macos": "npm install --prefix server",
        "linux": "npm install --prefix server"
      }
    }
  ]
}
```

Hangar never runs a step by itself. It shows the command as it is, and runs it in a visible pane when the person clicks. It asks again when the command, or a file of the kit it names, changes.
