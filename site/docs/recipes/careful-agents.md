# Careful agents

Your agents can no longer close the pane of another one at work, nor delete a task. You still can.

Needs the V4 preview, Hangar 3.4.11 or later.

![An agent is refused when it tries to close a pane whose agent is at work, reads why, and leaves it open](https://hangarai.dev/docs/img/recipes/careful-agents.webp)

[Download the kit](https://hangarai.dev/docs/kits/careful-agents.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

- It is on as soon as the kit is.
- **Careful agents · Turn on or off** lifts the rules for a while.

## The code

`careful-agents/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "careful-agents",
  "name": "Careful agents",
  "description": "Keep an agent from closing a pane at work or deleting a task.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`careful-agents/main.mjs`

```js
export async function activate(hangar) {
  let rules = []

  async function on() {
    rules = [
      // Agents can still move a task to Done. Only a person removes it.
      await hangar.mcp.hideTool('board_delete_task'),

      await hangar.mcp.modifyTool('pane_close', {
        description: 'Close a pane: its terminal and what runs in it are killed. Refused while the agent in it is at work.'
      }, async (args, next) => {
        const { panes } = await hangar.panes.list()
        const pane = panes.find(pane => pane.name === args.pane || pane.id === args.pane)
        if (pane?.activity === 'working') {
          throw new Error(`${pane.name} is at work. Wait for the end of its turn, or ask the person.`)
        }
        return next()
      })
    ]
  }

  async function toggle() {
    if (rules.length) {
      const old = rules
      rules = []
      for (const rule of old) await rule.dispose()
      await hangar.window.notify('Agents can close any pane and delete tasks')
    } else {
      await on()
      await hangar.window.notify('Agents are careful again')
    }
  }

  await on()
  await hangar.commands.register('toggle', 'Careful agents · Turn on or off', toggle)
}
```

[Download the kit](https://hangarai.dev/docs/kits/careful-agents.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

## How it works

- `hideTool` takes a tool away from the list every agent gets, and refuses it if one calls it anyway.
- `modifyTool` puts a function around a tool. `next()` runs the real one. Throw, and the agent reads your message as the answer.
- The new description says the rule before the agent tries: most of the time, it does not try.
- Each call gives something to `dispose()`. That is how the command turns the rules off.

> **Note.** This guides an agent, it does not lock it up. An agent with a terminal can do much without Hangar’s tools.

## Make it yours

- Keep a branch safe: refuse `pane_send` when the text holds `push --force`.
- [All the tools](https://hangarai.dev/docs/reference/native.md#tools), with their arguments.
