# Share a kit

A kit is a folder, so sharing it is sharing a folder. GitHub adds updates, and the Library adds readers.

## From a folder

**Add from a folder** links the folder: Hangar reads it where it is, and your edits count at once. It is how you write a kit, and how a team uses one kept in a shared repository.

Removing the kit from Hangar leaves the folder alone.

## From GitHub

Push the folder to a repository and give its link.

| Link | What it installs |
| --- | --- |
| `https://github.com/you/my-kit` | The default branch, with the kit at the top |
| `https://github.com/you/kits/tree/main/my-kit` | A folder of that branch |
| `https://github.com/you/my-kit/tree/v1.2.0` | That tag. It stays on it |

- Only `https://github.com` links are taken. A private repository works if Git can already clone it on that computer.
- Installing runs nothing. Submodules and large files are not fetched, and there is no `npm install`: **commit what your extension needs**, or bundle it in one file.
- Raise `version` in the manifest for each release. Hangar compares it to offer the update, and never goes back to an older one.

> **Note.** A new version of an extension has to be trusted again. Do not raise the version for nothing.

## In the Library

The Library is in **Settings › Kits › Library**, and shows the public kits of a catalogue on GitHub, [hangar-ai/catalog](https://github.com/hangar-ai/catalog). To be listed, open a pull request that adds an entry to its `index.json`.

```json
{
  "id": "my-kit",
  "name": "My kit",
  "description": "What it does, in one sentence.",
  "repo": "you/my-kit",
  "tag": "v1.2.0",
  "commit": "cfa58b43a2a466a414985ac9fec447bee02ac2cd",
  "version": "1.2.0",
  "permissionsSummary": "Runs gh to read CI runs, shows a tab.",
  "tags": ["ci", "github"]
}
```

- `id`, `name` and `version` are those of the manifest at that tag. The kit is at the top of the repository.
- `commit` is the full ID of the commit of the tag. Hangar installs the tag only at that commit: a tag that moved is refused.
- `permissionsSummary` is one honest sentence. The person sees the real list when they enable the kit.

A new version is another pull request, with the new `tag`, `commit` and `version`. People who have the kit are offered it once the catalogue names it.

Find the commit of a tag:

```sh
git rev-parse 'v1.2.0^{commit}'
```

## Before you share

- [ ] It works from a clean clone, on a computer that is not yours.
- [ ] `description` says what it changes and runs.
- [ ] Each permission is used.
- [ ] It says something useful when a program, a login or a file is missing.
- [ ] There is a licence and a README, with a real picture.
- [ ] `hangar` in the manifest names the version it needs: `">=3.4.11"` for an extension.
