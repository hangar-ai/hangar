# Fais-le écrire par un agent

Donne une adresse à ton agent de code et dis ce que tu veux. Un seul fichier contient tout ce qu’il lui faut.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

## Demande un kit

```text
Download https://hangarai.dev/docs/llms-full.txt and read all of it, then write a Hangar kit in ./my-kit that shows the tasks on hold in the status bar and lists them when I click.
```

« Download » compte : le lecteur web de beaucoup d’agents coupe une longue page, ou ne leur en donne qu’un résumé.

Donne ensuite le dossier à Hangar : **Réglages › Kits**, **Ajouter depuis un dossier**, puis **Faire confiance et activer**. Lis le code avant : [une extension a tous tes droits](https://hangarai.dev/docs/fr/guides/trust.md).

Si quelque chose ne marche pas, dis à l’agent ce que tu vois. La carte du kit, dans **Réglages › Kits**, dit pourquoi un kit n’a pas démarré.

## Ce qu’un agent peut lire

| Adresse | Ce qu’elle contient |
| --- | --- |
| [`/docs/llms-full.txt`](https://hangarai.dev/docs/llms-full.txt) | Tout : les règles, les types, des kits complets, les guides et la référence, en anglais. Environ 57 000 tokens. |
| [`/docs/llms.txt`](https://hangarai.dev/docs/llms.txt) | La liste des pages, une ligne chacune, pour un agent qui choisit ce qu’il lit. |
| [`/docs/hangar.d.ts`](https://hangarai.dev/docs/hangar.d.ts) | Les types de l’API. |
| L’adresse d’une page avec `.md` | Cette page, comme `/docs/fr/guides/views.md`. |

**LLM**, en haut de chaque page, montre la page telle qu’un agent la reçoit, avec des boutons pour la copier. Ton choix reste d’une page à l’autre.

Le nombre de tokens est proche, pas exact : chaque modèle compte à sa façon.

## Les règles

Ce qu’un agent doit savoir avant d’écrire. Elles ouvrent `llms-full.txt`, et servent tout autant à une personne.

### Les fichiers

- Un kit est un dossier avec `hangar-kit.json` et le fichier que nomme son `extension.main`. Il ne lui faut ni `package.json`, ni compilation, ni installation.
- N’importe que ce qui vient avec Node.js. Un paquet doit être dans le dossier du kit : Hangar n’installe rien.
- `main` est un module ES, `.mjs`, qui exporte `activate(hangar)`. Chaque méthode de `hangar` rend une promesse : attends-la avec `await`. Seul `hangar.on` n’en rend pas.

`hangar-kit.json`

```json
{
  "schema": 3,
  "id": "on-hold",
  "name": "On hold",
  "version": "1.0.0",
  "description": "Shows the tasks on hold in the status bar, and lists them.",
  "hangar": ">=3.4.11",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`main.mjs`

```js
export async function activate(hangar) {
  // 1. What it shows, read from Hangar each time.
  let held = []
  async function read() {
    const { tasks } = await hangar.board.get()
    held = tasks.filter(task => task.blocked)
  }
  await read()

  // 2. Tools first: an agent may already be asking for the list.
  await hangar.mcp.registerTool('tasks_on_hold', {
    description: 'List the tasks on hold and why. Call it when the person asks what is stuck.'
  }, async () => {
    await read()
    return held.map(task => ({ id: task.id, title: task.title, why: task.blocked.reason }))
  })

  // 3. Views: functions that give the whole tree, and one listener each.
  // A task keeps its number, 100 and up: the list can change under a click.
  const ids = []
  const row = id => 100 + (ids.includes(id) ? ids.indexOf(id) : ids.push(id) - 1)
  const drawBar = () => ({ type: 'button', label: `${held.length} on hold`, kind: 'ghost', onPress: 1 })
  const drawPanel = () => ({
    type: 'page', children: [
      { type: 'header', title: 'On hold' },
      held.length
        ? { type: 'list', items: held.map(task => ({ title: task.title, sub: task.blocked.reason, onPress: row(task.id) })) }
        : { type: 'empty', title: 'Nothing on hold' }
    ]
  })
  const panel = await hangar.window.createView('panel', 'On hold', 'inspector', drawPanel(), async ({ handler }) => {
    const task = held.find(task => task.id === ids[handler - 100])
    if (!task) return
    try {
      await hangar.board.comment(task.id, 'Still on hold?')
    } catch (error) {
      await hangar.window.notify(error.message).catch(() => {})
    }
  })
  const bar = await hangar.window.createView('bar', 'On hold', 'statusBarTrailing', drawBar(), () => panel.show())

  // 4. Events: read again, draw again.
  hangar.on('board.changed', async () => {
    await read()
    await Promise.all([bar.update(drawBar()), panel.update(drawPanel())])
  })

  // 5. Commands.
  await hangar.commands.register('show', 'On hold · Show', () => panel.show(), { shortcut: 'secondary-alt-h' })
}
```

### Les noms

- `commands.register`, `createView`, `replaceView` et `publish` prennent un nom court, comme `show`. Hangar met l’ID du kit et un point devant.
- `commands.execute` et `hangar.on('extension.…')` prennent le nom complet : `on-hold.show`, `extension.on-hold.shipped`.
- Le nom d’un outil est partagé par tous les kits du projet : il doit dire ce que fait l’outil, comme `tasks_on_hold`. Des lettres, des chiffres, `_` et `-`.

### Les vues

- Un widget est un simple objet. N’utilise que les types, les champs et les mots de la référence. Il n’y a ni `style`, ni `class`, ni `color`. Un mot faux dans un champ, ou un champ obligatoire oublié, fait refuser toute la vue. Un `type` qui n’existe pas ne dessine rien, sans erreur.
- `onPress`, `onInput` et les autres sont des nombres entiers de ton choix, jamais des fonctions. Tous appellent l’écouteur de la vue avec `{ handler, value }`.
- Un seul bouton `primary` à l’écran suffit : Hangar en dessine plus, mais alors rien ne ressort.
- Donne à chaque ligne d’une liste son propre nombre, et garde ce nombre avec l’élément, comme `row` ci-dessus : un clic peut venir de la liste dessinée juste avant. Une ligne qui a besoin de boutons ou d’un champ les prend dans `actions` et `body` : `{ title: 'Fix the login', actions: [{ type: 'button', label: 'Accept', onPress: 11 }], body: [{ type: 'textInput', id: 'why-1', value: why, onInput: 12 }] }`.
- `view.update` prend le nouvel arbre en entier. Changer l’ancien objet ne fait rien.
- Un panneau ne défile pas. Commence-le par un `page`, ou mets ce qui grandit dans un `scroll`.
- Une barre a la hauteur d’un bouton. Mets-y un seul `button` ou un seul `text`.
- Donne un `id` à chaque champ. **À chaque `onInput`, garde le texte et appelle `view.update` avec ce texte dans `value`.** Un champ montre toujours son `value` : sans cette mise à jour, ce que la personne tape est effacé. Fais-la avant tout ce qui est lent.

### Ce que Hangar répond

- `board.get()` donne `{ tasks }` et `panes.list()` donne `{ panes }`, pas des listes.
- Une tâche en attente a `task.blocked`, un objet avec un `reason`. Ce n’est pas une colonne : la tâche reste dans `todo`, et la déplacer ailleurs est refusé.
- `task.assignee` est un nom. Pour un agent qui a pris la tâche, c’est le nom de son panneau : compare-le à `pane.name`. La personne peut y écrire n’importe quel nom, donc le panneau peut ne pas exister.
- Déplacer une tâche garde son `assignee`, sauf vers `todo`, qui l’efface.
- Les dates sont des nombres, en millisecondes. `doing_since` dit quand une tâche est entrée dans `doing`. Aucune date ne le dit pour les autres colonnes : `updated_at`, le dernier changement, est la plus proche.
- `board.update` remplace les listes que tu donnes. Pour ajouter une étiquette, redonne les anciennes avec.
- `board.changed` vient aussi après tes propres changements. N’écris pas dans le tableau chaque fois que tu l’entends.
- Depuis la palette ou un raccourci, une commande reçoit `null`, pas un objet.
- `agent.event` donne l’ID du panneau. `panes.list()` a son nom.

### Les erreurs

- La personne voit l’erreur que lève une commande. Écris-la pour elle.
- Les écouteurs ne s’attendent pas : un second événement peut arriver pendant que le premier est encore à un `await`.
- Depuis Hangar 3.4.14, la personne voit aussi l’erreur de l’écouteur d’une vue ou d’un événement. Avant, personne ne la voit : attrape-la, puis dis-la avec `window.notify` ou dans la vue.
- `window.notify` échoue quand la fenêtre de Hangar est fermée et, avant Hangar 3.4.14, quand la personne est dans un autre programme. `view.show()` et les commandes natives échouent quand un autre projet est à l’écran. Appelle les trois depuis une commande ou un clic, jamais dans `activate`.
- Dans un minuteur ou un événement, ajoute-leur `.catch(() => {})`.
- Une promesse qui échoue sans personne pour l’attraper arrête le kit. Attends-la, ou donne-lui un `.catch`.

### Les outils pour les agents

- Enregistre les outils d’abord. Crée ensuite les vues, et fais seulement après ce qui est lent.
- La description est tout ce que l’agent sait : dis ce que donne l’outil et quand l’appeler.
- Rends un petit objet. Lève une phrase qui dit quoi faire.
- `modifyTool` ne change que les outils de Hangar. Ce qu’un agent tape dans d’autres panneaux est `pane_send`, avec `text` et `pane` (un nom ou un ID) ou `panes` (une liste). Une commande qu’il lance dans son propre shell ne passe pas ici. Seul un hook, dans un plugin, peut l’arrêter : voir [Skills, hooks et serveurs MCP](https://hangarai.dev/docs/fr/guides/agents.md#hooks). Quand un garde-fou compte, dis à la personne ce qu’il ne voit pas.
- La `description` que tu donnes à `modifyTool` remplace l’originale. Pour la compléter, lis-la d’abord avec `mcp.listTools()`, qui a aussi les arguments exacts de chaque outil.
- Un outil a 90 secondes. Pour un travail plus long, réponds qu’il est en cours et laisse l’agent rappeler.

### Les fichiers et les programmes du projet

- Le projet est dans `hangar.workspace.cwd`. Le processus démarre dans le dossier du kit : donne donc `cwd` à chaque programme que tu lances.
- Lance un programme avec `execFile` et une liste d’arguments, sans shell. Dis quelque chose d’utile quand il manque.
- Ce que tu gardes dans une variable disparaît au rechargement. Pour le garder, écris un fichier dans `join(homedir(), '.hangar', 'kit-data', hangar.id)`, jamais dans le dossier du kit. Crée ce dossier d’abord. Pour un état par projet, donne au fichier le nom de `hangar.workspace.id`, qui reste le même.
- `console.log` est sans danger. `process.stdout.write` casse le kit.
- Hangar retire tes commandes, tes vues et tes outils quand le kit s’arrête. Un minuteur, un serveur ou un processus, c’est à toi de l’arrêter : `hangar.subscriptions.add({ dispose })`.

### Avant de dire que c’est fini

- [ ] `node --check main.mjs` passe, et le manifeste est du JSON valide avec `schema`, `id`, `name`, `version`, `description` et `extension`.
- [ ] Chaque widget a ses champs obligatoires, et aucun champ que la référence ne nomme pas.
- [ ] Chaque nombre donné à un champ `on…` a sa réponse dans l’écouteur.
- [ ] Dis à la personne : **Réglages › Kits**, **Ajouter depuis un dossier**, **Faire confiance et activer**. Après un changement, **Recharger l’extension**. Un agent déjà ouvert peut devoir redémarrer pour voir un nouvel outil.
