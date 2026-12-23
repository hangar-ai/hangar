# Permissions et consentement

Rien d’un kit ne tourne avant que la personne l’ait vu et accepté, projet par projet.

## Quatre sortes d’accord

| Partie du kit | Ce que la personne accepte | Sa portée |
| --- | --- | --- |
| Une [extension](https://hangarai.dev/docs/fr/guides/trust.md) | Un seul accord, **Faire confiance et activer** | Tout ce que la personne peut faire |
| Un [onglet](https://hangarai.dev/docs/fr/guides/tabs.md) | Chaque permission qu’il déclare | Ces permissions, rien d’autre |
| Les hooks, les serveurs MCP et tout ce qu’un [plugin](https://hangarai.dev/docs/fr/guides/agents.md) lance tout seul | La liste exacte des commandes | Ce que peuvent faire les programmes de l’agent |
| Les [étapes d’installation](https://hangarai.dev/docs/fr/guides/agents.md#setup-steps) | Chaque commande, quand elle clique | Un seul lancement, dans un panneau visible |

Demande peu. Une personne qui lit une liste courte dit oui plus facilement, et elle a raison.

## Permissions d’un onglet

Déclare-les dans l’onglet. Une permission absente de cette liste rend le manifeste invalide.

| Permission | L’onglet peut |
| --- | --- |
| `workspace.read` | lire le nom et le dossier du projet |
| `panes.read` | voir les panneaux, et entendre quand ils changent |
| `panes.send` | écrire aux agents |
| `files.read` | lire les fichiers texte, les images et les PDF du projet, et lister ses fichiers |
| `files.write` | changer les fichiers texte du projet, y compris les fichiers cachés, et ajouter des images |
| `data.read` `data.write` | lire, et écrire, le dossier propre au kit |
| `command:<name>` | lancer une commande [que le kit déclare](https://hangarai.dev/docs/fr/reference/tab-api.md#declared-commands) |
| `loopback:<port>` | parler à un serveur de cet ordinateur, sur ce port |
| `preview.show` | ouvrir un fichier à côté des terminaux |
| `notify` | envoyer une notification |

> **Attention.** `files.read` seule n’ouvre pas les fichiers cachés. Avec `files.write` sur le même onglet, si : l’onglet lit alors `.env` et ses secrets. Hangar le dit à la personne en toutes lettres.

Un onglet n’a que ce qu’il déclare **et** ce que le projet a accordé. Hangar vérifie les deux à chaque appel. Quand une permission manque, l’appel échoue avec le code `denied` : montre-le comme un état de ta page, avec quoi faire.

## Quand Hangar redemande

Pour un kit installé depuis GitHub, une mise à jour est retenue jusqu’à ce que la personne accepte à nouveau quand elle change :

- les permissions de ses onglets,
- les commandes, les hooks et les serveurs qui se lancent tout seuls,
- le contenu d’un fichier du kit que nomme une de ces commandes, ou de son dossier `bin/`,
- les commandes que ses onglets peuvent lancer.

D’ici là, les anciens droits restent, et la partie nouvelle attend. Ce qu’un script charge de son côté n’est pas regardé : garde le code important dans les fichiers que tes commandes nomment.

Un kit [lié depuis un dossier](https://hangarai.dev/docs/fr/guides/publish.md#from-a-folder) est lu en direct et ne fait plus l’objet de questions. Il est fait pour la personne qui l’écrit.

## Quoi écrire dans ton kit

- Une phrase dans `description` qui dit ce que le kit lit, change et lance.
- Dans le README, pourquoi il a besoin de chaque permission.
- Dans un onglet, quoi faire quand il manque une permission, un programme ou un compte.
