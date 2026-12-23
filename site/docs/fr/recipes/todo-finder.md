# Todo finder

Chaque TODO et FIXME du code, dans un panneau et en outil pour tes agents. Écrit en Python, sans rien à installer.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

![Un panneau en bas de la fenêtre liste les lignes TODO et FIXME du projet avec leurs fichiers](https://hangarai.dev/docs/img/recipes/todo-finder.webp)

[Télécharge le kit](https://hangarai.dev/docs/kits/todo-finder.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

- **Todo finder · Show** ouvre la liste.
- Demande à un agent de vider les TODO d’un fichier : il les trouve avec `code_todos`.

> **Note.** Il lui faut Python 3 et Git. Sous Windows, `main` doit être un `.exe` : voir [Un autre langage](https://hangarai.dev/docs/fr/guides/any-language.md).

## Le code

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

[Télécharge le kit](https://hangarai.dev/docs/kits/todo-finder.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

## Comment ça marche

- Le manifeste dit `"runtime": "executable"`. Hangar lance le fichier lui-même, qui a donc besoin de sa première ligne et du droit d’être exécuté.
- Hangar et le kit écrivent un objet JSON par ligne. [Le protocole](https://hangarai.dev/docs/fr/reference/protocol.md) a tous les messages.
- `host.ready` part quand tout est enregistré. Avant, le kit compte comme en train de démarrer.
- `seq` augmente à chaque vue : Hangar laisse tomber celle qui arrive en retard.
- Ce qui va sur `stderr` est dans le journal du kit. N’écris jamais autre chose sur la sortie standard.

## Fais-en le tien

- Cherche d’autres mots, ou seulement dans les fichiers changés sur cette branche.
