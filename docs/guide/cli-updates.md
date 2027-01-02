# Updating agent CLIs in HangarAI

[← Hangar](../../README.md) · [Guide](README.md) · [Privacy](privacy.md)

After the main window opens, Hangar checks the agent command-line tools (CLIs)
on this computer in the background. When there is an update Hangar can install, a
notice says so: click **Settings › Agents** in it, or dismiss it and open that
page later. It also tells you when your version of a tool limits what Hangar can do
with it. An update Hangar cannot install, a missing tool or a failed connection
raises no notice.

## What Hangar updates

The programs Hangar installed itself, on Linux, macOS and Windows. It knows them by
where their maker's installer puts them:

| Agent | Linux and macOS | Windows |
| --- | --- | --- |
| Claude Code | `~/.local/bin/claude` | `%USERPROFILE%\.local\bin\claude.exe` |
| Codex | `~/.local/bin/codex`, or `$CODEX_INSTALL_DIR` | `%LOCALAPPDATA%\Programs\OpenAI\Codex\bin\codex.exe`, or `%CODEX_INSTALL_DIR%` |
| Antigravity | `~/.local/bin/agy` | `%LOCALAPPDATA%\agy\bin\agy.exe` |
| OpenCode 2 | `~/.opencode/bin/opencode` | `%USERPROFILE%\.opencode\bin\opencode.exe` |

Claude Code and Antigravity update themselves with their own command. For Codex and
OpenCode, Hangar runs their maker's installer again, as it did the first time. On
Linux and macOS it also updates a Codex installed with npm.

A copy from winget, Homebrew, npm on Windows or a folder of your own is yours to
update, the way you installed it. The page shows its version and offers no button.

## Check and update

1. Open **Settings › Agents** in V4 or **Settings › General › Sessions**
   in the classic window. In **Agent CLI updates**, compare **Active** with
   **Available**. The first is the version Hangar found locally. The second
   comes from the publisher for that channel, or from Hangar for Harness.
   **Check again** gets fresh release information without installing anything.
2. Choose **Update** beside one agent or **Update all** for every eligible
   tool currently free. Each button starts the operation immediately.
   Hangar checks the installation and session status again before updating.
3. You can close Settings while the work runs. Reopen that page to see each
   result. If one update fails, the others can still finish. Follow the
   message, check again and retry the affected tool. If the update succeeded
   but the models could not be refreshed, the CLI is already updated.
   The previous model list remains available.

**Automatic updates** is off by default. Turn it on to let Hangar update
eligible tools at startup on this computer. If an automatic update is
deferred, Hangar can try once more when the affected sessions are closed
and the option is still on. A manual update gives no permission to update
at future launches. Both interfaces share this preference. Checking versions
is independent of it.

## When there is no Update button

- **Active session.** A pane in another workspace counts even when it is
  waiting for input. Hangar Harness also protects Claude Code, Codex and
  Antigravity while it is open. Finish your work, close the relevant panes
  and try again. Hangar leaves running agents alone.
- **Incompatible release.** Hangar skips a published version that fails
  its compatibility checks, including during **Update all**. Keep your
  current version if it works. If both versions have limited compatibility,
  choose a compatible release using the original package manager.
- **Not installed, custom command or preview build.** Hangar never installs
  a missing CLI here. It skips custom commands. Use the launcher or package
  manager you chose, then check again. If a tool was installed several ways,
  check which copy comes first on your PATH.
- **A copy Hangar did not install.** Use what installed it: winget, Homebrew,
  npm. For a Codex from npm, use the Node installation that owns the active
  executable.
- **OpenCode 1.** Moving to [OpenCode](opencode.md) 2 is a separate migration.
- **Hangar Harness.** Update Hangar itself. If the versions still differ,
  check which `hangar-harness` is first on your PATH.
  If the direct OpenAI API (`openai/…`) returns a 404 for a retired model,
  updating Codex cannot restore it. See [Hangar Harness](harness.md) to
  choose another model and continue the same conversation.
- **Offline or unknown version.** Check your connection or installation
  and choose **Check again**. An expired cached version cannot trigger an update.
- **Managed by your organization.** Hangar skips tools your organization
  disallows. Ask your administrator about the permitted agents.
