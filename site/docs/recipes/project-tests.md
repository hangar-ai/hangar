# Project tests

Your agents get one tool, `run_tests`. They read the end of what failed, not thousands of lines, and you see the state in the status bar.

Needs the V4 preview, Hangar 3.4.11 or later.

![An agent calls run_tests, reads the test that failed and says what to fix. The status bar shows Tests failed](https://hangarai.dev/docs/img/recipes/project-tests.webp)

[Download the kit](https://hangarai.dev/docs/kits/project-tests.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

- Ask an agent to run the tests: it calls `run_tests`.
- The button in the status bar runs them too, and stops them.
- It knows `cargo`, `go`, `pytest` and `npm`, from the files of the project.

## The code

`project-tests/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "project-tests",
  "name": "Project tests",
  "description": "Let your agents run the tests and read only what failed.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`project-tests/main.mjs`

```js
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

// A tool has 90 seconds to answer. Longer runs are answered in several calls.
const WAIT = 75_000

export async function activate(hangar) {
  const { cwd } = hangar.workspace
  let run

  function command() {
    if (existsSync(join(cwd, 'Cargo.toml'))) return 'cargo test'
    if (existsSync(join(cwd, 'go.mod'))) return 'go test ./...'
    if (existsSync(join(cwd, 'pyproject.toml'))) return 'python -m pytest -q'
    if (existsSync(join(cwd, 'package.json'))) return 'npm test --silent'
    throw new Error('No Cargo.toml, go.mod, pyproject.toml or package.json in this project')
  }

  const draw = () => {
    const [status, label] = {
      idle: ['neutral', 'Tests'], running: ['running', 'Tests'],
      passed: ['success', 'Tests passed'], failed: ['failure', 'Tests failed']
    }[run?.state ?? 'idle']
    return { type: 'row', spacing: 4, align: 'center', children: [
      { type: 'state', status, label },
      { type: 'button', kind: 'ghost', icon: status === 'running' ? 'stop' : 'play',
        tooltip: status === 'running' ? 'Stop the tests' : 'Run the tests', onPress: 1 }
    ] }
  }

  const view = await hangar.window.createView('state', 'Tests', 'statusBarTrailing', draw(), async () => {
    if (run?.state === 'running') run.child.kill()
    else await start()
  })

  async function start() {
    const line = command()
    const began = Date.now()
    const child = spawn(line, { cwd, shell: true })
    const mine = run = { line, child, state: 'running', output: '', seconds: () => Math.round((Date.now() - began) / 1000) }
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding('utf8')
      stream.on('data', text => { mine.output = (mine.output + text).slice(-20_000) })
    }
    mine.ended = new Promise(done => {
      child.on('error', error => { mine.output += error.message })
      child.on('close', code => {
        const seconds = mine.seconds()
        mine.seconds = () => seconds
        mine.state = code === 0 ? 'passed' : 'failed'
        view.update(draw()).catch(() => {})
        done()
      })
    })
    await view.update(draw())
  }
  hangar.subscriptions.add({ dispose: () => run?.child.kill() })

  await hangar.mcp.registerTool('run_tests', {
    description: 'Run this project’s tests and wait for them. Answers `passed`, `failed` with the end of the output, or `running` after 75 seconds: call it again to keep waiting.'
  }, async () => {
    if (run?.state !== 'running') await start()
    const { ended } = run
    let timer
    await Promise.race([ended, new Promise(done => { timer = setTimeout(done, WAIT) })])
    clearTimeout(timer)
    return {
      state: run.state, command: run.line, seconds: run.seconds(),
      ...(run.state === 'failed' && { output: run.output.slice(-4000) })
    }
  })

  await hangar.commands.register('run', 'Tests · Run', async () => {
    if (run?.state !== 'running') await start()
  })
}
```

[Download the kit](https://hangarai.dev/docs/kits/project-tests.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

## How it works

- A tool has [90 seconds](https://hangarai.dev/docs/reference/limits.md#time) to answer. This one waits 75, then answers `running`, and its description tells the agent to call it again.
- Two agents that ask at the same time wait for the same run.
- Only the last 4,000 characters go to the agent, and only when it failed.
- The process is stopped with the kit, by `hangar.subscriptions`.

## Make it yours

- Give the tool an argument to run one file. [MCP tools](https://hangarai.dev/docs/guides/mcp-tools.md) says how to describe it.
- Refuse `delivery_submit` while the tests fail, with `modifyTool`.
