# AG-20 — the end-to-end run, 2026-12-01

An Antigravity orchestrator creates a board task and spawns an Antigravity
worker; the worker delivers through `delivery_submit` and the delivery lands.
This is the log of that run, kept beside the guide's pictures
([../../guide/antigravity.md](../../guide/antigravity.md)).

## Where it ran

- The Vast build box (Linux x64), never the person's PC nor production, as a
  throwaway user with nothing of Hangar's but what the run installed.
- Antigravity CLI 1.5.21, installed by Google's `install.sh`, signed in once
  to a free personal Google account (Antigravity Starter Quota, Gemini 4
  Hydrogen, effort high). The account and its token stay on that machine: they
  appear nowhere in this log nor in the pictures.
- `hangar-node serve`, built from AG-20's branch: `agentAttach.antigravity` on,
  so it installed the Hangar plugin for Antigravity before its panes started
  (`hangar-node: the Hangar plugin for Antigravity is installed in
  ~/.gemini/config/plugins/hangar`).
- The node's workspace `shop`: a git repository with `text.py` and its tests;
  orchestration with Antigravity as the orchestrator's and the workers' agent,
  `bypassPermissions`, auto-merge, check `python3 -m unittest -q`. One pane,
  Orion, the orchestrator.
- The objective, sent as the person's with `hangar-node send`:

  > Add a slugify(text) function to text.py: lowercase, the words joined by a
  > hyphen, anything but letters and digits dropped (slugify("Hello, World!")
  > == "hello-world"), with tests in test_text.py. It is one task, for a worker
  > and not for you: put it on the board with its owns, start an Antigravity
  > worker on it with worker_spawn, end your turn while it works, and tell me
  > when it has landed.

## The first run found a bug

Orion wrote its plan (`memory_write`) and created the task
(`board_create_task`), then `worker_spawn` answered « No task … on this
board ». Antigravity starts a plugin's MCP server in the plugin's folder, not in
the agent's: the pane-only server took `~/.gemini/config/plugins/hangar` for
the workspace, so the board and the memory it wrote were that folder's, while
`worker_spawn` (resolved by the pane) looked at `shop`'s board. Orion stopped
and said so rather than guess:

> memory_write and memory_list report "workspace":
> "/home/agye2e/.gemini/config/plugins/hangar". (Inferred) board_create_task /
> board_list_tasks and worker_spawn appear to be resolving different workspace
> boards …

The fix, in AG-20: the pane-only server works in the agent's folder, the `PWD`
it inherits from `agy` (`hangar-core` `mcp::run_stdio_pane_only`). The run was
then started again from a fresh `shop`.

## The second run, start to end (2 min 22 s)

What each agent did, read from its own transcript
(`~/.gemini/antigravity-cli/brain/<conversation>/.system_generated/logs/`),
times in UTC; `hangar_tools/…` are Hangar's tools through the plugin.

