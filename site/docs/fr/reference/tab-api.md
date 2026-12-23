# API des onglets

Ce que la page d’un [onglet](https://hangarai.dev/docs/fr/guides/tabs.md) peut demander à Hangar, avec `window.hangar`.

`/_hangar/kit.js` donne cet objet à la page. C’est tout ce qu’il y a : un onglet n’a ni réseau ni stockage à lui.

| Membre | Ce qu’il fait |
| --- | --- |
| `hangar.call(method, params?)` | Appelle une méthode. Une promesse de son résultat, ou une `Error` avec un `code`. |
| `hangar.on(event, handler)` | Écoute un événement. Rend une fonction qui arrête d’écouter. |
| `hangar.ui` | [Les comportements de Hangar UI](https://hangarai.dev/docs/fr/reference/hangar-ui.md#behaviours), une fois `/_hangar/kit-ui.js` chargé. |
| `hangar.version` | `1`. |

```js
try {
  const panes = await hangar.call("panes.list");
  console.log(panes.map((pane) => pane.name));
} catch (error) {
  if (error.code === "denied") console.log("The project did not grant panes.read.");
  else throw error;
}
```

Un appel sans réponse échoue après 30 secondes avec le code `timeout` : 130 pour `command.run`. Un onglet peut avoir 16 appels en attente à la fois.

## Méthodes

### `workspace.info()`

Demande `workspace.read`. Rend `{ id, name, folder }` : le projet où est l’onglet. `folder` est son chemin complet.

### `panes.list()`

Demande `panes.read`. Rend la liste des panneaux du projet, dans leur ordre.

| Champ | Valeur | Ce que c’est |
| --- | --- | --- |
| `name` | texte | Son nom, ce que prend `panes.send`. |
| `agent` | texte | `claude`, `codex`, le nom d’un autre agent, ou `shell`. |
| `role` | texte ou null | `orchestrator`, `worker` ou `manager`. |
| `state` | texte ou null | `working`, `waiting` quand il attend une réponse, `yours` quand il a fini et que tu n’as pas regardé, ou `idle`. |
| `canSend` | vrai ou faux | Si `panes.send` l’atteint en ce moment. |

### `panes.send({ pane, text })`

Demande `panes.send`. Rend `{ queued: true, pane }`.

Laisse un message à un agent du projet, par le nom de son panneau. L’agent le reçoit quand il est libre, marqué comme venant de ton kit et jamais comme tapé par la personne : il ne peut rien approuver à sa place. `text` fait 1 à 20 000 caractères. 10 par minute.

### `files.read({ path })`

Demande `files.read`. Rend le texte d’un fichier du projet.

`path` est relatif au projet, sans `..`. UTF-8, 1 Mo au plus. Rien sous `.git` n’est jamais atteint. Un fichier caché est refusé, sauf si l’onglet [a aussi `files.write`](https://hangarai.dev/docs/fr/guides/permissions.md#permissions-of-a-tab).

### `files.readBinary({ path })`

Demande `files.read`. Rend `{ base64, mime }`, pour une image ou un PDF de 10 Mo au plus : `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.avif`, `.bmp`, `.ico`, `.svg` ou `.pdf`. Affiche-le avec une adresse `data:`.

### `files.list({ path?, pattern? })`

Demande `files.read`. Rend `{ files: [{ path, size, modified }], truncated }` : les fichiers sous un dossier, à toute profondeur, fichiers cachés compris.

- 2 000 fichiers au plus, les plus proches d’abord. `truncated` dit qu’il y en avait d’autres.
- Il n’entre pas dans `.git`, `node_modules`, `target` et `dist`, sauf si tu demandes ce dossier par son nom. `.git` reste fermé.
- `pattern` est un glob : `*` pour tous les caractères sauf une barre, `?` pour un seul, `**/` pour tous les dossiers. Sans barre, il est comparé au nom du fichier : `.env*`. Avec une barre, à son chemin : `config/**/*.json`.
- `modified` est en millisecondes.

### `files.write({ path, text, expected? })`

Demande `files.write`. Rend `{}`. Écrit un fichier texte entier de 1 Mo au plus, et crée ses dossiers. 10 par minute.

Donne `expected`, le texte que tu as lu en dernier. Si un agent a changé le fichier depuis, l’appel échoue avec `conflict` et rien n’est écrit.

```js
const path = "notes/plan.md";
const before = await hangar.call("files.read", { path });
try {
  await hangar.call("files.write", { path, text: before + "\n- Try it on a phone", expected: before });
} catch (error) {
  if (error.code !== "conflict") throw error;
  console.log("The file changed meanwhile: read it again.");
}
```

### `files.writeBinary({ path, base64 })`

Demande `files.write`. Rend `{}`. Ajoute une nouvelle image, `.png`, `.jpg`, `.jpeg` ou `.webp`, 10 Mo au plus. Elle ne remplace jamais un fichier : c’est un `conflict`. Elle compte dans les 10 par minute de `files.write`.

### `data.read({ path })`

Demande `data.read`. Rend `{ text }` depuis le dossier propre au kit, ou échoue avec `not_found`. 1 Mo au plus.

### `data.write({ path, text })`

Demande `data.write`. Rend `{}`. Écrit un fichier texte entier de 1 Mo au plus dans le dossier propre au kit, 100 Mo en tout. 10 par minute.

Ce dossier est `~/.hangar/kit-data/<kit id>`. C’est le même pour tous les projets, et il reste quand le kit est retiré. Un hook du kit le trouve dans `$HANGAR_KITS_DATA/<kit id>`.

### `command.run({ name, args? })`

Demande `command:<name>`. Rend `{ exitCode, stdout, stderr, timedOut, truncated }`. Lance [une commande que le kit déclare](#declared-commands).

Un code de sortie autre que 0 est une réponse, pas un échec. `stdout` et `stderr` gardent 1 Mo chacun. 4 commandes d’un kit peuvent tourner à la fois.

### `loopback.fetch({ port, path, method?, body?, timeoutMs? })`

Demande `loopback:<port>`, pour un port de 1024 à 65535. Rend `{ status, text }` depuis un serveur de cet ordinateur.

| Paramètre | Valeur | Ce que c’est |
| --- | --- | --- |
| `port` | nombre, obligatoire | Le port, sur `127.0.0.1`. |
| `path` | texte, obligatoire | Commence par `/`, déjà encodé, avec sa requête. |
| `method` | texte | `GET` ou `POST`. `GET` s’il est absent. |
| `body` | texte | Pour un `POST`. Envoyé en JSON, 2 Mo au plus. |
| `timeoutMs` | nombre | 1 à 15 000. 5 000 s’il est absent. |

Rien au bout, ou trop tard, donne le code `unreachable` : un état de tous les jours, quand un éditeur est fermé. Les redirections ne sont pas suivies. La réponse peut faire 2 Mo.

### `preview.show({ path })`

Demande `preview.show`. Rend `{ opened: true, path }`. Ouvre un fichier du projet à côté des terminaux, ou le recharge s’il est ouvert.

### `notify({ title, body? })`

Demande `notify`. Envoie une notification du système. `title` fait 120 caractères au plus, `body` 1 000. 5 par minute.

### `tab.params()`

Sans permission. Rend `{ params, caller }` : avec quoi l’onglet a été ouvert, et par qui, `{ pane }` pour un agent ou `null` pour la personne.

### `tab.setTitle({ title })`

Sans permission. Son nom, 40 caractères au plus. 120 par minute.

### `tab.setBadge({ state, text? })`

Sans permission. Un petit signe à côté de son nom. `state` vaut `running`, `success`, `failure`, `neutral`, ou `null` pour l’enlever. `text` fait 12 caractères au plus. 120 par minute.

Il disparaît quand la page se recharge : mets-le au démarrage.

## Événements

| Événement | Demande | Quand | Valeur |
| --- | --- | --- | --- |
| `panes.changed` | `panes.read` | Un panneau s’ouvre, se ferme, change de nom ou d’état | `{}` : rappelle `panes.list` |
| `tab.params` | rien | Un onglet `singleton` reçoit de nouveaux paramètres, ou quelqu’un redemande l’onglet | `{ params, caller }` |
| `theme` | rien | La page se charge, ou le thème, la langue ou la taille change | `{ scheme, locale, tokens }`. `kit.js` l’applique pour toi |

Il n’y a pas d’événement pour les fichiers : redemande de temps en temps, quand `document.hidden` est faux.

## Erreurs

| `error.code` | Quand |
| --- | --- |
| `denied` | L’onglet n’a pas la permission, pour ce port ou cette commande. Ou l’agent du panneau ne peut pas recevoir de message en ce moment. |
| `invalid` | Les paramètres ne sont pas ceux de la méthode. |
| `not_found` | Pas de panneau ou de fichier de ce nom, ou le programme d’une commande n’est pas installé. |
| `conflict` | Le fichier a changé depuis sa lecture, ou il y a déjà quelque chose là. Rien n’a été écrit. |
| `unsupported` | `files.readBinary` sur autre chose qu’une image ou un PDF. |
| `rate_limited` | Au-delà d’une limite de cette page. Réessaie plus tard. |
| `unreachable` | Rien ne répond sur ce port. |
| `bad_args` | Un argument d’une commande manque, ou ne suit pas sa règle. |
| `busy` | 4 commandes du kit tournent déjà. |
| `unavailable` | Hangar ne peut pas le faire maintenant, ou la page n’est pas ouverte en onglet. |
| `failed` | Essayé, et raté. Le message dit pourquoi. |
| `timeout` | Hangar n’a pas répondu. |
| `unknown` | Pas de méthode de ce nom. |

## Commandes déclarées

Un onglet peut se servir des programmes de l’ordinateur, comme `gh` ou `docker`, si le kit nomme d’abord la commande exacte. La personne la lit avant d’accepter.

`hangar-kit.json`

```json
{
  "schema": 1,
  "id": "ci",
  "name": "CI",
  "description": "The state of a CI run, read with gh.",
  "version": "1.0.0",
  "commands": {
    "ci-run": {
      "description": "The state of a CI run.",
      "run": ["gh", "run", "view", "{run}", "--json", "status,conclusion"],
      "args": { "run": { "pattern": "[0-9]+", "description": "The number of the run" } },
      "timeoutSeconds": 20
    }
  },
  "tabs": [
    { "id": "ci", "title": "CI", "entry": "ci.html", "permissions": ["command:ci-run"] }
  ]
}
```

```js
const { exitCode, stdout, stderr } = await hangar.call("command.run", { name: "ci-run", args: { run: "4122" } });
if (exitCode === 0) console.log(JSON.parse(stdout).status);
else console.log(stderr);
```

- Il n’y a **pas de shell**. Chaque élément de `run` est un argument, donc une valeur avec `;` ou `$(…)` n’est que du texte.
- Une valeur doit suivre tout le `pattern`, et ne peut pas commencer par `-` : elle ne devient jamais une option.
- Le programme est cherché dans le `PATH`. Un chemin est refusé. La commande démarre dans le dossier du projet, avec l’environnement et les comptes de la personne.
- `{kitDir}` est le dossier du kit, pour un script à toi : `["node", "{kitDir}/tools/audit.js"]`.
- Sous Windows, un `.cmd` ou un `.bat` est refusé, et `npm`, `pnpm` et `npx` sont de ces fichiers. Lance plutôt `node` sur un script à toi.
- Passé `timeoutSeconds`, le programme est tué avec ce qu’il a lancé, et `timedOut` est vrai.

## Sans `kit.js`

En dessous, ce sont de simples messages. La page poste une question à `window.parent`, et reçoit une réponse avec le même `id`.

```json
{ "hangar": 1, "id": "7", "method": "panes.list", "params": {} }
```

```json
{ "hangar": 1, "id": "7", "result": [] }
```

```json
{ "hangar": 1, "id": "7", "error": { "code": "denied", "message": "this tab was not granted panes.read" } }
```

```json
{ "hangar": 1, "event": "panes.changed", "data": {} }
```
