# Activity

Ce que chacun de tes agents vient de faire, dans un tableau en bas de la fenêtre. Un clic ne garde que ce qui t’attend.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

![Un tableau d’heures, d’agents et d’actions en bas de la fenêtre, avec une ligne orange là où un agent demande une permission](https://hangarai.dev/docs/img/recipes/activity.webp)

[Télécharge le kit](https://hangarai.dev/docs/kits/activity.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

- **Activity · Show** l’ouvre.
- **Asked you** garde les questions et les permissions.

## Le code

`activity/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "activity",
  "name": "Activity",
  "description": "What every agent of the project just did, in one table.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`activity/main.mjs`

```js
import { basename } from 'node:path'

const KEEP = 200

/** An agent's event as a sentence and a tone, or nothing when it is a detail. */
function say(event) {
  switch (event.kind) {
    case 'turn':
      if (event.phase === 'start') return ['Started a turn', 'default']
      if (event.reason === 'error') return [event.error || 'Its turn failed', 'danger']
      return [event.reason === 'aborted' ? 'Was stopped' : 'Finished its turn', 'ok']
    case 'edit': return [`Changed ${basename(event.file)}`, 'default']
    case 'permission': return event.waiting ? [`Asks to use ${event.tool ?? 'a tool'}`, 'warn'] : null
    case 'ask': return event.phase === 'start' ? ['Asks you a question', 'warn'] : null
    case 'limit': return [event.message ?? 'Reached a usage limit', 'danger']
    default: return null
  }
}

export async function activate(hangar) {
  const rows = []
  let asked = false
  let names = new Map()

  const cell = (text, extra) => ({ content: { type: 'text', text, wrap: 'truncate', ...extra } })
  const draw = () => {
    const shown = rows.filter(row => !asked || row.tone === 'warn')
    return {
      type: 'column', spacing: 8, padding: 8, height: 'fill', children: [
        { type: 'row', spacing: 6, children: [
          { type: 'filter', label: 'Everything', count: String(rows.length), pressed: !asked, onPress: 1 },
          { type: 'filter', label: 'Asked you', count: String(rows.filter(row => row.tone === 'warn').length),
            pressed: asked, onPress: 2 }
        ] },
        shown.length ? {
          type: 'table', id: 'events', height: 'fill',
          columns: [
            { title: 'Time', width: { px: 72 } },
            { title: 'Agent', width: { px: 140 } },
            { title: 'What', width: 'fill' }
          ],
          rows: shown.map(row => ({
            cells: [cell(row.time, { tone: 'muted', numeric: true }), cell(row.agent), cell(row.text, { tone: row.tone })]
          }))
        } : { type: 'empty', title: 'Nothing yet', text: 'What your agents do shows here.' }
      ]
    }
  }

  const view = await hangar.window.createView('events', 'Activity', 'bottomDock', draw(), async ({ handler }) => {
    asked = handler === 2
    await view.update(draw())
  })

  // Agents can say many things in a second. Draw once for all of them.
  let waiting
  const redraw = () => {
    waiting ??= setTimeout(() => {
      waiting = undefined
      view.update(draw()).catch(() => {})
    }, 200)
  }
  hangar.subscriptions.add({ dispose: () => clearTimeout(waiting) })

  hangar.on('agent.event', async ({ pane, event }) => {
    const said = say(event)
    if (!said) return
    const time = new Date().toTimeString().slice(0, 8)
    if (!names.has(pane)) {
      const { panes } = await hangar.panes.list()
      names = new Map(panes.map(({ id, name }) => [id, name]))
    }
    rows.unshift({ time, agent: names.get(pane) ?? 'A closed pane', text: said[0], tone: said[1] })
    rows.length = Math.min(rows.length, KEEP)
    redraw()
  })

  await hangar.commands.register('show', 'Activity · Show', () => view.show())
}
```

[Télécharge le kit](https://hangarai.dev/docs/kits/activity.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

## Comment ça marche

- [`agent.event`](https://hangarai.dev/docs/fr/reference/events.md#agent.event) donne ce que fait un agent, au moment où il le fait. `say` garde les quelques sortes qui comptent pour une personne.
- Un agent peut faire beaucoup de choses en une seconde. `redraw` attend 200 ms et dessine une fois pour toutes.
- La liste s’arrête à 200 lignes, pour que le kit ne grossisse pas toute la journée.
- `event.file` est un chemin complet. `pane` est un identifiant : `panes.list` donne le nom qui va avec.

## Fais-en le tien

- Envoie-toi une notification quand un agent demande : `hangar.window.notify`.
- Écris chaque ligne dans un fichier, et lis ta journée le soir.
