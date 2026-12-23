# Événements

`hangar.on(name, listener)` t’appelle avec les données de l’événement. Le guide : [Événements](https://hangarai.dev/docs/fr/guides/events.md).

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

## Tous les événements

| Événement | Données | Quand |
| --- | --- | --- |
| `workspace.changed` | `{ active }` | Les projets ou les réglages ont changé, ou un autre projet est venu à l’écran. `active` est l’identifiant de celui à l’écran, ou `null`. |
| `board.changed` | `null` | Le tableau du projet a changé. Tes propres changements comptent. |
| `memory.changed` | `null` | Un fait a été écrit, changé ou supprimé. |
| `agent.event` | `{ pane, event }` | Un agent du projet a fait quelque chose. [Les genres](#agent.event). `pane` est l’identifiant du panneau. |
| `delivery.changed` | `{ running, ended }` | Les livraisons des workers ont avancé. `running` les compte, `ended` est la tâche de celle qui vient de finir, ou `null`. |
| `theme.changed` | texte | Le nouveau thème, par son identifiant. |
| `locale.changed` | texte | La nouvelle langue, comme `fr`. |
| `kits.changed` | `null` | Un kit a été ajouté, mis à jour ou retiré. |
| `events.lost` | nombre | Combien d’événements tu as manqués. Relis ce que tu suis. |
| `extension.<kit>.<name>` | ce qui a été publié | Un kit du projet a appelé [`publish`](https://hangarai.dev/docs/fr/reference/api.md#publish). |

`delivery.changed` et `memory.changed` viennent de tous les projets, pas seulement du tien. Relis ce qui te concerne.

## `agent.event`

`event.kind` dit ce qui s’est passé. Les autres champs dépendent de lui, et de l’agent : lis-les comme des choses qui peuvent manquer.

| `kind` | Champs | L’agent |
| --- | --- | --- |
| `hello` | `sessionId`, `model`, `version` | a démarré |
| `session` | `sessionId`, `source` | a ouvert ou repris une session |
| `turn` | `phase: 'start'` | a commencé un tour |
| `turn` | `phase: 'end'`, `reason`, `durationMs`, `answer`, `error` | l’a fini. `reason` vaut `answer`, `aborted`, `refusal` ou `error`. `answer` est la première ligne de ce qu’il a dit. |
| `tool` | `phase: 'start'`, `toolUseId`, `tool`, `input` | se sert d’un outil |
| `tool` | `phase: 'end'`, `toolUseId` | en a fini avec lui |
| `permission` | `waiting`, `tool`, `input`, `toolUseId` | attend une permission, ou ne l’attend plus quand `waiting` vaut `false` |
| `ask` | `phase`, `askId` | pose une question à la personne, puis a sa réponse |
| `edit` | `file`, `name`, `overlap`, `overlapPane` | a changé un fichier. `file` est son chemin complet, `name` le panneau de l’agent, `overlapPane` un autre panneau qui l’a changé juste avant. |
| `usage` | `context`, `rateLimits`, `costUsd` | dit ce qu’il a consommé. `context` est `{ tokens, window, percent }`, une limite `{ kind, percentUsed, resetsAt }`. |
| `settings` | `model`, `mode`, `effort` | a changé sa façon de travailler |
| `retry` | `waiting`, `provider`, `said`, `retryAt`, `attempt` | attend son fournisseur avant de réessayer |
| `limit` | `type`, `message`, `provider`, `model`, `until` | a atteint une limite de son fournisseur |
| `dropped` | `text`, `reason` | n’a pas pris un message qu’on lui a envoyé |
| `end` | `reason` | a fini sa session |

Les dates sont en millisecondes depuis 1970. Une nouvelle version de Hangar peut ajouter des genres : passe ceux que tu ne connais pas.
