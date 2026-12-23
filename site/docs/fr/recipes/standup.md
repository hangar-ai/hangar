# Standup

Ce qui est en attente, en cours, à relire et fini depuis hier. Tu le vois dans l’inspecteur, et tes agents peuvent le demander.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

![Le panneau Standup : une tâche en attente avec sa raison, les tâches en cours avec qui les tient, et ce qui est fini depuis hier](https://hangarai.dev/docs/img/recipes/standup.webp)

[Télécharge le kit](https://hangarai.dev/docs/kits/standup.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

- **Standup · Show** dans la palette, ou `Ctrl+Alt+S` (`Cmd+Option+S` sur macOS), l’ouvre.
- Demande à un agent « qu’est-ce qui s’est passé depuis hier ? » : il appelle l’outil `standup`.

## Le code

`standup/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "standup",
  "name": "Standup",
  "description": "What is in progress, on hold and done since yesterday.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`standup/main.mjs`

```js
const DAY = 24 * 60 * 60 * 1000

export async function activate(hangar) {
  async function read() {
    const { tasks } = await hangar.board.get()
    return {
      doing: tasks.filter(task => task.column === 'doing'),
      hold: tasks.filter(task => task.blocked),
      review: tasks.filter(task => task.column === 'review'),
      done: tasks.filter(task => task.column === 'done' && Date.now() - task.updated_at < DAY)
    }
  }

  const row = (task, status, label, sub) => ({
    lead: { type: 'glyph', status, label },
    title: task.title,
    ...(sub && { sub }),
    ...(status === 'running' && task.progress && {
      end: { type: 'text', text: `${task.progress.percent}%`, tone: 'muted', numeric: true }
    })
  })
  const section = (title, items) => items.length
    ? [{ type: 'section', title, count: String(items.length), children: [{ type: 'list', items }] }]
    : []

  async function draw() {
    const { doing, hold, review, done } = await read()
    const sections = [
      ...section('On hold', hold.map(task => row(task, 'waiting', 'On hold', task.blocked.reason))),
      ...section('In progress', doing.map(task => row(task, 'running', 'In progress',
        [task.assignee, task.progress?.note].filter(Boolean).join(' · ')))),
      ...section('To review', review.map(task => row(task, 'neutral', 'To review', task.assignee))),
      ...section('Done since yesterday', done.map(task => row(task, 'success', 'Done', task.assignee)))
    ]
    return {
      type: 'page', children: [
        { type: 'header', title: 'Standup', actions: [
          { type: 'button', label: 'Open the board', kind: 'ghost', onPress: 1 }
        ] },
        ...(sections.length ? sections : [
          { type: 'empty', title: 'A quiet day', text: 'Nothing in progress, and nothing done since yesterday.' }
        ])
      ]
    }
  }

  const view = await hangar.window.createView('today', 'Standup', 'inspector', await draw(), async () => {
    await hangar.commands.executeNative('board.open')
  })
  hangar.on('board.changed', async () => view.update(await draw()))
  // "Since yesterday" moves on even when the board does not.
  const timer = setInterval(async () => view.update(await draw()).catch(() => {}), 10 * 60 * 1000)
  hangar.subscriptions.add({ dispose: () => clearInterval(timer) })

  await hangar.commands.register('show', 'Standup · Show', () => view.show(), { shortcut: 'secondary-alt-s' })

  const brief = task => ({ title: task.title, who: task.assignee, why: task.blocked?.reason })
  await hangar.mcp.registerTool('standup', {
    description: 'What is on hold, in progress, to review and done since yesterday in this project.'
  }, async () => Object.fromEntries(
    Object.entries(await read()).map(([name, tasks]) => [name, tasks.map(brief)])
  ))
}
```

[Télécharge le kit](https://hangarai.dev/docs/kits/standup.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

## Comment ça marche

- `read` trie les tâches une seule fois. La vue et l’outil s’en servent tous les deux, donc ils sont toujours d’accord.
- `draw` donne la vue entière à chaque fois. Hangar trouve ce qui a changé à l’écran.
- `board.changed` dit que quelque chose a bougé, pas quoi : le kit relit le tableau.
- L’outil répond un petit objet, pas des tâches entières. Un agent paie chaque mot qu’il lit.

## Fais-en le tien

- Change `DAY` pour regarder la semaine passée.
- Ajoute un bouton qui ouvre un panneau sur une tâche : voir [Panneaux, tableau et mémoire](https://hangarai.dev/docs/fr/guides/panes-board-memory.md).
