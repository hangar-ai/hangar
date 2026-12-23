# Tools for your agents

Every agent in Hangar talks to the same MCP server. An extension adds tools to it, wraps the ones it has, and hides those you do not want.

Needs the V4 preview, Hangar 3.4.11 or later.

## Add a tool

```js
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function activate(hangar) {
  await hangar.mcp.registerTool('project_scripts', {
    description: 'List the scripts of this project’s package.json. Call it before you guess a command.',
    inputSchema: {
      type: 'object',
      properties: {
        search: { type: 'string', description: 'Only the scripts whose name holds this text' }
      }
    }
  }, async args => {
    const file = await readFile(join(hangar.workspace.cwd, 'package.json'), 'utf8')
    const { scripts = {} } = JSON.parse(file)
    return Object.fromEntries(
      Object.entries(scripts).filter(([name]) => !args.search || name.includes(args.search)))
  })
}
```

- **The description is all the agent knows.** Say what the tool gives and when to call it.
- `inputSchema` is a JSON Schema of an object. Leave it out when the tool takes nothing.
- What the function returns is sent as JSON. What it throws is sent as an error, which the agent reads: write it so that it can act on it.
- The second argument of the function is the caller: `caller.pane` is the ID of its pane.

The tool is there for the agents of this project only, whatever they run: Claude Code, Codex, OpenCode or Antigravity. Claude Code shows it as `mcp__hangar__project_scripts`.

> **Note.** A tool has 90 seconds to answer. For longer work, start it, answer that it is running, and let the agent call again. The [Project tests](https://hangarai.dev/docs/recipes/project-tests.md) recipe does that.

## Wrap a native tool

`modifyTool` puts your function between the agent and [one of Hangar’s tools](https://hangarai.dev/docs/reference/native.md#tools). `next` runs the original.

```js
await hangar.mcp.modifyTool('board_create_task', {
  description: 'Add a task to the board. Start its title with a verb.'
}, async (args, next) => {
  const { tasks } = await hangar.board.get()
  const same = tasks.find(task => task.column !== 'done' && task.title === args.title)
  if (same) throw new Error(`This task is on the board already: ${same.id}`)
  return next({ ...args, labels: [...(args.labels ?? []), 'by-agent'] })
})
```

- Call `next()` with no argument to pass on what the agent sent, or give it other arguments.
- `next` runs once at most. A second call throws.
- Do not call it, and the original never runs. Throw to say why.
- You can change what it returns: `const answer = await next()`, then return something else.

A kit wraps Hangar’s tools, not the agent’s own: a command an agent runs in its own shell does not pass here. A [hook](https://hangarai.dev/docs/guides/agents.md#hooks) can stop that one.

Leave the function out to change only the words the agent reads. Yours replace the original, which `mcp.listTools()` gives.

```js
await hangar.mcp.modifyTool('memory_write', {
  description: 'Keep a decision about this project, in one sentence, with its reason.'
})
```

## Hide a native tool

```js
await hangar.mcp.hideTool('board_delete_task')
```

The agents of this project no longer see it, and a call to it is refused. The person keeps the button.

## Two kits, one tool

In a project, a tool belongs to one kit: the first to add, wrap or hide it. The second is refused, and the error names the first.

## When agents see it

Hangar tells the agents that the list changed. Some read the list once, when they start: restart their pane, or reconnect the MCP server from the agent.

An agent that starts with the project may ask for the tools before your kit is ready. Hangar waits for it, three seconds at most. Register your tools first, then do what is slow.
