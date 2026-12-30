# Donner un serveur MCP à tes agents

Un serveur MCP donne plus d’outils aux agents : tes tickets, une base de données, un navigateur. Ajoute-le une fois dans les réglages de Hangar, et chaque agent que Hangar démarre l’a, quel qu’il soit.

## En ajouter un

Ouvre **Réglages › Serveurs MCP**.

![Les serveurs MCP dans les réglages de Hangar : deux qui marchent, un qui attend une connexion](https://hangarai.dev/docs/img/guides/mcp-servers.webp)

1. Clique sur **Ajouter un serveur** et colle ce que donne la page du serveur. Une adresse, une commande, une ligne `claude mcp add` ou son JSON : tout marche.
2. Lis ce qui va tourner, et tape les clés qu’il demande. Choisis tous les projets, ou seulement celui-ci.
3. Clique sur **Ajouter et essayer**. Hangar le démarre une fois et dit « Marche · 12 outils », ou pourquoi il ne marche pas et quoi faire.

Rien ne démarre avant ton clic.

## Quand il demande une connexion

Linear, Notion ou Sentry veulent que tu te connectes. Clique sur **Se connecter** sur la ligne du serveur : ton navigateur s’ouvre, et chaque agent se sert ensuite de cette seule connexion. Il faut [Node.js](https://nodejs.org) sur ton ordinateur.

## Qui l’a, et quand

| Agent | A le serveur |
| --- | --- |
| Hangar Harness | Dès son prochain message |
| Claude Code, Codex, OpenCode | Quand il redémarre. Un bouton de la page redémarre ceux à qui il manque |
| Antigravity CLI | Jamais : il ne lit que ses propres réglages. Hangar Harness sur le même compte l’a |

Quand un agent ne peut pas prendre un serveur, sa ligne le dit. Une adresse de l’ancien type (SSE) ne marche qu’avec Claude Code.

## Ceux que Claude Code a déjà

Ils sont listés sous les tiens. **Le donner à chaque agent** en ajoute un à la liste de Hangar.

> **Note.** Tes clés restent sur ton ordinateur, dans un fichier que toi seul peux lire. Hangar ne change pas les réglages de tes agents.
