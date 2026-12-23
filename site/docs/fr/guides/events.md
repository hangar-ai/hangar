# Événements

Hangar dit ce qui vient de changer. Écoute, puis lis ce dont tu as besoin.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

## Écoute

```js
async function count() {
  const { tasks } = await hangar.board.get()
  return tasks.filter(task => task.column === 'doing').length
}
const draw = async () => ({ type: 'text', text: `${await count()} in progress` })

const view = await hangar.window.createView('doing', 'In progress', 'statusBarLeading', await draw())
hangar.on('board.changed', async () => view.update(await draw()))
```

`board.changed`, `memory.changed` et `kits.changed` ne portent rien : ils disent que quelque chose a changé, et tu relis. Les autres portent ce qui s’est passé. [Tous les événements](https://hangarai.dev/docs/fr/reference/events.md).

`on` est la seule méthode qui n’est pas asynchrone. Elle renvoie un objet avec `dispose()`, pour arrêter d’écouter.

## Les agents

`agent.event` dit ce que fait chaque agent du projet, au moment où il le fait. `event.kind` dit ce que c’est.

```js
hangar.on('agent.event', async ({ pane, event }) => {
  if (event.kind !== 'turn' || event.phase !== 'end') return
  const { panes } = await hangar.panes.list()
  const name = panes.find(one => one.id === pane)?.name ?? 'An agent'
  if (event.reason === 'error') await hangar.window.notify(`${name} stopped on an error`).catch(() => {})
})
```

`window.notify` échoue quand la fenêtre de Hangar est fermée, d’où le `catch`. Avant Hangar 3.4.14, il échoue aussi quand la personne est dans un autre programme.

| Pour savoir qu’un agent | Cherche |
| --- | --- |
| Commence ou finit un tour | `kind: 'turn'`, avec `phase` |
| Attend une permission | `kind: 'permission'`, avec `waiting: true` |
| Pose une question à la personne | `kind: 'ask'`, avec `phase: 'start'` |
| A changé un fichier | `kind: 'edit'`, avec `file` |
| Se sert d’un outil | `kind: 'tool'`, avec `tool` et `input` |
| A atteint une limite d’usage | `kind: 'limit'` |

Ce qu’un agent rapporte dépend de l’agent. Ne compte pas sur tous les genres de la part de chacun. [Tous les genres et leurs champs](https://hangarai.dev/docs/fr/reference/events.md#agent.event).

## Entre kits

Un kit peut parler aux autres kits de son projet. Ce qu’il publie leur arrive sous son propre identifiant.

```js
hangar.on(`extension.${hangar.id}.shipped`, data =>
  hangar.window.notify(`${data.version} is out`).catch(() => {}))
await hangar.publish('shipped', { version: '2.4.0' })
```

Personne ne répond à un événement. Pour demander quelque chose à un autre kit, lance [une de ses commandes](https://hangarai.dev/docs/fr/guides/commands.md#take-arguments-give-an-answer).

## Fais peu, ou fais-le une fois

Les agents peuvent envoyer beaucoup d’événements en une seconde. Si chacun redessine ta vue, attends un instant et dessine une fois pour tous.

```js
const seen = new Map()
const draw = () => ({
  type: 'list', items: [...seen].map(([title, count]) => ({ title, sub: `${count} changes` }))
})
const view = await hangar.window.createView('files', 'Files', 'inspector', draw())

let waiting
hangar.on('agent.event', ({ event }) => {
  if (event.kind !== 'edit') return
  seen.set(event.file, (seen.get(event.file) ?? 0) + 1)
  waiting ??= setTimeout(() => {
    waiting = null
    view.update(draw()).catch(() => {})
  }, 200)
})
```

Un kit qui ne suit pas perd des événements plutôt que de ralentir Hangar. Il reçoit alors `events.lost`, avec leur nombre. Relis tout.

```js
const refresh = () => hangar.board.get()
hangar.on('board.changed', refresh)
hangar.on('events.lost', refresh)
```
