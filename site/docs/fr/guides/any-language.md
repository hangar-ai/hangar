# Une extension dans un autre langage

L’API Node.js est une couche mince par-dessus des lignes de JSON. Tout programme qui sait les lire et les écrire peut être une extension.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

## Le manifeste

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

`main` est un fichier du kit que le système sait lancer. Sur macOS et Linux, un script avec une ligne `#!` et le droit d’exécution suffit. Sur Windows, c’est un `.exe`.

Un kit qui doit tourner partout est plus simple en Node.js : un seul fichier marche sur les trois systèmes.

## La conversation

Hangar écrit un objet JSON par ligne sur ton entrée standard. Tu en écris un par ligne sur ta sortie standard. Il n’y a que trois formes.

| Qui | Ligne | Sens |
| --- | --- | --- |
| Toi | `{ "id": 7, "method": "board.get", "params": {} }` | Une question |
| Hangar | `{ "id": 7, "result": … }` ou `{ "id": 7, "error": "…" }` | Sa réponse |
| Hangar | `{ "event": "board.changed", "data": null }` | Quelque chose qui s’est passé |

La première ligne que tu reçois est l’événement `activate`. Déclare ce que tu as, puis envoie `host.ready`, en moins de 30 secondes.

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

## À surveiller

- **Vide le tampon à chaque ligne.** La plupart des langages retiennent ce qu’ils écrivent quand la sortie n’est pas un terminal.
- **N’écris rien d’autre sur la sortie standard.** Les journaux vont sur la sortie d’erreur.
- **Les identifiants sont complets** : `hello.say`, pas `say`. L’API Node.js ajoute l’identifiant du kit pour toi, le protocole non.
- **Numérote les versions d’une vue.** Chaque `views.update` porte un `seq` plus grand que le précédent.
- **Réponds à chaque `mcp.invoke`** avec `mcp.result`, et à chaque `commands.invoke` qui a un `token` avec `commands.result`. L’appelant attend.
- **Arrête-toi sur `deactivate`**, ou quand l’entrée se ferme. Tu as une demi-seconde.

La [référence du protocole](https://hangarai.dev/docs/fr/reference/protocol.md) a toutes les méthodes et tous les événements. La recette [Todo finder](https://hangarai.dev/docs/fr/recipes/todo-finder.md) est un kit complet en Python, avec une vue et un outil.
