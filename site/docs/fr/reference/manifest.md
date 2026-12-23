# Le manifeste

`hangar-kit.json`, à la racine du kit, dit ce qu’est le kit et ce qu’il apporte.

`hangar-kit.json`

```json
{
  "schema": 3,
  "id": "my-kit",
  "name": "My kit",
  "version": "1.0.0",
  "description": "What it does, in one sentence.",
  "author": "You",
  "homepage": "https://example.com/my-kit",
  "hangar": ">=3.4.11",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

## Champs

| Champ | Valeur | Ce que c’est |
| --- | --- | --- |
| `schema` | 1, 2 ou 3, obligatoire | 3 quand il y a une `extension`. Sinon 1, que tous les Hangar lisent. |
| `id` | texte, obligatoire | 2 à 40 caractères parmi `a-z`, `0-9` et `-`. Unique sur un ordinateur. |
| `name` | texte, obligatoire | Ce que les gens lisent. |
| `version` | texte, obligatoire | Comme `1.2.0` ou `0.3.0-beta.1`. |
| `description` | texte, obligatoire | Une phrase. |
| `author` | texte | Ton nom. |
| `homepage` | texte | Un lien `http://` ou `https://`. |
| `icon` | chemin | Un `.svg` ou un `.png` du kit. Un SVG prend la couleur du thème, un PNG garde les siennes. |
| `hangar` | texte | Les versions de Hangar avec lesquelles il marche, comme `>=3.4.11`. |
| `extension` | [objet](#extension) | Du code qui tourne en fond. Schéma 3. |
| `tabs` | [liste](#tabs) | Ses pages. |
| `commands` | [objet](#commands) | Les programmes que ses onglets peuvent lancer. |
| `plugin` | chemin | Le dossier qui contient `.claude-plugin/plugin.json`. Absent, la racine du kit, s’il y en a un là. |
| `agents` | liste | Pour qui est le plugin, parmi `claude`, `codex`, `opencode` et `antigravity`. `claude` seul s’il est absent. |
| `setup` | [liste](#setup) | Ce qu’il faut installer d’abord. |

Un champ que Hangar ne connaît pas est ignoré, sauf dans `extension`, où c’est une erreur. Un chemin est relatif au kit, et ne peut pas en sortir.

Quand quelque chose ne va pas, la carte du kit liste tous les problèmes d’un coup, chacun avec le chemin de son champ.

## `extension`

| Champ | Valeur | Ce que c’est |
| --- | --- | --- |
| `api` | 1, obligatoire | La version de l’API. |
| `runtime` | texte, obligatoire | `node`, ou `executable` pour un programme à part. |
| `main` | chemin, obligatoire | Le fichier à lancer. Pour `node` : `.js`, `.mjs` ou `.cjs`. |

## `tabs`

| Champ | Valeur | Ce que c’est |
| --- | --- | --- |
| `id` | texte, obligatoire | 1 à 40 caractères parmi `a-z`, `0-9` et `-`. |
| `title` | texte, obligatoire | Son nom. |
| `entry` | chemin, obligatoire | Sa page `.html`. |
| `permissions` | liste, obligatoire | Ce qu’il demande, parmi [celles-ci](https://hangarai.dev/docs/fr/guides/permissions.md#permissions-of-a-tab). `[]` pour rien. |
| `icon` | chemin | Un `.svg` ou un `.png`. |
| `params` | objet | Ce que l’appelant peut passer, par nom : `{ "description", "pattern" }`. `description` est obligatoire. `pattern` est une expression régulière que toute la valeur doit suivre. Une valeur est un texte de 1 024 caractères au plus. |
| `singleton` | vrai ou faux | Un seul onglet quels que soient ses paramètres. `false` s’il est absent. |

## `commands`

Par nom, en lettres minuscules, chiffres et `-`, une lettre d’abord.

| Champ | Valeur | Ce que c’est |
| --- | --- | --- |
| `description` | texte, obligatoire | Montrée à la personne. |
| `run` | liste, ou objet, obligatoire | Le programme et ses arguments, un par un. Ou une telle liste pour chacun de `windows`, `macos` et `linux`. |
| `args` | objet | Une règle pour chaque `{name}` de `run` : `{ "pattern", "description" }`. `pattern` est obligatoire. |
| `timeoutSeconds` | nombre | 1 à 120. 30 s’il est absent. |

[Comment un onglet en lance une](https://hangarai.dev/docs/fr/reference/tab-api.md#declared-commands).

## `setup`

| Champ | Valeur | Ce que c’est |
| --- | --- | --- |
| `id` | texte, obligatoire | 1 à 40 caractères parmi `a-z`, `0-9` et `-`. |
| `title` | texte, obligatoire | Ce qu’elle fait. |
| `description` | texte | Plus de détails. |
| `run` | objet, obligatoire | Une commande de shell pour chacun de `windows`, `macos` et `linux`. Au moins une. |
