# Careful agents

Tes agents ne peuvent plus fermer le panneau d’un autre au travail, ni supprimer une tâche. Toi, si.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

![Un agent se voit refuser la fermeture d’un panneau dont l’agent travaille, lit pourquoi, et le laisse ouvert](https://hangarai.dev/docs/img/recipes/careful-agents.webp)

[Télécharge le kit](https://hangarai.dev/docs/kits/careful-agents.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

- Il agit dès que le kit est actif.
- **Careful agents · Turn on or off** lève les règles pour un moment.

## Le code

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

[Télécharge le kit](https://hangarai.dev/docs/kits/careful-agents.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

## Comment ça marche

- `hideTool` retire un outil de la liste que reçoit chaque agent, et le refuse si l’un d’eux l’appelle quand même.
- `modifyTool` met une fonction autour d’un outil. `next()` lance le vrai. Lance une erreur, et l’agent lit ton message en réponse.
- La nouvelle description dit la règle avant que l’agent essaie : la plupart du temps, il n’essaie pas.
- Chaque appel rend un objet avec `dispose()`. C’est comme ça que la commande lève les règles.

> **Note.** Ceci guide un agent, ça ne l’enferme pas. Un agent qui a un terminal peut faire beaucoup sans les outils de Hangar.

## Fais-en le tien

- Protège une branche : refuse `pane_send` quand le texte contient `push --force`.
- [Tous les outils](https://hangarai.dev/docs/fr/reference/native.md#tools), avec leurs arguments.
