# Branch chip

La branche où tu es et le nombre de fichiers changés, toujours sous les yeux dans la barre de titre.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

![La barre de titre avec la branche checkout et son nombre de fichiers changés](https://hangarai.dev/docs/img/recipes/branch-chip.webp)

[Télécharge le kit](https://hangarai.dev/docs/kits/branch-chip.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

- Un clic ouvre Git.

## Le code

`branch-chip/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "branch-chip",
  "name": "Branch chip",
  "description": "The Git branch and its changes, in the title bar.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`branch-chip/main.mjs`

```js
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

export async function activate(hangar) {
  const git = async (...args) =>
    (await run('git', args, { cwd: hangar.workspace.cwd })).stdout.trim()

  async function draw() {
    try {
      const branch = await git('branch', '--show-current') || await git('rev-parse', '--short', 'HEAD')
      const changed = (await git('status', '--porcelain')).split('\n').filter(Boolean).length
      return {
        type: 'button', kind: 'ghost', onPress: 1,
        label: changed ? `${branch} · ${changed} changed` : branch,
        tooltip: 'Open Git'
      }
    } catch {
      return { type: 'text', text: 'No Git here', tone: 'muted' }
    }
  }

  let shown = await draw()
  const view = await hangar.window.createView('branch', 'Branch', 'titleBarTrailing', shown, () =>
    hangar.commands.executeNative('board.open-git'))

  async function refresh() {
    const next = await draw()
    if (JSON.stringify(next) === JSON.stringify(shown)) return
    shown = next
    await view.update(next)
  }

  // An agent just changed a file, or ended its turn.
  hangar.on('agent.event', ({ event }) => {
    if (event.kind === 'edit' || (event.kind === 'turn' && event.phase === 'end')) return refresh()
  })
  // And what you do yourself, in a terminal.
  const timer = setInterval(() => refresh().catch(() => {}), 5000)
  hangar.subscriptions.add({ dispose: () => clearInterval(timer) })
}
```

[Télécharge le kit](https://hangarai.dev/docs/kits/branch-chip.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

## Comment ça marche

- L’emplacement `titleBarTrailing` donne quelques pixels de haut : un bouton suffit.
- Il se redessine quand un agent change un fichier ou finit son tour, et toutes les cinq secondes pour ce que tu fais toi-même.
- Il n’envoie une nouvelle vue que si le texte a changé.
- `executeNative` lance une commande de Hangar, ici **Git**. [Toutes les commandes](https://hangarai.dev/docs/fr/reference/native.md#commands).

## Fais-en le tien

- Montre plutôt le dernier passage de CI, avec `gh run list --limit 1 --json status`.
- Mets-le dans la barre d’état : change l’emplacement pour `statusBarLeading`.
