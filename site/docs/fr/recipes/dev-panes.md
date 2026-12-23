# Dev panes

Un seul raccourci ouvre un terminal pour chaque script que tu lances toujours à la main, et le lance.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

![Trois panneaux de shell ouverts par le kit à côté d’un agent, chacun avec un script du projet](https://hangarai.dev/docs/img/recipes/dev-panes.webp)

[Télécharge le kit](https://hangarai.dev/docs/kits/dev-panes.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

- **Dev panes · Open**, ou `Ctrl+Alt+D` (`Cmd+Option+D` sur macOS), ouvre un panneau pour chacun de `dev`, `start`, `test:watch` et `logs` présents dans `package.json`.
- Appuie encore après en avoir fermé un : seul le panneau manquant revient.
- **Dev panes · Close** les ferme tous.

## Le code

`dev-panes/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "dev-panes",
  "name": "Dev panes",
  "description": "Open the project’s server, tests and logs with one shortcut.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`dev-panes/main.mjs`

```js
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

// The scripts of package.json to open, in this order, when the project has them.
const SCRIPTS = ['dev', 'start', 'test:watch', 'logs']

export async function activate(hangar) {
  const { cwd } = hangar.workspace
  const project = basename(cwd)

  async function scripts() {
    const file = await readFile(join(cwd, 'package.json'), 'utf8').catch(() => {
      throw new Error('No package.json in this project')
    })
    const has = JSON.parse(file).scripts ?? {}
    const found = SCRIPTS.filter(name => has[name])
    if (!found.length) throw new Error(`package.json has none of: ${SCRIPTS.join(', ')}`)
    return found
  }

  function runner() {
    if (existsSync(join(cwd, 'pnpm-lock.yaml'))) return 'pnpm'
    if (existsSync(join(cwd, 'yarn.lock'))) return 'yarn'
    if (existsSync(join(cwd, 'bun.lock')) || existsSync(join(cwd, 'bun.lockb'))) return 'bun'
    return 'npm'
  }

  // A pane's name is unique across Hangar, so it carries the project's.
  const nameOf = script => `${script} ${project}`

  async function open() {
    const wanted = await scripts()
    const { panes } = await hangar.panes.list()
    let near
    for (const script of wanted) {
      const name = nameOf(script)
      if (!panes.some(pane => pane.name === name)) {
        await hangar.panes.create({ name, agent: 'shell', ...(near && { near }) })
        await hangar.panes.send(name, `${runner()} run ${script}`)
      }
      near = name
    }
  }

  async function close() {
    const { panes } = await hangar.panes.list()
    const ours = new Set(SCRIPTS.map(nameOf))
    for (const pane of panes.filter(pane => ours.has(pane.name))) await hangar.panes.close(pane.id)
  }

  await hangar.commands.register('open', 'Dev panes · Open', open, { shortcut: 'secondary-alt-d' })
  await hangar.commands.register('close', 'Dev panes · Close', close)
}
```

[Télécharge le kit](https://hangarai.dev/docs/kits/dev-panes.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

## Comment ça marche

- `hangar.workspace.cwd` est le dossier du projet. Le kit lit ses fichiers avec Node.js, comme n’importe quel programme.
- Une erreur lancée par une commande est montrée à la personne : écris-la pour elle.
- `near` met chaque nouveau panneau à côté du précédent.
- Le nom d’un panneau est unique dans tout Hangar. Le kit y met le nom du projet, pour que deux projets puissent avoir leur panneau `dev`.

## Fais-en le tien

- Change `SCRIPTS`.
- Ouvre aussi un agent : `hangar.panes.create({ name: 'Reviewer', agent: 'claude' })`.