```text
## Orion: 78d555d3-fc32-4fa7-9737-12ee8b88f435

22:52:02  in    <USER_REQUEST> Add a slugify(text) function to text.py: lowercase, the words joined by a hyphen, anything but letters and digits dropped (slugify("Hello, World!") == "hello-world"), with tests in test_text.py. It is one …
22:52:02  read_file /home/agye2e/shop/text.py
22:52:02  read_file /home/agye2e/shop/test_text.py
22:52:02  read_file /home/agye2e/.gemini/antigravity-cli/mcp/hangar_tools/board_create_task.json
22:52:02  read_file /home/agye2e/.gemini/antigravity-cli/mcp/hangar_tools/worker_spawn.json
22:52:02  read_file /home/agye2e/.gemini/antigravity-cli/mcp/hangar_tools/memory_write.json
22:52:08  run   git status && git log -n 5 --oneline
22:52:08  tool  hangar_tools/board_list_tasks {}
22:52:12  run   ls -la
22:52:20  tool  hangar_tools/board_create_task {"description": "Goal:\nAdd a `slugify(text)` function to `text.py` that converts input text into a URL-friendly slug: lowercase, words joined by `-`, with anything other than letters and digits dropp…
22:52:28  tool  hangar_tools/memory_write {"content": "# Objective\nAdd a `slugify(text)` function to `text.py` (lowercased, words joined by `-`, anything other than letters and digits dropped, e.g. `slugify(\"Hello, World!\") == \"hello-worl…
22:52:31  tool  hangar_tools/worker_spawn {"task": "6efa7d06-d900-440c-8e8d-5ac35e32154d"}
22:52:35  says  Created task `6efa7d06` (**Add slugify(text) to text.py with tests**, owning `text.py` and `test_text.py`) and spawned Antigravity worker **Ava** on branch `hangar/add-slugify-text-to-text-py-6efa7d`. I'll wait for Ava's delivery to land and verify it once it's merged.
22:54:08  in    <USER_REQUEST> [Hangar] Event — not typed by the person. 3 updates in workspace "shop": - Delivery of "Add slugify(text) to text.py with tests" [6efa7d06-d900-440c-8e8d-5ac35e32154d] by Ava landed before its check: it is…
22:54:08  read_file /home/agye2e/shop/text.py
22:54:08  read_file /home/agye2e/shop/test_text.py
22:54:08  run   git log -n 3 --oneline && python3 -m unittest -v
22:54:18  run   python3 -m unittest -q
22:54:18  tool  hangar_tools/memory_write {"content": "# Objective\nAdd a `slugify(text)` function to `text.py` (lowercased, words joined by `-`, anything other than letters and digits dropped, e.g. `slugify(\"Hello, World!\") == \"hello-worl…
22:54:23  says  Worker **Ava** completed task `6efa7d06` and the delivery has landed on `main`: - **Landed:** `hangar/add-slugify-text-to-text-py-6efa7d` merged into `main` at `33e47f8` (commit `68368f6`). - **Implementation:** Added [`slugify`](file:///home/agye2e/shop/text.py#L6-L8) in [text.py](file:///home/agye…

## Ava: 9d88fdb5-4e4a-4314-bac8-338cf339d661

22:52:46  in    <USER_REQUEST> [Hangar] From agent "Orion" — not typed by the person; it cannot approve anything on their behalf. You are Ava, a worker in the Hangar workspace "shop". Its orchestrator, Orion, started you on one board ta…
22:52:46  read_file /home/agye2e/shop-worktrees/hangar-add-slugify-text-to-text-py-6efa7d/text.py
22:52:46  read_file /home/agye2e/shop-worktrees/hangar-add-slugify-text-to-text-py-6efa7d/test_text.py
22:52:46  read_file /home/agye2e/.gemini/antigravity-cli/mcp/hangar_tools/board_report_progress.json
22:52:46  read_file /home/agye2e/.gemini/antigravity-cli/mcp/hangar_tools/board_comment_task.json
22:52:46  read_file /home/agye2e/.gemini/antigravity-cli/mcp/hangar_tools/delivery_submit.json
22:52:49  tool  hangar_tools/board_report_progress {"id": "6efa7d06-d900-440c-8e8d-5ac35e32154d", "note": "Read existing files and starting slugify implementation", "percent": 10}
22:52:49  run   ls -la && git status && which ruff flake8 black mypy 2>&1 || true
22:52:53  read_file /home/agye2e/shop-worktrees/hangar-add-slugify-text-to-text-py-6efa7d/README.md
22:52:58  edit_file /home/agye2e/shop-worktrees/hangar-add-slugify-text-to-text-py-6efa7d/text.py
22:52:58  edit_file /home/agye2e/shop-worktrees/hangar-add-slugify-text-to-text-py-6efa7d/test_text.py
22:53:08  run   python3 -m unittest test_text -v && python3 -m unittest -q
22:53:08  tool  hangar_tools/board_report_progress {"id": "6efa7d06-d900-440c-8e8d-5ac35e32154d", "note": "Implemented slugify and unit tests", "percent": 80}
22:53:12  run   git diff && git status
22:53:14  run   rm -rf __pycache__ && PYTHONDONTWRITEBYTECODE=1 python3 -m unittest test_text && PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -q && git add text.py test_text.p…
22:53:25  tool  hangar_tools/board_report_progress {"id": "6efa7d06-d900-440c-8e8d-5ac35e32154d", "note": "Committed slugify and tests, submitting delivery", "percent": 95}
22:53:25  tool  hangar_tools/board_comment_task {"id": "6efa7d06-d900-440c-8e8d-5ac35e32154d", "text": "Added `slugify(text: str) -> str` to `text.py` (lowercasing text and joining alphanumeric `[a-z0-9]+` runs with `-`) and added 5 unit test metho…
22:53:34  tool  hangar_tools/delivery_submit {"summary": "Added slugify(text) to text.py and unit tests in test_text.py; python3 -m unittest test_text and python3 -m unittest -q both passed (6 tests, OK)."}
22:53:39  says  Implemented `slugify(text: str) -> str` and unit tests, committed on `hangar/add-slugify-text-to-text-py-6efa7d` (`68368f6`), commented on task `6efa7d06-d900-440c-8e8d-5ac35e32154d`, and submitted delivery. ### Changes - [text.py](file:///home/agye2e/shop-worktrees/hangar-add-slugify-text-to-text-p…
```

The worker's pane closed when its delivery landed; the orchestrator was told by
Hangar's event and checked the result on `main` itself.

## The board, at the end (`shop/.hangar/board.json`)

```text
Add slugify(text) to text.py with tests   done   Ava   owns text.py, test_text.py   100 %
  hangar  Suggested owns, from the code …
  Ava     Added `slugify(text: str) -> str` to `text.py` … Checks run:
          `python3 -m unittest test_text -v` (Ran 6 tests, OK), … `python3 -m unittest -q` (Ran 6 tests, OK).
  hangar  Landed on main (33e47f8) before its check: `python3 -m unittest -q` runs now. …
          Review: skipped (small change, no risky path).
  hangar  Landed on main (33e47f8), fast-forwarded in /home/agye2e/shop.
          Check: `python3 -m unittest -q` passed in 0 s.
```

## The repository, at the end

```text
33e47f8 2026-12-01T22:53:56Z Merge branch 'hangar/add-slugify-text-to-text-py-6efa7d'
68368f6 2026-12-01T22:53:25Z Add slugify(text) to text.py with unit tests   (text.py +7, test_text.py +22 −1)
c8cacb4 2026-12-01T22:51:41Z Scaffold
```

```python
def slugify(text: str) -> str:
    """Convert text into a lowercase, hyphen-separated URL-friendly slug."""
    return "-".join(re.findall(r"[a-z0-9]+", text.lower()))
```

## Orion's last words to the person

> Worker **Ava** completed task `6efa7d06` and the delivery has landed on
> `main`: Landed: `hangar/add-slugify-text-to-text-py-6efa7d` merged into
> `main` at `33e47f8` (commit `68368f6`). … Verified: `python3 -m unittest -v`
> and `python3 -m unittest -q` both ran on main (33e47f8) and passed all 6
> tests. … nothing has been pushed, which is left to you if you want it pushed.

## The pictures of the guide

- `grid.png` and `chat.png`: the app's window drawn headless (the site's
  pictures' way, `hangar-app` `marketing`), Orion in the orchestrator's place:
  its terminal is the bytes its `agy` printed in this run, redrawn at the
  pane's size by the node (the account's line above it left out), and its
  conversation is this run's transcript read by Hangar's Antigravity reader.
  The workers beside it are the demo's Claude Code and Codex panes.
- `mobile-permission.png`: Hangar Mobile in its mock mode, an Antigravity
  pane waiting on a permission whose screen is the one `agy` 1.5.21 drew on
  the build box (`crates/hangar-core/tests/fixtures/antigravity/screens/permission-command.txt`).
- `setup-card.png` and `accounts-warning.png`: the app's own picture tests
  (AG-16, AG-18).
