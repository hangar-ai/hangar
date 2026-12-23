# Protocole d’extension

Un objet JSON par ligne, en UTF-8, sur l’entrée et la sortie standard. L’API Node.js est bâtie dessus, et `hangar.request` y donne accès.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

Le guide : [Une extension dans un autre langage](https://hangarai.dev/docs/fr/guides/any-language.md).

## Les lignes

| De | Forme |  |
| --- | --- | --- |
| Toi | `{ "id", "method", "params" }` | `id` est un nombre entier de ton choix, qui ne sert pas à un appel encore ouvert. `params` peut manquer. |
| Hangar | `{ "id", "result" }` | La réponse. |
| Hangar | `{ "id", "error" }` | Une phrase, en anglais. |
| Hangar | `{ "event", "data" }` | N’attend pas de réponse, sauf ceux ci-dessous. |

Une ligne fait 4 Mio au plus. Une ligne qui n’est pas du JSON valide arrête l’extension.

## Démarrage et arrêt

La première ligne de Hangar est `activate` :

```json
{
  "event": "activate",
  "data": {
    "api": 1,
    "id": "hello",
    "version": "3.4.12",
    "extensionPath": "/home/ada/kits/hello",
    "workspace": { "id": "a1b2", "cwd": "/home/ada/shop" }
  }
}
```

| Méthode | `params` |  |
| --- | --- | --- |
| `host.ready` | rien | Dis-le une fois, quand tout est déclaré. En moins de 30 secondes. |
| `host.failed` | un texte ou, depuis Hangar 3.4.14, `message` et `trace` | Tu ne peux pas continuer. La carte du kit affiche le message, 1 000 caractères au plus, avec la trace derrière **Détails**, et le processus est arrêté. |
| `host.error` | `where`, `message`, `trace` | Depuis Hangar 3.4.14. Quelque chose a échoué et tu continues : la personne lit le message, la carte de ton kit garde les deux. `where` vaut `command`, `view` ou `event`. |

`{ "event": "deactivate" }` te demande de t’arrêter. L’entrée se ferme juste après, et le processus est tué une demi-seconde plus tard. Finir de toi-même, ou fermer ta sortie, est un échec : le kit reste arrêté jusqu’à un rechargement.

## Commandes

| Méthode | `params` | Réponse |
| --- | --- | --- |
| `commands.register` | `id`, `title`, `shortcut`, `replaces` | `null` |
| `commands.remove` | `id` | `null` |
| `commands.list` | rien | la liste |
| `commands.execute` | `id`, `args` | ce que répond la commande |
| `commands.native` | `id` | `null` |
| `commands.result` | `token`, puis `value` ou `error` | `null` |

Quand une de tes commandes est lancée, tu reçois `commands.invoke` avec `{ id, args, token }`. Si `token` vaut `null`, personne n’attend. Sinon, réponds avec `commands.result` en moins de 30 secondes.

## Vues

| Méthode | `params` | Réponse |
| --- | --- | --- |
| `views.create` | `id`, `title`, `view`, et `slot` ou `replaces` | `null` |
| `views.update` | `id`, `view` | `null` |
| `views.show` | `id` | `null` |
| `views.remove` | `id` | `null` |
| `views.listNative` | rien | la liste |
| `window.notify` | `message` | `null` |

`view` est `{ "seq": 1, "root": { … } }`. `root` est un arbre de [widgets](https://hangarai.dev/docs/fr/reference/widgets.md). Augmente `seq` à chaque mise à jour.

Quand un widget sert, tu reçois `views.event` avec `{ id, event: { view, handler, value } }`, où `view` est le `seq` que la personne avait sous les yeux.

## Outils MCP

| Méthode | `params` | Réponse |
| --- | --- | --- |
| `mcp.list` | rien | la liste |
| `mcp.register` | `name`, `kind`, `handler`, `description`, `inputSchema` | `null` |
| `mcp.remove` | `name` | `null` |
| `mcp.next` | `token`, `arguments` | ce que répond l’outil d’origine |
| `mcp.result` | `token`, puis `value` ou `error` | `null` |

`kind` vaut `add`, `modify` ou `hide`. `handler` vaut `true` quand les appels doivent venir à toi.

Un appel arrive comme `mcp.invoke` avec `{ name, arguments, token, pane }`. Réponds avec `mcp.result` en moins de 90 secondes. Pour un outil que tu modifies, tu peux appeler `mcp.next` une fois avant.

## Tout le reste

Celles-ci prennent et donnent la même chose que la méthode du même nom dans l’[API](https://hangarai.dev/docs/fr/reference/api.md).

| Méthode | `params` |
| --- | --- |
| `board.get` `memory.list` `workspace.get` `settings.get` `actions.list` | rien |
| `board.create` | la tâche |
| `board.update` `memory.update` | `id`, `patch` |
| `board.comment` | `id`, `text` |
| `board.delete` `memory.delete` | `id` |
| `memory.write` | le fait |
| `settings.update` | les réglages à changer |
| `control` | `op`, `args` |
| `actions.describe` | `name` |
| `actions.dispatch` | `name`, `data` |
| `events.publish` | `id`, `data` |

Un `id` que tu déclares commence par l’identifiant de ton kit et un point : `hello.say`. Celui de `events.publish` aussi.

Les [événements](https://hangarai.dev/docs/fr/reference/events.md) arrivent sous leur propre nom, sans rien demander.
