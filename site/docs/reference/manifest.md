# The manifest

`hangar-kit.json`, at the root of the kit, says what the kit is and what it brings.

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

## Fields

| Field | Value | What it is |
| --- | --- | --- |
| `schema` | 1, 2 or 3, required | 3 when there is an `extension`. Otherwise 1, which every Hangar reads. |
| `id` | text, required | 2 to 40 characters among `a-z`, `0-9` and `-`. Unique on a computer. |
| `name` | text, required | What people read. |
| `version` | text, required | Like `1.2.0` or `0.3.0-beta.1`. |
| `description` | text, required | One sentence. |
| `author` | text | Your name. |
| `homepage` | text | An `http://` or `https://` link. |
| `icon` | path | An `.svg` or a `.png` of the kit. An SVG takes the colour of the theme, a PNG keeps its own. |
| `hangar` | text | The versions of Hangar it works with, like `>=3.4.11`. |
| `extension` | [object](#extension) | Code that runs in the background. Schema 3. |
| `tabs` | [list](#tabs) | Its pages. |
| `commands` | [object](#commands) | The programs its tabs can run. |
| `plugin` | path | The folder that holds `.claude-plugin/plugin.json`. The root of the kit when absent, if there is one there. |
| `agents` | list | Who the plugin is for, among `claude`, `codex`, `opencode` and `antigravity`. `claude` alone when absent. |
| `setup` | [list](#setup) | What to install first. |

A field Hangar does not know is ignored, except in `extension`, where it is an error. A path is relative to the kit, and cannot leave it.

When something is wrong, the kit’s card lists every problem at once, each with the path of its field.

## `extension`

| Field | Value | What it is |
| --- | --- | --- |
| `api` | 1, required | The version of the API. |
| `runtime` | text, required | `node`, or `executable` for a program of its own. |
| `main` | path, required | The file to run. For `node`: `.js`, `.mjs` or `.cjs`. |

## `tabs`

| Field | Value | What it is |
| --- | --- | --- |
| `id` | text, required | 1 to 40 characters among `a-z`, `0-9` and `-`. |
| `title` | text, required | Its name. |
| `entry` | path, required | Its `.html` page. |
| `permissions` | list, required | What it asks for, among [these](https://hangarai.dev/docs/guides/permissions.md#permissions-of-a-tab). `[]` for nothing. |
| `icon` | path | An `.svg` or a `.png`. |
| `params` | object | What callers can pass, by name: `{ "description", "pattern" }`. `description` is required. `pattern` is a regular expression the whole value has to match. A value is a text of 1,024 characters at most. |
| `singleton` | true or false | One tab whatever its params. `false` when absent. |

## `commands`

By name, in lower case letters, digits and `-`, a letter first.

| Field | Value | What it is |
| --- | --- | --- |
| `description` | text, required | Shown to the person. |
| `run` | list, or object, required | The program and its arguments, one by one. Or one such list for each of `windows`, `macos` and `linux`. |
| `args` | object | A rule for each `{name}` in `run`: `{ "pattern", "description" }`. `pattern` is required. |
| `timeoutSeconds` | number | 1 to 120. 30 when absent. |

[How a tab runs one](https://hangarai.dev/docs/reference/tab-api.md#declared-commands).

## `setup`

| Field | Value | What it is |
| --- | --- | --- |
| `id` | text, required | 1 to 40 characters among `a-z`, `0-9` and `-`. |
| `title` | text, required | What it does. |
| `description` | text | More about it. |
| `run` | object, required | One shell command for each of `windows`, `macos` and `linux`. At least one. |
