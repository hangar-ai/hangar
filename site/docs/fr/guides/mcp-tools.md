# Des outils pour tes agents

Tous les agents de Hangar parlent au même serveur MCP. Une extension lui ajoute des outils, enveloppe ceux qu’il a et cache ceux dont tu ne veux pas.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

## Ajoute un outil

```js
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function activate(hangar) {
  await hangar.mcp.registerTool('project_scripts', {
    description: 'List the scripts of this project’s package.json. Call it before you guess a command.',
    inputSchema: {
      type: 'object',
      properties: {
        search: { type: 'string', description: 'Only the scripts whose name holds this text' }
      }
    }
  }, async args => {
    const file = await readFile(join(hangar.workspace.cwd, 'package.json'), 'utf8')
    const { scripts = {} } = JSON.parse(file)
    return Object.fromEntries(
      Object.entries(scripts).filter(([name]) => !args.search || name.includes(args.search)))
  })
}
```

- **La description est tout ce que l’agent sait.** Dis ce que l’outil donne et quand l’appeler.
- `inputSchema` est un JSON Schema d’objet. Laisse-le de côté quand l’outil ne prend rien.
- Ce que la fonction renvoie part en JSON. Ce qu’elle lève part comme une erreur, que l’agent lit : écris-la pour qu’il sache quoi faire.
- Le second argument de la fonction est l’appelant : `caller.pane` est l’identifiant de son panneau.

L’outil n’est là que pour les agents de ce projet, quels qu’ils soient : Claude Code, Codex, OpenCode ou Antigravity. Claude Code l’affiche comme `mcp__hangar__project_scripts`.

> **Note.** Un outil a 90 secondes pour répondre. Pour un travail plus long, lance-le, réponds qu’il est en cours, et laisse l’agent rappeler. La recette [Tests du projet](https://hangarai.dev/docs/fr/recipes/project-tests.md) fait ça.

## Enveloppe un outil natif

`modifyTool` met ta fonction entre l’agent et [un des outils de Hangar](https://hangarai.dev/docs/fr/reference/native.md#tools). `next` lance l’original.

```js
await hangar.mcp.modifyTool('board_create_task', {
  description: 'Add a task to the board. Start its title with a verb.'
}, async (args, next) => {
  const { tasks } = await hangar.board.get()
  const same = tasks.find(task => task.column !== 'done' && task.title === args.title)
  if (same) throw new Error(`This task is on the board already: ${same.id}`)
  return next({ ...args, labels: [...(args.labels ?? []), 'by-agent'] })
})
```

- Appelle `next()` sans argument pour transmettre ce que l’agent a envoyé, ou donne-lui d’autres arguments.
- `next` ne s’appelle qu’une fois. Un second appel lève une erreur.
- Ne l’appelle pas, et l’original ne tourne jamais. Lève une erreur pour dire pourquoi.
- Tu peux changer ce qu’il renvoie : `const answer = await next()`, puis renvoie autre chose.

Un kit enveloppe les outils de Hangar, pas ceux de l’agent : une commande qu’un agent lance dans son propre shell ne passe pas ici. Un [hook](https://hangarai.dev/docs/fr/guides/agents.md#hooks) peut l’arrêter.

Laisse la fonction de côté pour ne changer que les mots que l’agent lit. Les tiens remplacent l’original, que donne `mcp.listTools()`.

```js
await hangar.mcp.modifyTool('memory_write', {
  description: 'Keep a decision about this project, in one sentence, with its reason.'
})
```

## Cache un outil natif

```js
await hangar.mcp.hideTool('board_delete_task')
```

Les agents de ce projet ne le voient plus, et un appel est refusé. La personne garde le bouton.

## Deux kits, un outil

Dans un projet, un outil appartient à un seul kit : le premier qui l’ajoute, l’enveloppe ou le cache. Le second est refusé, et l’erreur nomme le premier.

## Quand les agents le voient

Hangar prévient les agents que la liste a changé. Certains la lisent une seule fois, à leur démarrage : redémarre leur panneau, ou reconnecte le serveur MCP depuis l’agent.

Un agent qui démarre avec le projet peut demander les outils avant que ton kit soit prêt. Hangar l’attend, trois secondes au plus. Déclare d’abord tes outils, puis fais ce qui est lent.
