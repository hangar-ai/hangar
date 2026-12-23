# Skills, hooks et serveurs MCP

Tu écris un seul plugin, au format de Claude Code. Hangar donne à chaque agent les parties qu’il sait prendre.

## Un plugin dans un kit

```text
review-kit/
├── hangar-kit.json
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   └── review/
│       └── SKILL.md
├── hooks/
│   └── hooks.json
└── .mcp.json
```

`hangar-kit.json`

```json
{
  "schema": 1,
  "id": "review-kit",
  "name": "Review kit",
  "description": "How this team reviews a change.",
  "version": "1.0.0",
  "agents": ["claude", "codex", "opencode", "antigravity"]
}
```

`.claude-plugin/plugin.json`

```json
{ "name": "review-kit", "version": "1.0.0", "description": "How this team reviews a change." }
```

`skills/review/SKILL.md`

```text
---
name: review
description: Review a change the way this team does. Use it before you say a change is ready.
---

Read the whole diff first. List only what is wrong, with the file and the line.
Run the tests. Say what you did not check.
```

Hangar trouve le plugin quand `.claude-plugin/` est à la racine du kit. S’il est ailleurs, nomme son dossier dans [`plugin`](https://hangarai.dev/docs/fr/reference/manifest.md#fields).

`agents` dit pour qui est le plugin. **Sans lui, seul Claude Code le reçoit.**

## Ce que reçoit chaque agent

|  | Claude Code | Codex | OpenCode | Antigravity |
| --- | --- | --- | --- | --- |
| Serveurs MCP | oui | oui | oui | après **Ajouter à Antigravity** |
| Skills | oui | après **Ajouter à Codex** | oui | après **Ajouter à Antigravity** |
| Hooks | oui | après **Ajouter à Codex** | non | après **Ajouter à Antigravity** |
| Commandes | oui | non | oui | en skills, une fois ajouté |
| Agents | oui | non | oui | une fois ajouté |
| Styles de sortie | oui | non | non | non |

« Oui » veut dire à chaque lancement, dans les projets où le kit est activé, sans rien installer nulle part. Redémarre les panneaux déjà ouverts.

**Ajouter à Codex** et **Ajouter à Antigravity** sont des boutons dans l’activation du kit. Ces deux agents ne chargent skills et hooks que depuis leur propre configuration : Hangar fabrique donc un plugin depuis ton kit et l’installe avec la commande de l’agent. À partir de là, il touche **toutes les sessions de cet agent sur l’ordinateur**, pas seulement les projets du kit. La personne lit d’abord ce qui est ajouté.

La page du kit dans Hangar liste, pour chaque agent, ce qui se charge et ce qui est laissé de côté, avec la raison.

## Serveurs MCP

`.mcp.json`

```json
{
  "mcpServers": {
    "tickets": {
      "command": "node",
      "args": ["${CLAUDE_PLUGIN_ROOT}/server/index.mjs"]
    }
  }
}
```

`${CLAUDE_PLUGIN_ROOT}` est le dossier du plugin. Tous les agents le comprennent. Tout autre `${…}` écarte le serveur d’OpenCode, de Codex et d’Antigravity, sauf s’il transmet une variable telle quelle, comme `"TOKEN": "${TOKEN}"`.

Le nom d’un outil dépend de l’agent :

| Agent | Un outil `search` du serveur `tickets` |
| --- | --- |
| Claude Code | `mcp__plugin_review-kit_tickets__search` |
| Codex, OpenCode, Antigravity | le serveur est `review-kit_tickets` |

Seul Claude Code prend un serveur en SSE ou en WebSocket. Sers-toi de l’entrée et de la sortie standard, ou de HTTP, pour tous.

> **Note.** Un outil qui agit sur Hangar lui-même, ou qui a besoin du tableau du projet, est plus simple en [outil d’une extension](https://hangarai.dev/docs/fr/guides/mcp-tools.md) : il n’y a pas de serveur à écrire.

## Hooks

`hooks/hooks.json`

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/format.mjs\"" }]
      }
    ]
  }
}
```

Un hook est une commande que l’agent lance tout seul. La personne en voit la ligne entière avant d’activer le kit.

- **Claude Code** les prend tous. La commande reçoit du JSON sur l’entrée standard, avec `tool_name`, `tool_input` et `cwd`. Un hook `PreToolUse` peut refuser ce que l’agent s’apprête à faire : il se termine avec le code 2, et l’agent lit ce qu’il a écrit sur la sortie d’erreur.
- **Codex** prend les hooks de genre `command`, sur les événements qu’il connaît, quand le filtre désigne un outil qu’il a : `Bash`, `Write`, `Edit`, `Agent` ou un outil MCP. La personne leur fait ensuite confiance dans Codex, avec `/hooks`.
- **Antigravity** prend `PreToolUse`, `PostToolUse`, `Stop` et `SessionStart`. Ce que le hook reçoit et peut répondre est propre à Antigravity.
- **OpenCode** n’en prend aucun.

Un hook peut garder des fichiers dans `$HANGAR_KITS_DATA/<kit id>`, un dossier que Hangar crée pour ton kit et que les mises à jour ne touchent pas.

## Ouvre un onglet depuis un hook

Un hook tourne dans le panneau, où Hangar laisse une adresse et un jeton. Celui-ci ouvre l’onglet du kit après un `git push`.

`hooks/open-ci.mjs`

```js
// Whatever goes wrong here is no reason to bother the agent.
process.on('uncaughtException', () => process.exit(0))
const { HANGAR_API_URL: url, HANGAR_API_TOKEN: token, HANGAR_PANE_ID: pane } = process.env

let input = ''
for await (const chunk of process.stdin) input += chunk
const command = JSON.parse(input).tool_input?.command ?? ''

if (url && token && pane && /\bgit push\b/.test(command)) {
  await fetch(`${url}/api/kit/tab/open?pane=${encodeURIComponent(pane)}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ kit: 'review-kit', tab: 'ci', reveal: true }),
    signal: AbortSignal.timeout(2000)
  }).catch(() => {})
}
```

Le corps est ce que prend [`kit_tab_open`](https://hangarai.dev/docs/fr/reference/native.md#show-something). Donne-lui deux secondes, ne dis rien, et finis toujours par 0 : Hangar peut être fermé, ou le kit désactivé.

## Étapes d’installation

Un kit qui a besoin qu’on installe quelque chose le dit dans son manifeste.

```json
{
  "setup": [
    {
      "id": "server",
      "title": "Install what the server needs",
      "run": {
        "windows": "npm install --prefix server",
        "macos": "npm install --prefix server",
        "linux": "npm install --prefix server"
      }
    }
  ]
}
```

Hangar ne lance jamais une étape de lui-même. Il montre la commande telle quelle, et la lance dans un panneau visible quand la personne clique. Il redemande quand la commande, ou un fichier du kit qu’elle nomme, change.
