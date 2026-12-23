# Project tests

Tes agents reçoivent un outil, `run_tests`. Ils lisent la fin de ce qui a échoué, pas des milliers de lignes, et tu vois l’état dans la barre d’état.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

![Un agent appelle run_tests, lit le test qui a échoué et dit quoi corriger. La barre d’état montre Tests failed](https://hangarai.dev/docs/img/recipes/project-tests.webp)

[Télécharge le kit](https://hangarai.dev/docs/kits/project-tests.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

- Demande à un agent de lancer les tests : il appelle `run_tests`.
- Le bouton de la barre d’état les lance aussi, et les arrête.
- Il connaît `cargo`, `go`, `pytest` et `npm`, d’après les fichiers du projet.

## Le code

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

[Télécharge le kit](https://hangarai.dev/docs/kits/project-tests.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

## Comment ça marche

- Un outil a [90 secondes](https://hangarai.dev/docs/fr/reference/limits.md#time) pour répondre. Celui-ci en attend 75, puis répond `running`, et sa description dit à l’agent de l’appeler encore.
- Deux agents qui demandent en même temps attendent le même passage.
- Seuls les 4 000 derniers caractères vont à l’agent, et seulement en cas d’échec.
- Le processus s’arrête avec le kit, grâce à `hangar.subscriptions`.

## Fais-en le tien

- Donne un argument à l’outil pour lancer un seul fichier. [Outils MCP](https://hangarai.dev/docs/fr/guides/mcp-tools.md) dit comment le décrire.
- Refuse `delivery_submit` tant que les tests échouent, avec `modifyTool`.
