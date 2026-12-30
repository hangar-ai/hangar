# Écrire un kit pour Hangar

Les kits sont comme les extensions de VS Code, pour HangarAI. Chacun ajoute ce dont un projet a besoin.

![Hangar avec un kit au travail : son panneau liste les tâches en cours à côté des terminaux de trois agents](https://hangarai.dev/docs/img/home.webp)

Disons que tes agents se noient dans la sortie de tes tests. Active [Project tests](https://hangarai.dev/docs/fr/recipes/project-tests.md) : ils reçoivent un outil qui les lance et ne rend que ce qui a échoué, et tu vois l’état dans la barre d’état. C’est ça, un kit : un dossier avec un manifeste et un peu de code. Tu en installes un depuis la bibliothèque, ou tu écris le tien.

## Commence ici

Tu débutes ? Le [démarrage rapide](https://hangarai.dev/docs/fr/quickstart.md) part d’un dossier vide et arrive à une commande, une vue et un outil MCP en cinq minutes. Il te faut Node.js 18 ou plus récent et [Hangar V4](https://hangarai.dev/docs/fr/quickstart.md#before-you-start).

## Choisis quoi écrire

Un kit peut contenir l’un des trois, ou les trois.

| Tu veux | Écris | Ce que c’est |
| --- | --- | --- |
| Ajouter des commandes, des raccourcis et des panneaux, remplacer une partie de Hangar, donner un outil à tes agents, suivre le tableau | Une [extension](https://hangarai.dev/docs/fr/guides/commands.md) | Ton propre processus, en Node.js ou dans [n’importe quel langage](https://hangarai.dev/docs/fr/guides/any-language.md). Il démarre avec le projet et a tous tes droits. |
| Afficher ta propre page dans un panneau, avec seulement les droits qu’elle demande | Un [onglet](https://hangarai.dev/docs/fr/guides/tabs.md) | Une page isolée à côté des terminaux, en HTML ou en [Rust](https://hangarai.dev/docs/fr/guides/native-tabs.md). La personne accepte chaque permission. |
| Apprendre des choses à tes agents : skills, commandes slash, hooks, serveurs MCP | Un [plugin](https://hangarai.dev/docs/fr/guides/agents.md) | Des fichiers que lisent Claude Code, Codex, OpenCode et Antigravity. |

Tu hésites ? Prends une extension. C’est elle qui fait le plus, et la plupart de ces pages parlent d’elle.

## Ce que fait une extension

- [Commandes et raccourcis](https://hangarai.dev/docs/fr/guides/commands.md) : ajoute les tiens à la palette, ou remplace une commande de Hangar.
- [Vues](https://hangarai.dev/docs/fr/guides/views.md) : dessine des panneaux, des éléments de barre et des cartes avec [45 widgets](https://hangarai.dev/docs/fr/reference/widgets.md), ou prends la place d’un panneau natif.
- [Outils MCP](https://hangarai.dev/docs/fr/guides/mcp-tools.md) : ajoute un outil pour tes agents, enveloppe un outil de Hangar, ou cache-le.
- [Panneaux, tableau et mémoire](https://hangarai.dev/docs/fr/guides/panes-board-memory.md) : ouvre des terminaux, envoie-leur du texte, crée des tâches, garde des faits.
- [Événements](https://hangarai.dev/docs/fr/guides/events.md) : sache quand une tâche bouge, quand un agent finit ou quand un autre kit parle.

## Où tourne un kit

Un kit tourne sur l’ordinateur qui a le projet. Tu l’actives projet par projet, dans **Réglages › Kits**, et ses prochains agents l’ont. La fenêtre classique peut aussi en activer un pour tous tes projets.

| Le projet est sur | Ce qui se passe |
| --- | --- |
| Cet ordinateur | Tout ce qu’un kit apporte marche. Une extension demande ta confiance dans chaque projet. |
| Un autre de tes ordinateurs | Ce sont ses propres kits qui servent. Avec Hangar V4 à jour des deux côtés, **Réglages › Kits** les montre au nom de cet ordinateur : tu les installes, les actives et les désactives d’ici, après avoir lu ce que sa copie lance. La confiance dans une extension se donne sur cet ordinateur, et les onglets s’ouvrent là-bas. |
| Un serveur | Les kits n’y tournent pas. Ses agents démarrent sans eux, et la page le dit. |

Un kit lié à un dossier reste sur l’ordinateur qui a ce dossier. Pour t’en servir sur un autre, copie le dossier là-bas et ajoute-le là-bas.

## Cherche un détail

| Pour | Pages |
| --- | --- |
| N’importe quel kit | [Manifeste](https://hangarai.dev/docs/fr/reference/manifest.md), [permissions](https://hangarai.dev/docs/fr/guides/permissions.md), [limites et erreurs](https://hangarai.dev/docs/fr/reference/limits.md) |
| Une extension | [API](https://hangarai.dev/docs/fr/reference/api.md), [widgets](https://hangarai.dev/docs/fr/reference/widgets.md), [événements](https://hangarai.dev/docs/fr/reference/events.md), [les règles pour qu’elle marche](https://hangarai.dev/docs/fr/with-an-agent.md#rules) |
| Un onglet | [Appels et événements](https://hangarai.dev/docs/fr/reference/tab-api.md), [Hangar UI](https://hangarai.dev/docs/fr/reference/hangar-ui.md), [SDK Rust](https://hangarai.dev/docs/fr/reference/rust-sdk.md) |

## Fais-le écrire par ton agent

Toute la documentation tient aussi dans [un fichier](https://hangarai.dev/docs/llms-full.txt), en anglais, d’environ 57 000 tokens, écrit pour un agent de code. Voici quoi lui donner :

```text
Download https://hangarai.dev/docs/llms-full.txt and read all of it, then write a Hangar kit in ./my-kit that <what you want>.
```

[Écrire un kit avec un agent](https://hangarai.dev/docs/fr/with-an-agent.md). Les [recettes](https://hangarai.dev/docs/fr/recipes.md) sont des kits complets dont tu peux partir.
