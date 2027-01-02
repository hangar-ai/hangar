# Opérations

Une opération est ce que fait l’outil d’un agent, lancé par ton kit. `hangar.control(operation, args)` en lance une et donne sa réponse.

Demande Hangar V4, 3.4.11 ou plus récent.

```js
await hangar.commands.register('restart', 'Dev · Restart the server', () =>
  hangar.control('pane_restart', { pane: 'server' }))
```

- Une opération agit toujours sur le projet du kit. Donner un autre `workspace` n’y change rien.
- Un argument marqué `*` est obligatoire. `mcp.listTools()` donne le schéma de chacune, sous le même nom.
- `request_id`, sur celles qui créent ou envoient quelque chose, rend un appel sûr à répéter : le même identifiant redonne la première réponse.
- La personne peut retirer les panneaux aux agents, dans **Réglages › Général › Agents**. Ça vaut aussi pour les kits : toutes les opérations, et `panes.*` avec elles, sont alors refusées avec `Pane control is turned off in HangarAI`.

> **Attention.** Les opérations payées en crédits dépensent ceux de la personne. Lance-les sur un clic, jamais de toi-même.

## Les opérations

### Panneaux et projets

| Opération | Arguments | Ce qu’elle fait |
| --- | --- | --- |
| `pane_list` | – | Les panneaux du projet, et ce que fait chaque agent. |
| `pane_create` | `agent` `name` `cwd` `prompt` `near` `focus` | Ouvre un panneau, avec un agent ou un shell. |
| `pane_send` | `pane` `panes` `text` `submit` `keys` `when_idle` | Donne un message à un agent, ou tape dans un shell. `panes` envoie à plusieurs, `when_idle` attend la fin du tour. |
| `pane_read` | `pane`* `lines` | Les dernières lignes d’un terminal. |
| `pane_focus` | `pane`* | Montre un panneau à la personne. |
| `pane_restart` | `pane`* `fresh` `agent` | Redémarre un panneau. `fresh` commence une nouvelle conversation, `agent` change d’agent. |
| `pane_close` | `pane`* | Ferme un panneau et ce qui y tourne. |
| `workspace_list` | – | Les projets ouverts dans Hangar. |
| `workspace_create` | `repo` `folder` `name` `parent` | Crée un projet, depuis un dépôt ou un simple dossier. |

### Montrer quelque chose

| Opération | Arguments | Ce qu’elle fait |
| --- | --- | --- |
| `preview_show` | `path`* `title` | Montre un fichier à côté des terminaux : une image, une vidéo, un PDF, une page. |
| `preview_close` | `path` | Ferme ce fichier, ou tous. |
| `model_show` | `path`* `title` | Montre un modèle 3D. |
| `model_snapshot` | `path` `angle` `width` `height` | Prend une image d’un modèle 3D ouvert. |
| `model_close` | `path` | Ferme un modèle 3D, ou tous. |
| `kit_tab_list` | – | Les onglets des kits activés sur le projet. |
| `kit_tab_open` | `kit`* `tab`* `params` `reveal` | Ouvre un [onglet](https://hangarai.dev/docs/fr/guides/tabs.md), avec ses paramètres. |
| `kit_tab_close` | `kit`* `tab`* `params` | Ferme un onglet. |

### Les services de HangarAI

| Opération | Arguments | Ce qu’elle fait |
| --- | --- | --- |
| `image_generate` | `prompt`* `preset` `size` `count` `out` `approval` | Dessine des images depuis une consigne. Payé en crédits. |
| `image_edit` | `path`* `prompt`* `out` `approval` | Modifie une image selon une consigne. Payé en crédits. |
| `share_publish` | `path`* `title` `approval` | Publie un fichier à un lien ouvert 30 jours. Payé en crédits. |
| `share_list` | – | Les liens du compte. |
| `share_delete` | `id`* | Ferme un lien. |
| `cloud_classes` | `any_region` | Les machines Cloud où lancer une commande, avec leur prix. |
| `cloud_suggest` | `task`* `gpu` `gpus` `vram_gb` `cpus` `ram_gb` `disk_gb` `vm` `kernel` `root` `minutes` `any_region` `data` `caches` `results` `image` `group` `priority` | La machine dont un travail a besoin. |
| `cloud_run` | `command` `class` `gpu` `gpus` `vram_gb` `cpus` `ram_gb` `disk_gb` `vm` `kernel` `root` `time_limit` `folder` `any_region` `data` `caches` `results` `image` `group` `priority` `wait` `run` `since` `stop` `approval` | Lance une commande sur une machine Cloud. Payé en crédits. |
| `cloud_data` | `folder` | Les données du projet gardées chez HangarAI. |

### Tes machines

| Opération | Arguments | Ce qu’elle fait |
| --- | --- | --- |
| `machine_list` | – | Tes ordinateurs et serveurs où lancer une commande. Gratuit. |
| `machine_run` | `command` `machine` `folder` `files` `wait` `run` `since` `stop` | Lance une commande sur l’un d’eux, ou suit et arrête un lancement déjà commencé. Gratuit. |

## Les autres

Le tableau et la mémoire ont [leurs propres méthodes](https://hangarai.dev/docs/fr/reference/api.md#board), et leurs outils ne sont pas des opérations. Les workers, les livraisons et les délégations sont aux agents : un kit n’a pas de panneau, donc Hangar les refuse avec une phrase qui dit pourquoi. `workspace_window` est refusée dans V4, qui montre tous les projets dans une seule fenêtre : il n’y en a pas à détacher. Les onglets des kits, `kit_tab_*`, s’utilisent depuis Hangar 3.4.14.
