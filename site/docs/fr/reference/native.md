# Commandes, vues et outils natifs

Ce que Hangar apporte lui-même, par son identifiant. Ton kit peut le lancer, le remplacer, l’envelopper ou le cacher.

Demande Hangar V4, 3.4.11 ou plus récent.

Un identifiant est le même dans toutes les langues. Un titre suit celle de la personne. Demande à Hangar lui-même ce qu’a cette version précise : `commands.list()`, `window.listNativeViews()` et `mcp.listTools()`.

## Commandes

Lance une commande avec [`commands.executeNative`](https://hangarai.dev/docs/fr/reference/api.md#commands.executenative), ou remplace-la avec [`replaces`](https://hangarai.dev/docs/fr/guides/commands.md#replace-a-native-command).

| ID | Titre |
| --- | --- |
| `panes.new` | New pane |
| `panes.split-right` | Split to the right |
| `panes.split-down` | Split downwards |
| `panes.close` | Close the focused pane |
| `panes.restart` | Restart the focused pane |
| `panes.next` | Next pane |
| `panes.previous` | Previous pane |
| `panes.zoom` | Fill the grid with the focused pane, or go back |
| `panes.broadcast` | Focus the broadcast field |
| `panes.sessions` | Pick the session to resume |
| `panes.saved-commands` | Saved commands |
| `panes.toggle-view` | Switch focused pane between terminal and chat |
| `panes.toggle-workspace-view` | Switch workspace between Chat and Panes |
| `panes.tidy` | Tidy the panes into an even grid |
| `term.copy` | Copy the selection |
| `term.paste` | Paste |
| `term.selectAll` | Select the whole buffer |
| `term.clear` | Clear the terminal |
| `term.find` | Search the terminal |
| `term.scrollTop` | Jump to the top of the scrollback |
| `term.scrollBottom` | Jump back to the prompt |
| `term.zoomIn` | Bigger text |
| `term.zoomOut` | Smaller text |
| `term.zoomReset` | Reset the text size |
| `nav.palette` | Open the command palette |
| `nav.new-workspace` | New workspace |
| `nav.next-need` | Go to the next agent that needs you |
| `nav.next-workspace` | Next workspace |
| `nav.previous-workspace` | Previous workspace |
| `nav.toggle-navigator` | Show or hide the navigator |
| `chat.send` | Chat: send the message |
| `chat.queue` | Chat: queue the message for the end of the turn |
| `chat.stop` | Chat: stop the turn |
| `chat.dictate` | Chat: start or stop dictation |
| `chat.attach` | Chat: attach files |
| `chat.focus` | Chat: focus the composer |
| `chat.jump` | Chat: jump to latest |
| `chat.details` | Chat: show or hide the tools’ details |
| `board.open` | Board |
| `board.create-task` | New task |
| `board.open-git` | Git |
| `board.open-orchestration` | Open the workspace's orchestration settings |
| `board.open-memory` | Memory |
| `board.open-night` | Night shift |
| `settings.open` | Settings |
| `settings.general` | General |
| `settings.appearance` | Appearance |
| `settings.shortcuts` | Shortcuts |
| `settings.accounts` | Accounts |
| `settings.sessions` | Sessions |
| `settings.mcp` | MCP servers |
| `settings.voice` | Voice |
| `settings.hangar-account` | HangarAI account |
| `settings.mobile` | Mobile |
| `settings.discord` | Discord |
| `settings.privacy` | Privacy |
| `settings.bug-report` | Report a bug |
| `cloud.builds` | Show HangarAI Cloud |
| `cloud.nodes` | Your computers |
| `cloud.kits` | Manage kits |
| `cloud.preview` | Preview a file… |
| `cloud.stats` | Usage statistics |
| `cloud.update` | Check for updates |
| `model3d.reset` | 3D: Reset camera |
| `model3d.wireframe` | 3D: Toggle wireframe |
| `model3d.grid` | 3D: Toggle grid |
| `model3d.bounds` | 3D: Toggle bounds |
| `model3d.lighting` | 3D: Cycle lighting |
| `model3d.save` | 3D: Save snapshot |
| `notetaker.start` | Notetaker: Record a meeting |
| `notetaker.stop` | Notetaker: Stop the meeting |
| `notetaker.pause` | Notetaker: Pause or resume the meeting |
| `notetaker.show` | Notetaker: Show meetings |

## Vues

Prends la place d’une vue avec [`window.replaceView`](https://hangarai.dev/docs/fr/reference/api.md#window.replaceview).

| ID | Titre | Emplacement |
| --- | --- | --- |
| `nav.sidebar` | Workspaces | `navigator` |
| `board.git` | Git | `inspector` |
| `board.tasks` | Board | `bottomDock` |
| `board.orchestration` | Orchestration | `bottomDock` |
| `board.memory` | Memory | `bottomDock` |
| `cloud.builds` | Cloud | `bottomDock` |
| `board.night` | Night shift | `bottomDock` |
| `cloud.stats` | Statistics | `bottomDock` |
| `notetaker.meetings` | Notetaker | `bottomDock` |
| `nav.status-leading` | Agents at work | `statusBarLeading` |
| `computers.driven-chip` | Driving this computer | `statusBarTrailing` |
| `nav.status-trailing` | Needs you | `statusBarTrailing` |
| `nav.title-leading` | Navigator | `titleBarLeading` |
| `notetaker.pill` | Notetaker | `titleBarTrailing` |
| `nav.title-trailing` | Workspace actions | `titleBarTrailing` |
| `cloud.update.pill` | Update | `titleBarTrailing` |
| `panes.canvas` | Panes | `canvas` |

## Outils

Change un outil avec [`mcp.modifyTool`](https://hangarai.dev/docs/fr/reference/api.md#mcp.modifytool), ou cache-le avec [`mcp.hideTool`](https://hangarai.dev/docs/fr/reference/api.md#mcp.hidetool). `mcp.listTools()` donne la description complète et le schéma de chacun.

### Tableau

| Outil | Ce qu’il fait |
| --- | --- |
| `board_list_tasks` | Les tâches, en bref, les dernières changées d’abord. |
| `board_get_task` | Une tâche en entier, avec ses commentaires. |
| `board_next_task` | La tâche la plus urgente que personne n’a prise et qui n’attend rien. |
| `board_claim_task` | Prend une tâche et la passe en cours. |
| `board_create_task` | Ajoute une tâche. |
| `board_update_task` | Change une tâche, la déplace ou la rend. |
| `board_comment_task` | Ajoute un commentaire à une tâche. |
| `board_delete_task` | Supprime une tâche pour de bon. |
| `board_block_task` | Met une tâche en attente de quelque chose d’extérieur au tableau. |
| `board_unblock_task` | Lève cette attente. |
| `board_report_progress` | Dit où en est une tâche, avec une note. |

### Mémoire

| Outil | Ce qu’il fait |
| --- | --- |
| `memory_search` | Cherche dans les faits de ce projet et les faits globaux. |
| `memory_list` | Leurs titres et leurs étiquettes, sans le contenu. |
| `memory_read` | Un fait en entier. |
| `memory_write` | Garde un fait. |
| `memory_update` | Corrige un fait. |
| `memory_delete` | Supprime un fait pour de bon. |

### Panneaux et projets

| Outil | Ce qu’il fait |
| --- | --- |
| `pane_list` | Les panneaux du projet, et ce que fait chaque agent. |
| `pane_create` | Ouvre un panneau, avec un agent ou un shell. |
| `pane_send` | Donne un message à un agent, ou tape dans un shell. `panes` envoie à plusieurs, `when_idle` attend la fin du tour. |
| `pane_read` | Les dernières lignes d’un terminal. |
| `pane_focus` | Montre un panneau à la personne. |
| `pane_restart` | Redémarre un panneau. `fresh` commence une nouvelle conversation, `agent` change d’agent. |
| `pane_close` | Ferme un panneau et ce qui y tourne. |
| `workspace_list` | Les projets ouverts dans Hangar. |
| `workspace_window` | Met le projet dans sa propre fenêtre, ou le ramène. Hangar v3 seulement. |
| `workspace_create` | Crée un projet, depuis un dépôt ou un simple dossier. |

### Montrer quelque chose

| Outil | Ce qu’il fait |
| --- | --- |
| `preview_show` | Montre un fichier à côté des terminaux : une image, une vidéo, un PDF, une page. |
| `preview_close` | Ferme ce fichier, ou tous. |
| `model_show` | Montre un modèle 3D. |
| `model_snapshot` | Prend une image d’un modèle 3D ouvert. |
| `model_close` | Ferme un modèle 3D, ou tous. |
| `kit_tab_list` | Les onglets des kits activés sur le projet. |
| `kit_tab_open` | Ouvre un [onglet](https://hangarai.dev/docs/fr/guides/tabs.md), avec ses paramètres. |
| `kit_tab_close` | Ferme un onglet. |

### Les services de HangarAI

| Outil | Ce qu’il fait |
| --- | --- |
| `image_generate` | Dessine des images depuis une consigne. Payé en crédits. |
| `image_edit` | Modifie une image selon une consigne. Payé en crédits. |
| `share_publish` | Publie un fichier à un lien ouvert 30 jours. Payé en crédits. |
| `share_list` | Les liens du compte. |
| `share_delete` | Ferme un lien. |
| `cloud_classes` | Les machines Cloud où lancer une commande, avec leur prix. |
| `cloud_suggest` | La machine dont un travail a besoin. |
| `cloud_run` | Lance une commande sur une machine Cloud. Payé en crédits. |
| `cloud_data` | Les données du projet gardées chez HangarAI. |
| `phone_share` | Montre un fichier sur le téléphone de la personne. |

### Tes machines

| Outil | Ce qu’il fait |
| --- | --- |
| `machine_list` | Tes ordinateurs et serveurs où lancer une commande. Gratuit. |
| `machine_run` | Lance une commande sur l’un d’eux, ou suit et arrête un lancement déjà commencé. Gratuit. |

### Entre agents

| Outil | Ce qu’il fait |
| --- | --- |
| `worker_spawn` | Lance un worker sur une tâche du tableau. |
| `worker_list` | Les workers du projet. |
| `worker_send` | Envoie un message au worker d’une tâche. |
| `worker_stop` | Arrête un worker. |
| `task_ask` | Un worker pose une question qui bloque sa tâche. |
| `task_reply` | Répond à cette question. |
| `delivery_submit` | Un worker rend son travail. |
| `check_run` | Lance la vérification du projet sur le dossier d’un worker, avant qu’il rende son travail. |
| `delivery_check` | Lit la vérification d’une livraison, l’arrête ou la relance. |
| `delivery_status` | Où en sont les livraisons. |
| `delivery_approve` | Transmet le feu vert de la personne pour une livraison. |
| `workspace_set_check` | Fixe la commande que chaque livraison doit passer. |
| `delegate` | Confie une sous-tâche à un agent sans terminal. |
| `delegation_status` | Où en est une sous-tâche. |
| `delegation_list` | Les sous-tâches du projet. |
| `delegation_cancel` | Arrête une sous-tâche. |
| `project_list` | Tous les projets, pour l’agent chef de projet. |
| `project_status` | Un projet en détail. |
| `project_send` | Transmet une consigne à un projet. |
| `report_issue` | Note un problème de tâche ou d’environnement. |
| `list_issues` | Les problèmes signalés dans le projet. |
