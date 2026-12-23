# Panneaux, tableau et mémoire

Ce qu’une personne fait dans Hangar, un kit peut le faire aussi. Il travaille toujours sur son projet, à l’écran ou non.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

## Panneaux

Un panneau est un terminal : un shell, ou un agent dedans.

```js
await hangar.commands.register('server', 'Dev · Open the server', async () => {
  const { panes } = await hangar.panes.list()
  if (panes.some(pane => pane.name === 'server')) return
  const { pane } = await hangar.panes.create({ name: 'server', agent: 'shell' })
  await hangar.panes.send(pane.id, 'npm run dev')
})
```

Les méthodes prennent un panneau par son nom ou son identifiant. Un nom est unique dans tout Hangar, pas seulement dans ton projet : vérifie avant d’en créer un, et garde l’identifiant.

### Parle à un agent

```js
await hangar.commands.register('review', 'Agents · Ask for a review', async () => {
  const { pane } = await hangar.panes.create({
    agent: 'codex', prompt: 'Review the changes on this branch. List only real bugs.'
  })
  await hangar.window.notify(`${pane.name} is reading`)
})
```

`prompt` est le premier message d’un agent. Les suivants passent par `panes.send`. Ils arrivent à l’agent à sa prochaine étape, même au milieu d’un tour, marqués comme n’étant pas tapés par la personne.

`panes.list` dit ce que fait chaque agent, dans `activity` :

| `activity` | L’agent |
| --- | --- |
| `working` | est au milieu d’un tour |
| `waiting` | attend la personne, pour une permission ou une réponse |
| `yours` | a fini son tour, et la personne n’a pas encore regardé |
| `idle` | n’a rien à faire |
| `null` | est un shell, ou Hangar ne peut pas savoir |

### Lis un terminal

```js
const { text } = await hangar.panes.read('Shell', { lines: 20 })
const address = text.match(/http:\/\/localhost:\d+/)?.[0]
if (address) await hangar.window.notify(`The server is at ${address}`)
```

Tu reçois les dernières lignes du terminal en texte simple, 60 si tu ne dis rien. Pour savoir quand un agent a fini, [écoute ses événements](https://hangarai.dev/docs/fr/guides/events.md#agents) plutôt que de relire son terminal en boucle.

## Tableau

Le tableau est celui du projet. La personne, les agents et tous les kits le partagent.

```js
const task = await hangar.board.create({
  title: 'Renew the certificate',
  description: 'It ends on the 30th.',
  labels: ['ops'],
  priority: 3
})
await hangar.board.comment(task.id, 'The new one is ordered.')
await hangar.board.update(task.id, { column: 'doing', assignee: 'Ada' })
```

`assignee` est un nom : celui du panneau, quand un agent a pris la tâche. Une tâche passe par `todo`, `doing`, `review` et `done`, et perd son `assignee` quand elle revient à `todo`. Une `priority` plus haute est plus urgente.

`update` remplace les listes que tu donnes, comme `labels`. Pour ajouter une étiquette, donne les anciennes avec.

```js
const { tasks } = await hangar.board.get()
for (const task of tasks.filter(task => task.column === 'review' && !task.labels.includes('to-read'))) {
  await hangar.board.update(task.id, { labels: [...task.labels, 'to-read'] })
}
```

## Mémoire

La mémoire garde des faits courts que les agents cherchent au début de leur travail. Écris ce qui reste vrai longtemps, et rarement.

```js
const facts = await hangar.memory.list()
if (!facts.some(fact => fact.title === 'How to release')) {
  await hangar.memory.write({
    title: 'How to release',
    content: 'Run npm run release on main. It asks for the version and pushes the tag.',
    tags: ['release']
  })
}
```

`scope: 'global'` partage un fait avec tous les projets de la personne. En général, laisse-le de côté.

## L’état de ton kit

La mémoire est faite pour des faits, pas pour les réglages de ton kit. Garde-les dans un fichier sous `~/.hangar/kit-data/<kit id>`, un par projet. Une mise à jour ne touche jamais à ce dossier, mais elle peut remplacer celui où se trouve le kit.

```js
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

export async function activate(hangar) {
  const folder = join(homedir(), '.hangar', 'kit-data', hangar.id)
  const file = join(folder, `${hangar.workspace.id}.json`)
  const state = await readFile(file, 'utf8').then(JSON.parse).catch(() => ({ quiet: false }))

  await hangar.commands.register('quiet', 'Alerts · On or off', async () => {
    state.quiet = !state.quiet
    await mkdir(folder, { recursive: true })
    await writeFile(file, JSON.stringify(state))
    await hangar.window.notify(state.quiet ? 'Alerts are off' : 'Alerts are on')
  })
}
```

## Tout le reste

`hangar.control` lance [n’importe quelle opération](https://hangarai.dev/docs/fr/reference/operations.md) qu’un agent a comme outil : montrer un fichier à côté des terminaux, un modèle 3D, une image.

```js
import { join } from 'node:path'

export async function activate(hangar) {
  await hangar.commands.register('report', 'Report · Show', () =>
    hangar.control('preview_show', { path: join(hangar.workspace.cwd, 'report.html') }))
}
```
