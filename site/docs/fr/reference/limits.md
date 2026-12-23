# Limites et erreurs

Ce que Hangar permet, et les mots qu’il emploie quand tu dépasses.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

## Temps

| Quoi | Limite | Au-delà |
| --- | --- | --- |
| `activate`, jusqu’à `host.ready` | 30 s | Le processus est arrêté : `Extension did not activate within 30 seconds` |
| Une commande appelée avec `commands.execute` | 30 s | L’appelant reçoit `Command timed out` |
| Un outil MCP | 90 s | L’agent reçoit `MCP tool timed out` |
| Tout appel de l’API Node.js | 120 s | Il lève `<method> timed out` |
| `deactivate` | 0,5 s | Le processus est tué |
| La première liste d’outils d’un agent | 3 s | Il reçoit les outils sans les tiens si ton kit n’est pas prêt |

## Taille et nombre

| Quoi | Limite | Au-delà |
| --- | --- | --- |
| Une ligne du protocole | 4 Mio | La tienne arrête l’extension. Pour une réponse de Hangar : `Response exceeds 4 MiB` |
| Appels en attente d’une réponse, dans l’API Node.js | 64 | `Too many pending calls` |
| Parmi eux, tableau, mémoire, réglages, projet et `control` | 32 | `Duplicate request or too many pending operations` |
| Commandes en cours par `commands.execute` | 128 | `Too many pending commands` |
| Messages que tu n’as pas encore lus | 128 | Des événements sont perdus, et tu reçois `events.lost`. Au-delà : `Extension is not keeping up with messages`, et elle est arrêtée |
| L’identifiant complet d’une commande, d’une vue ou d’un événement | 160 caractères | `Invalid contribution ID` |
| Le nom d’un outil MCP | 64 caractères | `Tool names need 1–64 ASCII letters, digits, hyphens or underscores` |
| Le titre, le contenu et les étiquettes d’un fait | 200, 20 000, 10 | Refusé avec la limite |
| Lignes de `panes.read` | 1 000 | En donne 1 000 |
| Panneaux dans un projet | 40, sauf si ses réglages disent autre chose | `panes.create` est refusé |

## Erreurs

Chaque méthode échoue avec une `Error`. Son message est une phrase en anglais, faite pour être lue par une personne ou un agent.

| Message | Quoi faire |
| --- | --- |
| `Workspace is not active` | Une commande native, une action ou `view.show` demande que le projet du kit soit à l’écran. Fais-le depuis une commande que la personne lance. |
| `No active window` | Une commande native demande une fenêtre de Hangar qui a le focus. `window.notify` aussi avant Hangar 3.4.14 : montre aussi la nouvelle dans une vue. |
| `Hangar has no setting named "<nom>"` | `settings.update` a reçu un nom que `settings.get()` ne donne pas. Rien n’a changé. Depuis Hangar 3.4.14. |
| `A task needs a title` | `board.create` ou `board.update` a reçu un `title` vide. Depuis Hangar 3.4.14. |
| `Duplicate command, replacement or shortcut` | Un autre kit du projet l’a déjà, ou tu l’as déclarée deux fois. |
| `View <target> is already replaced` | Un autre kit remplace cette vue native. |
| `Tool <name> is already managed by <kit>` | Un autre kit ajoute, change ou cache cet outil. |
| `Use modifyTool for <name>` | C’est un outil de Hangar. |
| `A shortcut needs Ctrl, Command or Alt` | Maj seule ne suffit pas. |
| `Only dock tabs can be revealed` | `view.show` est pour `navigator`, `inspector` et `bottomDock`. |
| ``missing field `text` `` | Il manque à un widget un champ obligatoire. |
| ``unknown variant `pink` `` | Un champ contient un mot qu’il ne connaît pas. La suite du message liste ceux qu’il connaît. |
| `Use the Kits page to grant access` | Un kit ne peut pas donner de droits à un kit. |
| `Pane control is turned off in HangarAI` | La personne l’a coupé dans **Réglages › Général › Agents**. |
| `Extension is stopping` | Un appel fait pendant que le kit s’arrête. Rien à faire. |
| `Extension stopped` | Un appel encore sans réponse quand le kit s’est arrêté. Rien à faire. |
