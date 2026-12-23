# Todo finder

Every TODO and FIXME of the code, in a panel and as a tool for your agents. Written in Python, with nothing to install.

Needs the V4 preview, Hangar 3.4.11 or later.

![A panel at the bottom of the window lists the TODO and FIXME lines of the project with their files](https://hangarai.dev/docs/img/recipes/todo-finder.webp)

[Download the kit](https://hangarai.dev/docs/kits/todo-finder.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

- **Todo finder · Show** opens the list.
- Ask an agent to clear the TODOs of a file: it finds them with `code_todos`.

> **Note.** It needs Python 3 and Git. On Windows, `main` has to be an `.exe`: see [Another language](https://hangarai.dev/docs/guides/any-language.md).

## The code

`todo-finder/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "todo-finder",
  "name": "Todo finder",
  "description": "Every TODO and FIXME of the project, for you and your agents.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "executable", "main": "main.py" }
}
```

`todo-finder/main.py`

```py
#!/usr/bin/env python3
"""A Hangar extension in Python: one JSON object a line, in and out."""
import json
import subprocess
import sys
import threading

lock = threading.Lock()
project = {}
last_id = 0


def send(method, params=None):
    """Asks Hangar for something. Its answer comes back with the same id."""
    global last_id
    with lock:
        last_id += 1
        print(json.dumps({"id": last_id, "method": method, "params": params or {}}), flush=True)
        return last_id


def find():
    """Every TODO and FIXME that git knows of: path, line, text."""
    done = subprocess.run(["git", "grep", "-nIE", r"\b(TODO|FIXME)\b"], cwd=project["cwd"],
                          stdin=subprocess.DEVNULL, capture_output=True, text=True, errors="replace")
    if done.returncode > 1:
        raise RuntimeError(done.stderr.strip())
    found = [line.split(":", 2) for line in done.stdout.splitlines()[:200]]
    return [{"path": path, "line": int(line), "text": text.strip()} for path, line, text in found]


def draw(todos):
    items = [{"title": todo["text"][:200], "sub": f'{todo["path"]}:{todo["line"]}', "mono": True} for todo in todos]
    return {"type": "page", "children": [
        {"type": "header", "title": f"{len(todos)} to do in the code",
         "actions": [{"type": "button", "label": "Refresh", "kind": "ghost", "onPress": 1}]},
        {"type": "list", "items": items} if items else {"type": "empty", "title": "Nothing left to do"},
    ]}


drawn = 1


def refresh():
    global drawn
    drawn += 1
    send("views.update", {"id": "todo-finder.list", "view": {"seq": drawn, "root": draw(find())}})


def heard(event, data):
    if event == "activate":
        project.update(data["workspace"])
        send("views.create", {"id": "todo-finder.list", "title": "To do", "slot": "bottomDock",
                              "view": {"seq": drawn, "root": draw(find())}})
        send("commands.register", {"id": "todo-finder.show", "title": "Todo finder · Show"})
        send("mcp.register", {"kind": "add", "name": "code_todos", "handler": True,
                              "description": "Every TODO and FIXME in this project’s code, with its file and line."})
        send("host.ready")
    elif event == "views.event":
        refresh()
    elif event == "commands.invoke":
        refresh()
        send("views.show", {"id": "todo-finder.list"})
        if data.get("token"):
            send("commands.result", {"token": data["token"], "value": None})
    elif event == "mcp.invoke":
        try:
            answer = {"value": find()}
        except Exception as error:
            answer = {"error": str(error)}
        send("mcp.result", {"token": data["token"], **answer})
    elif event == "deactivate":
        sys.exit(0)


for line in sys.stdin:
    frame = json.loads(line)
    if "event" in frame:
        try:
            heard(frame["event"], frame.get("data"))
        except Exception as error:
            if frame["event"] != "activate":
                raise
            send("host.failed", str(error))
    elif "error" in frame:
        print(f'request {frame["id"]}: {frame["error"]}', file=sys.stderr)
```

[Download the kit](https://hangarai.dev/docs/kits/todo-finder.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

## How it works

- The manifest says `"runtime": "executable"`. Hangar starts the file itself, so it needs its first line and the right to be run.
- Hangar and the kit write one JSON object a line. [The protocol](https://hangarai.dev/docs/reference/protocol.md) has every message.
- `host.ready` is sent once all is registered. Before it, the kit counts as starting.
- `seq` goes up at each view: Hangar drops one that comes late.
- What goes to `stderr` is in the kit’s log. Never `print` anything else to the standard output.

## Make it yours

- Look for other words, or only in the files changed on this branch.
