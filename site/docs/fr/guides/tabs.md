# Onglets

Un onglet est une page de ton kit, à côté des terminaux. Elle est isolée de l’ordinateur, et joint Hangar par quelques méthodes, chacune avec sa permission.

> **Note.** Un onglet est une page HTML. Il s’ouvre dans la fenêtre classique, Hangar v3. Hangar V4 n’affiche pas les onglets HTML. Depuis Hangar 3.4.14, son menu **Kits** le dit à côté d’eux. Pour dessiner dans V4, écris une [vue](https://hangarai.dev/docs/fr/guides/views.md) ou un [onglet natif](https://hangarai.dev/docs/fr/guides/native-tabs.md).

## Un premier onglet

Deux fichiers suffisent. Ce kit liste les agents du projet et demande à l’un où il en est.

`hangar-kit.json`

```json
{
  "schema": 1,
  "id": "team",
  "name": "Team",
  "description": "Who works on this project, and a button to ask how it goes.",
  "version": "1.0.0",
  "tabs": [
    {
      "id": "team",
      "title": "Team",
      "entry": "team.html",
      "permissions": ["panes.read", "panes.send"]
    }
  ]
}
```

`team.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Team</title>
    <link rel="stylesheet" href="/_hangar/kit.css" />
    <script src="/_hangar/kit.js"></script>
  </head>
  <body>
    <main class="kit-page">
      <ul id="team" class="kit-rows kit-rows--group"></ul>
      <p id="empty" class="kit-empty" hidden>No agent in this project yet.</p>
    </main>
    <script>
      const { call, on } = window.hangar;

      async function show() {
        const agents = (await call("panes.list")).filter((pane) => pane.agent !== "shell");
        document.getElementById("empty").hidden = agents.length > 0;
        document.getElementById("team").replaceChildren(...agents.map(row));
      }

      function row(pane) {
        const item = document.createElement("li");
        item.className = "kit-row";
        const name = document.createElement("span");
        name.className = "kit-row__main";
        name.textContent = `${pane.name} · ${pane.state ?? pane.agent}`;
        const ask = document.createElement("button");
        ask.className = "kit-btn kit-btn--small";
        ask.textContent = "How is it going?";
        ask.disabled = !pane.canSend;
        ask.onclick = () => call("panes.send", { pane: pane.name, text: "In one sentence: where are you at?" });
        item.append(name, ask);
        return item;
      }

      on("panes.changed", show);
      show();
    </script>
  </body>
</html>
```

Dans Hangar, ouvre **Réglages › Kits**, ajoute le dossier, puis active le kit sur un projet. Hangar montre ce que l’onglet demande, et la personne l’accepte. L’onglet s’ouvre ensuite depuis le menu **Kits** du projet ou depuis la palette.

- `kit.js` donne à la page `window.hangar` : `call` pour une [méthode](https://hangarai.dev/docs/fr/reference/tab-api.md#methods), `on` pour un [événement](https://hangarai.dev/docs/fr/reference/tab-api.md#events).
- `kit.css` lui donne l’allure de Hangar, dans le thème de la personne. [Toutes ses classes](https://hangarai.dev/docs/fr/reference/hangar-ui.md).
- Recharge l’onglet depuis sa barre après avoir changé un fichier.

## Ce que la page peut et ne peut pas faire

- Elle n’a **pas de réseau**. `fetch`, les images et les scripts venus d’ailleurs sont refusés. Les données passent par [`command.run`](https://hangarai.dev/docs/fr/reference/tab-api.md#declared-commands) ou [`loopback.fetch`](https://hangarai.dev/docs/fr/reference/tab-api.md#loopback.fetch).
- Elle n’a **pas de stockage** à elle : ni `localStorage`, ni cookies. Garde les choses avec [`data.write`](https://hangarai.dev/docs/fr/reference/tab-api.md#data.write).
- Elle n’ouvre ni fenêtre ni `alert`. Les scripts en ligne, les modules et WebAssembly tournent. `eval` non.
- Nomme tes fichiers avec des adresses relatives. Les seules absolues sont celles de Hangar, sous `/_hangar/`.
- Elle reste une seule page. Si elle part vers un autre document, Hangar la ferme jusqu’à ce que la personne recharge l’onglet.

## Donne-lui des paramètres

Un onglet peut prendre des valeurs de celui qui l’ouvre, comme le numéro d’un passage de CI. Déclare-les :

```json
{
  "id": "run",
  "title": "CI run",
  "entry": "run.html",
  "permissions": [],
  "params": {
    "run": { "description": "The number of the run", "pattern": "[0-9]+" }
  }
}
```

La page les demande avec `tab.params` :

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>CI run</title>
    <link rel="stylesheet" href="/_hangar/kit.css" />
    <script src="/_hangar/kit.js"></script>
  </head>
  <body>
    <main class="kit-page"><h1 id="title" class="kit-header__title"></h1></main>
    <script>
      async function show({ params }) {
        const title = params.run ? `Run ${params.run}` : "Which run?";
        document.getElementById("title").textContent = title;
        await window.hangar.call("tab.setTitle", { title });
      }
      window.hangar.on("tab.params", show);
      window.hangar.call("tab.params").then(show);
    </script>
  </body>
</html>
```

La personne ouvre un onglet sans paramètres : aie toujours quelque chose à montrer dans ce cas. Un onglet s’ouvre pour chaque jeu de paramètres. Avec `"singleton": true`, il n’y en a qu’un seul, et la page entend `tab.params` quand ils changent.

## Ouvre-le depuis un agent

Un agent voit les onglets du projet avec `kit_tab_list`, avec la description de chaque paramètre, et en ouvre un avec `kit_tab_open`. Ta page sait qui a demandé : `caller` dans `tab.params` est `{ pane }`, ou `null` pour la personne. Réponds avec `panes.send`.

Un [hook](https://hangarai.dev/docs/fr/guides/agents.md#open-a-tab-from-a-hook) peut aussi en ouvrir un.

## Ou écris-le en Rust

Un [onglet natif](https://hangarai.dev/docs/fr/guides/native-tabs.md) est du Rust compilé en WebAssembly. Hangar le dessine avec ses propres widgets, dans V4 et dans v3, avec les mêmes permissions et les mêmes méthodes.
