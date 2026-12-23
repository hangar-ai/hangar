# An extension in another language

The Node.js API is a thin layer over lines of JSON. Any program that can read and write them can be an extension.

Needs the V4 preview, Hangar 3.4.11 or later.

## The manifest

`hangar-kit.json`

```json
{
  "schema": 3,
  "id": "hello",
  "name": "Hello",
  "description": "Says hello from Python.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "executable", "main": "main.py" }
}
```

`main` is a file of the kit that the system can run. On macOS and Linux, a script with a `#!` line and the right to execute will do. On Windows it is an `.exe`.

A kit that has to run everywhere is easier in Node.js: one file works on the three systems.

## The conversation

Hangar writes one JSON object a line on your standard input. You write one a line on your standard output. Three shapes are all there is.

| Who | Line | Meaning |
| --- | --- | --- |
| You | `{ "id": 7, "method": "board.get", "params": {} }` | A question |
| Hangar | `{ "id": 7, "result": … }` or `{ "id": 7, "error": "…" }` | Its answer |
| Hangar | `{ "event": "board.changed", "data": null }` | Something that happened |

The first line you get is the `activate` event. Register what you have, then send `host.ready`, within 30 seconds.

`main.py`

```py
#!/usr/bin/env python3
import json
import sys

last = 0


def send(method, **params):
    global last
    last += 1
    print(json.dumps({"id": last, "method": method, "params": params}), flush=True)


for line in sys.stdin:
    frame = json.loads(line)
    event, data = frame.get("event"), frame.get("data")
    if event == "activate":
        send("commands.register", id="hello.say", title="Hello · Say it")
        send("host.ready")
    elif event == "commands.invoke":
        send("window.notify", message="Hello from Python")
        if data["token"] is not None:
            send("commands.result", token=data["token"], value=None)
    elif event == "deactivate":
        break
```

## What to watch

- **Flush each line.** Most languages keep what they write when the output is not a terminal.
- **Write nothing else on standard output.** Logs go to standard error.
- **IDs are the full ones**: `hello.say`, not `say`. The Node.js API adds the kit’s ID for you, the protocol does not.
- **Number the versions of a view.** Each `views.update` carries a `seq` greater than the one before.
- **Answer every `mcp.invoke`** with `mcp.result`, and every `commands.invoke` that has a `token` with `commands.result`. The caller waits.
- **Stop at `deactivate`**, or when the input closes. You have half a second.

The [protocol reference](https://hangarai.dev/docs/reference/protocol.md) has every method and event. The [Todo finder](https://hangarai.dev/docs/recipes/todo-finder.md) recipe is a complete kit in Python, with a view and a tool.
