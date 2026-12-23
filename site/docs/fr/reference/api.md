# API d’extension

L’objet que reçoit ton `activate`. On l’appelle `hangar`. Chaque méthode est asynchrone et échoue avec une `Error` dont le message dit ce qui ne va pas.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

```ts
export async function activate(hangar: ExtensionContext): Promise<void>
export async function deactivate(): Promise<void> // optional
```

`main` exporte `activate` par son nom, ou comme méthode de son export par défaut. Hangar attend sa fin 30 secondes au plus.

Les types de cette page sont dans [hangar.d.ts](https://hangarai.dev/docs/hangar.d.ts).

## Le kit

| Champ | Type | Ce que c’est |
| --- | --- | --- |
| `hangar.api` | nombre | `1`, la version de cette API |
| `hangar.id` | texte | Le `id` du kit, tiré de son manifeste |
| `hangar.version` | texte | La version de Hangar, comme `3.4.12` |
| `hangar.extensionPath` | texte | Le dossier du kit |
| `hangar.workspace.id` | texte | L’identifiant du projet |
| `hangar.workspace.cwd` | texte | Le dossier du projet |
| `hangar.subscriptions` | ensemble | Tout ce que Hangar nettoie quand le kit s’arrête. Ajoute un objet avec un `dispose()` pour qu’il soit appelé aussi. |

## Commandes

Le guide : [Commandes et raccourcis](https://hangarai.dev/docs/fr/guides/commands.md).

### `commands.register(id, title, handler, options?)`

Ajoute une commande à la palette. Son identifiant complet est celui du kit, un point, puis `id`.

| Argument | Type | Ce qu’il fait |
| --- | --- | --- |
| `id` | texte | Lettres ASCII, chiffres, `-`, `_` et `.`. L’identifiant complet fait 160 caractères au plus. |
| `title` | texte | Ce que montre la palette. |
| `handler` | fonction | Reçoit les arguments de [`commands.execute`](#commands.execute). Ce qu’elle renvoie est la réponse, en JSON. |
| `options.shortcut` | texte | Une seule combinaison avec Ctrl, Alt ou Commande, comme `secondary-alt-p`. |
| `options.replaces` | texte | L’identifiant d’une [commande native](https://hangarai.dev/docs/fr/reference/native.md#commands) dont prendre la place. |

Renvoie un objet avec `dispose()`, qui enlève la commande.

Refusé quand un kit de ce projet a déjà l’identifiant, la commande remplacée ou le raccourci, quand aucune commande native ne porte cet identifiant, et quand le raccourci n’a ni Ctrl, ni Alt, ni Commande.

### `commands.execute(id, args?)`

Lance une commande par son identifiant complet, celle d’un autre kit ou une native, et renvoie sa réponse. Si un kit remplace une commande native, c’est le remplacement qui tourne. La commande d’un kit a 30 secondes pour répondre. Une native demande que le projet soit à l’écran, et répond `null`.

### `commands.executeNative(id)`

Lance la commande de Hangar, même quand un kit la remplace. Demande que le projet soit à l’écran.

### `commands.list()`

Les commandes de la palette : `[{ id, title, native, replaces? }]`. Les titres sont dans la langue de la personne.

## Vues

Le guide : [Vues et emplacements](https://hangarai.dev/docs/fr/guides/views.md). Quoi dessiner : [Widgets](https://hangarai.dev/docs/fr/reference/widgets.md).

### `window.createView(id, title, slot, root, listener?)`

Dessine une vue. `slot` dit [où elle va](https://hangarai.dev/docs/fr/guides/views.md#slots) : `navigator`, `inspector`, `bottomDock`, `titleBarLeading`, `titleBarTrailing`, `statusBarLeading`, `statusBarTrailing` ou `overlay`. `root` est un arbre de widgets. `listener` est appelée avec `{ view, handler, value? }` quand un widget sert.

Renvoie la vue :

- `view.update(root)` dessine un autre arbre à sa place.
- `view.show()` ouvre son panneau et son onglet. Seulement pour `navigator`, `inspector` et `bottomDock`, avec le projet à l’écran.
- `view.dispose()` l’enlève.

Refusé quand il manque à un widget un champ obligatoire, ou qu’un champ contient un mot inconnu. Le message le nomme : `missing field 'text'`.

### `window.replaceView(id, target, root, listener?)`

La même chose, à la place de la vue native `target`. Renvoie le même objet. Refusé quand cette vue n’existe pas, ou qu’un autre kit la remplace déjà.

### `window.listNativeViews()`

Les vues qu’on peut remplacer : `[{ id, title, slot }]`. [La liste](https://hangarai.dev/docs/fr/reference/native.md#views).

### `window.notify(message)`

Affiche un message un instant, précédé du nom du kit, que Hangar soit devant ou non. Refusé quand sa fenêtre est fermée. Avant Hangar 3.4.14, c’est l’identifiant du kit qui le précède, et il est refusé quand aucune fenêtre de Hangar n’a le focus.

## Outils MCP

Le guide : [Des outils pour tes agents](https://hangarai.dev/docs/fr/guides/mcp-tools.md).

### `mcp.registerTool(name, definition, handler)`

Ajoute un outil au serveur MCP de Hangar, pour les agents de ce projet.

| Argument | Type | Ce qu’il fait |
| --- | --- | --- |
| `name` | texte | 1 à 64 lettres ASCII, chiffres, `-` ou `_`. |
| `definition.description` | texte | Ce que l’agent lit pour choisir l’outil. Obligatoire. |
| `definition.inputSchema` | objet | Un JSON Schema des arguments, de `type: 'object'`. Aucun argument s’il est absent. |
| `handler` | fonction | Reçoit `(args, caller)`, où `caller` est `{ name, pane }`. Renvoie du JSON, ou lève une erreur pour répondre une erreur. |

Renvoie un objet avec `dispose()`. Refusé pour le nom d’un outil natif, et quand un autre kit a déjà ce nom.

### `mcp.modifyTool(name, patch, handler?)`

Change un outil natif. `patch` contient une nouvelle `description`, un nouvel `inputSchema`, les deux ou rien. La fonction reçoit `(args, next, caller)`. `next(args?)` lance l’original, une fois au plus, et renvoie sa réponse.

### `mcp.hideTool(name)`

Retire un outil natif aux agents de ce projet. Renvoie un objet avec `dispose()`, qui le rend.

### `mcp.listTools()`

Les outils tels que les agents les voient, kits compris : `[{ name, description, inputSchema }]`.

## Panneaux

Le guide : [Panneaux, tableau et mémoire](https://hangarai.dev/docs/fr/guides/panes-board-memory.md). On désigne un panneau par son nom ou son identifiant.

### `panes.list()`

`{ workspace, panes: [{ id, name, agent, cwd, running, activity }] }`. `activity` vaut `working`, `waiting` s’il attend une réponse, `yours` quand son tour est fini, `idle`, ou `null` pour un shell.

### `panes.create(options?)`

Ouvre un panneau. Renvoie `{ workspace, pane: { id, name, agent, cwd } }`.

| Option | Type | Ce qu’elle fait |
| --- | --- | --- |
| `name` | texte | Unique dans tout Hangar. Le prochain nom libre s’il est absent. |
| `agent` | texte | `claude`, `codex`, `opencode`, `antigravity` ou `shell`. Celui du panneau d’à côté s’il est absent. |
| `cwd` | texte | Un dossier, absolu ou relatif au projet. |
| `prompt` | texte | Le premier message d’un agent. Un shell n’en prend pas. |
| `near` | texte | Le panneau à côté duquel l’ouvrir. |
| `focus` | vrai ou faux | Lui donne le clavier. |

Refusé quand le projet est plein : 40 panneaux, sauf si ses réglages disent autre chose.

### `panes.send(pane, text, options?)`

Dans un shell, tape le texte et appuie sur Entrée. `submit: false` n’appuie pas sur Entrée. Renvoie `{ sent: true, pane }`.

À un agent, donne un message, marqué comme n’étant pas tapé par la personne. Il le lit à sa prochaine étape, ou commence un tour avec. Renvoie `{ queued: true, pane, delivery }`, où `delivery` dit comment il part.

`options.keys` appuie sur des touches, dans l’ordre : `['escape']` arrête le tour d’un agent, `['ctrl+c']` une commande, `['down', 'enter']` choisit dans un menu. Les touches sont `enter`, `escape`, `tab`, `shift+tab`, `backspace`, `ctrl+c`, `ctrl+d`, `up`, `down`, `left` et `right`.

### `panes.read(pane, options?)`

Les dernières lignes d’un terminal : `{ pane, lines, text }`. `options.lines` vaut 60 s’il est absent, 1000 au plus.

### `panes.close(pane)`

Ferme un panneau et ce qui y tourne. Le dernier panneau d’un projet ne se ferme pas.

## Tableau

Une tâche contient `id`, `title`, `description`, `column`, `priority`, `assignee`, `labels`, `comments`, `depends_on`, `owns`, `progress`, `blocked` et ses dates : `created_at`, `updated_at`, et `doing_since` tant qu’elle est dans `doing`, en millisecondes. Les colonnes sont `todo`, `doing`, `review` et `done`. `assignee` est un nom, celui du panneau quand un agent a pris la tâche.

### `board.get()`

`{ tasks }`, toutes les tâches du projet.

### `board.create(task)`

Ajoute une tâche et la renvoie. `title` est obligatoire. Depuis Hangar 3.4.14, un titre vide est refusé. `description`, `column`, `priority`, `labels`, `depends_on` et `owns` sont facultatifs.

### `board.update(id, patch)`

Change les champs que tu donnes et renvoie la tâche. `labels`, `depends_on` et `owns` remplacent toute la liste. `assignee` donne la tâche à quelqu’un, `release: true` la reprend, et la déplacer vers `todo` aussi. Une tâche en attente reste dans `todo` : la déplacer ou la donner est refusé.

### `board.comment(id, text)`

Ajoute un commentaire, signé de l’identifiant du kit. Renvoie la tâche.

### `board.delete(id)`

Supprime une tâche pour de bon.

## Mémoire

### `memory.list()`

Les faits de ce projet et les faits globaux : `[{ id, title, content, tags, scope, agent, workspace, created_at, updated_at }]`.

### `memory.write(entry)`

Garde un fait et le renvoie. `title` fait 200 caractères au plus, `content` 20 000. `tags` est une liste de dix au plus. `scope` vaut `workspace` s’il est absent, ou `global` pour tous les projets.

### `memory.update(id, patch)`

Change les champs que tu donnes et renvoie le fait.

### `memory.delete(id)`

Supprime un fait pour de bon.

## Événements

Le guide : [Événements](https://hangarai.dev/docs/fr/guides/events.md).

### `on(event, listener)`

Appelle `listener` avec les données de l’événement, à chaque fois. Renvoie un objet avec `dispose()`. [Tous les événements](https://hangarai.dev/docs/fr/reference/events.md).

### `publish(name, data?)`

Envoie un événement à tous les kits du projet, celui-ci compris. Ils le reçoivent sous le nom `extension.<id du kit>.<name>`.

## Projet et réglages

### `workspace.get()`

Le projet tel que Hangar le garde : `id`, `name`, `cwd`, `panes`, `kits` et ses propres réglages.

### `settings.get()`

Les réglages de Hangar, en un objet : `themeId`, `locale`, `fontSize`, `agentPaneControl` et les autres.

### `settings.update(patch)`

Change les réglages que tu donnes, pour tout Hangar et pas seulement ce projet. Une valeur du mauvais type est refusée. Un nom inconnu est refusé aussi, et rien ne change : prends les noms que donne `settings.get()`. Avant Hangar 3.4.14, il est ignoré sans rien dire. `kitsEverywhere` est refusé : seule une personne donne accès à un kit.

## Tout le reste

### `control(operation, args?)`

Lance n’importe quelle [opération](https://hangarai.dev/docs/fr/reference/operations.md) du moteur de Hangar, sur ce projet. `panes.*` sont des raccourcis vers cinq d’entre elles. Depuis Hangar 3.4.14, ce que tu envoies à un agent est signé du nom de ton kit, et ce que tu ouvres est annoncé sous ce nom.

### `actions.list()`

Le nom de toutes les actions de la fenêtre, comme `board::OpenGit`. Il y en a plus que dans la palette.

### `actions.describe(name)`

`{ schema, definitions, documentation }` : les données que prend une action.

### `actions.dispatch(name, data?)`

Envoie une action à ce qui a le focus. Demande que le projet soit à l’écran. Préfère une [commande](#commands.executenative) quand il y en a une : le nom des actions peut changer avec Hangar.

### `request(method, params?)`

Appelle une méthode du [protocole](https://hangarai.dev/docs/fr/reference/protocol.md) par son nom. Toutes les méthodes ci-dessus passent par là.
