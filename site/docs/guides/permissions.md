# Permissions and consent

Nothing of a kit runs until the person has seen it and accepted it, project by project.

## Four kinds of consent

| Part of the kit | What the person accepts | Its reach |
| --- | --- | --- |
| An [extension](https://hangarai.dev/docs/guides/trust.md) | One grant, **Trust and enable** | Everything the person can do |
| A [tab](https://hangarai.dev/docs/guides/tabs.md) | Each permission it declares | Those permissions, nothing else |
| Hooks, MCP servers and what else a [plugin](https://hangarai.dev/docs/guides/agents.md) starts by itself | The exact list of commands | What the agent’s own programs can do |
| [Setup steps](https://hangarai.dev/docs/guides/agents.md#setup-steps) | Each command, when they click it | One run, in a visible pane |

Ask for little. A person who reads a short list says yes more easily, and is right to.

## Permissions of a tab

Declare them in the tab. One that is not in this list makes the manifest invalid.

| Permission | The tab can |
| --- | --- |
| `workspace.read` | read the name and the folder of the project |
| `panes.read` | see the panes, and hear when they change |
| `panes.send` | write to the agents |
| `files.read` | read the project’s text files, images and PDFs, and list its files |
| `files.write` | change the project’s text files, hidden ones included, and add images |
| `data.read` `data.write` | read, and write, the kit’s own folder |
| `command:<name>` | run a command [the kit declares](https://hangarai.dev/docs/reference/tab-api.md#declared-commands) |
| `loopback:<port>` | talk to a server of this computer, on that port |
| `preview.show` | open a file beside the terminals |
| `notify` | send a notification |

> **Warning.** `files.read` alone does not open hidden files. With `files.write` on the same tab, it does: the tab then reads `.env` and its secrets. Hangar tells the person so in plain words.

A tab holds only what it declares **and** what the project granted. Hangar checks both at every call. When a permission is missing, the call fails with the code `denied`: show it as a state of your page, with what to do about it.

## When Hangar asks again

For a kit installed from GitHub, an update is held back until the person accepts it again when it changes:

- the permissions of its tabs,
- the commands, hooks and servers that run by themselves,
- the content of a file of the kit that one of those commands names, or of its `bin/` folder,
- the commands its tabs can run.

Until then the old rights stay, and the new part stays out. What a script loads on its own is not looked at: keep the code that matters in the files your commands name.

A kit [linked from a folder](https://hangarai.dev/docs/guides/publish.md#from-a-folder) is read live and is not asked about again. It is meant for the person who writes it.

## What to write in your kit

- One sentence in `description` that says what the kit reads, changes and runs.
- In the README, why it needs each permission.
- In a tab, what to do when a permission, a program or a login is missing.
