# Give your agents an MCP server

An MCP server gives agents more tools: your issues, a database, a browser. Add it once in Hangar’s settings, and every agent Hangar starts has it, whichever agent it is.

## Add one

Open **Settings › MCP servers**.

![The MCP servers in Hangar’s settings: two that work, one that wants a sign-in](https://hangarai.dev/docs/img/guides/mcp-servers.webp)

1. Press **Add a server** and paste what the server’s page gives. An address, a command, a `claude mcp add` line or its JSON all work.
2. Read what will run, and type the keys it asks for. Choose every project, or only this one.
3. Press **Add and try it**. Hangar starts it once and says « Works · 12 tools », or why it does not work and what to do.

Nothing is started before you press the button.

## When it wants a sign-in

Linear, Notion or Sentry want you to sign in. Press **Sign in** on the server’s row: your browser opens, and every agent then uses that one sign-in. It needs [Node.js](https://nodejs.org) on your computer.

## Who has it, and when

| Agent | Has the server |
| --- | --- |
| Hangar Harness | From its next message |
| Claude Code, Codex, OpenCode | When it restarts. One button on the page restarts those that miss it |
| Antigravity CLI | Never: it only reads its own settings. Hangar Harness on the same account has it |

When an agent cannot take a server, its row says so. An address of the old kind (SSE) works with Claude Code alone.

## The ones Claude Code has already

They are listed below yours. **Give it to every agent** adds one to Hangar’s list.

> **Note.** Your keys stay on your computer, in a file only you can read. Hangar does not change the settings of your agents.
