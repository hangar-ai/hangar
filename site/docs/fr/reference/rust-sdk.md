# SDK Rust

Ce que `hangar_kit_sdk` donne à un [onglet natif](https://hangarai.dev/docs/fr/guides/native-tabs.md). Son code est sur [hangar-ai/kit-sdk](https://github.com/hangar-ai/kit-sdk).

`use hangar_kit_sdk::prelude::*;` apporte ce dont un onglet a d’habitude besoin. `export_kit!(MyTab);`, une fois dans la crate, donne au module ce que Hangar cherche.

## Le trait `Kit`

| Membre | Ce qu’il fait |
| --- | --- |
| `type Message` | Ce qu’on dit à `update`. Il est cloné à chaque appui : garde-le petit. |
| `init(start, cx)` | Fait l’état, et les premiers appels. |
| `update(&mut self, message, cx)` | Répond à un message. |
| `view(&self)` | Dessine toute la page. |
| `subscriptions(&self)` | Ce qu’il veut entendre. Rien si elle est absente. |

### `Start`

| Champ | Ce que c’est |
| --- | --- |
| `abi` | La version du contrat, `1`. |
| `hangar` | La version de Hangar. |
| `kit` | Son `id`, son `name` et sa `version`. |
| `tab` | Son `id`, ses `params`, et son `caller` : le panneau qui l’a demandé, s’il y en a un. |
| `theme` | `scheme`, `dark` ou `light`, et `locale`, `en` ou `fr`. |
| `permissions` | Ce que la personne a accepté, au démarrage de l’onglet. |
| `visible` | Si l’onglet est à l’écran. |
| `utc_offset` | Le fuseau de la personne au démarrage, en minutes à l’est d’UTC. |

## Appels

```rust
Message::Save => {
    let note = api::DataWrite {
        path: "note.txt".into(),
        text: self.text.clone(),
    };
    cx.call(note, Message::Saved);
}
```

`cx.call(request, message)` demande, et `message` fait le tien de la réponse, un `Result`. Les demandes, dans `api`, sont les méthodes de l’[API des onglets](https://hangarai.dev/docs/fr/reference/tab-api.md#methods), avec les mêmes permissions, limites et erreurs :

| Demande | Méthode | Réponse |
| --- | --- | --- |
| `PanesList` | `panes.list` | `Vec<Pane>` |
| `PanesSend { pane, text }` | `panes.send` | `Queued` |
| `WorkspaceInfo` | `workspace.info` | `Workspace` |
| `FilesRead { path }` | `files.read` | `String` |
| `FilesReadBinary { path }` | `files.readBinary` | `BinaryFile` |
| `FilesList { path, pattern }` | `files.list` | `FileListing` |
| `FilesWrite { path, text, expected }` | `files.write` | `Done` |
| `FilesWriteBinary { path, base64 }` | `files.writeBinary` | `Done` |
| `DataRead { path }` | `data.read` | `DataText` |
| `DataWrite { path, text }` | `data.write` | `Done` |
| `LoopbackFetch { port, path, method, body, timeout_ms }` | `loopback.fetch` | `LoopbackAnswer` |
| `CommandRun { name, args }` | `command.run` | `CommandAnswer` |
| `PreviewShow { path }` | `preview.show` | `Shown` |
| `Notify { title, body }` | `notify` | `()` |
| `TabParams` | `tab.params` | `TabParamsAnswer` |
| `TabSetTitle { title }` | `tab.setTitle` | `Done` |
| `TabSetBadge { state, text }` | `tab.setBadge` | `Done` |

Sept autres n’existent que pour un onglet natif :

| Demande | Demande la permission | Ce qu’elle fait |
| --- | --- | --- |
| `Toast { message, kind, action }` | – | Un message au pied de l’onglet, pendant 4 secondes. Une erreur reste. Répond `ToastClosed` : si son `action` a été pressée. 30 par minute. |
| `Confirm { message, confirm, cancel, danger }` | – | Une question à la place de la page. Répond un `bool`. Une à la fois : une deuxième est `busy`. |
| `CopyText { text }` | – | Remplit le presse-papiers, 1 Mo au plus. Seulement depuis un clic ou une touche. |
| `FilesPick { title, extensions }` | `files.read` | Le sélecteur de fichiers du système. Seulement depuis un clic ou une touche. Répond `Picked` : un `path` du projet, ou une image `held` de 10 Mo au plus venue d’ailleurs. |
| `PasteImage` | – | L’image du presse-papiers, `held` par l’onglet. Seulement depuis un clic ou une touche. |
| `CanvasExport { path, width, height, … }` | `files.write` | Écrit un canevas dans un nouveau `.png` du projet. `CanvasExport::of(&canvas, path)` prend ce qu’un canevas montre. |
| `ImageSize { source }` | celle de la source | La largeur et la hauteur d’une image, en pixels. |

Un onglet garde 8 images au plus, jusqu’à son arrêt. La plus ancienne part d’abord.

`error.is(KitError::DENIED)` compare le code d’un refus. Les codes sont [ceux d’un onglet](https://hangarai.dev/docs/fr/reference/tab-api.md#errors).

## `Context`

Ce que `init` et `update` reçoivent en `cx`. Tout se passe une fois qu’elles ont rendu la main.

| Méthode | Ce qu’elle fait |
| --- | --- |
| `call(request, message)` | Appelle Hangar. |
| `call_quietly(request)` | Appelle Hangar, et ne note qu’un refus. |
| `call_raw(method, params, message)` | Appelle une méthode par son nom, en JSON : une que ce SDK ne connaît pas encore. |
| `toast(kind, message)` | Dit ce qui vient de se passer. |
| `confirm(question, message)` | Demande à la personne. Un appel refusé est un non. |
| `copy(text)` | Remplit le presse-papiers, depuis un clic ou une touche. |
| `after(key, delay, message)` | Envoie un message plus tard, 100 ms au moins. La même clé relance l’attente. |
| `cancel(key)` | Abandonne cette attente. |
| `focus(id)` | Met le clavier dans un champ. |
| `scroll_to_line(id, line)` | Montre une ligne d’un journal, à partir de 0. |
| `scroll_to(id, y)`, `scroll_to_end(id)` | Fait défiler un `scroll`. |
| `cursor_to(id, line, column)` | Déplace le curseur d’une zone de texte, à partir de 1. |
| `now()` | L’heure, en millisecondes depuis 1970, UTC. |
| `utc_offset()` | Le fuseau de la personne au démarrage, en minutes. |
| `is_gesture()` | Si cette mise à jour répond à un clic ou à une touche. |

Pour enregistrer quand la personne a fini de taper :

```rust
cx.after("save", Duration::from_millis(1500), Message::Save);
```

Pour demander avant d’effacer quelque chose :

```rust
let question = api::Confirm {
    message: "Erase the note?".into(),
    confirm: Some("Erase".into()),
    cancel: None,
    danger: true,
};
cx.confirm(question, Message::Erased);
```

## `Subscriptions`

```rust
Subscriptions::none()
    .shortcut("mod+s", Message::Save)
    .theme(Message::Theme)
```

| Méthode | Ce qu’elle écoute |
| --- | --- |
| `every(id, period, message)` | Un minuteur, 100 ms au plus court. |
| `panes_changed(message)` | Un panneau s’est ouvert, fermé ou a changé. Demande `panes.read`. |
| `tab_params(message)` | L’onglet a été redemandé, ou un `singleton` a de nouveaux paramètres. |
| `theme(message)` | Le thème ou la langue a changé. |
| `visibility(message)` | L’onglet est arrivé à l’écran, ou l’a quitté. |
| `shortcut(keys, message)` | Des touches pressées dans l’onglet. |
| `event(name, message)` | Un événement par son nom, en JSON. |

`mod` est Ctrl, ou Cmd sur macOS. Écris `mod+shift+z`, `alt+left`, `escape` ou `f5` : un caractère, ou l’un de `enter`, `escape`, `tab`, `space`, `backspace`, `delete`, `up`, `down`, `left`, `right`, `pageup`, `pagedown`, `home`, `end` et `f1` à `f12`. Une touche dont un champ se sert reste au champ.

## Widgets

Chaque fonction fait un [widget](https://hangarai.dev/docs/fr/reference/widgets.md), et chaque autre champ du widget est une méthode du même nom en `snake_case` : `button("Save").primary().small()`. `col![…]`, `row![…]` et `page![…]` prennent des enfants de sortes différentes. Finis par `.into()` pour avoir un `Element`.

| Fonction | Widget |
| --- | --- |
| `column(children)` | [`column`](https://hangarai.dev/docs/fr/reference/widgets.md#column) |
| `row(children)` | [`row`](https://hangarai.dev/docs/fr/reference/widgets.md#row) |
| `grid(children)` | [`grid`](https://hangarai.dev/docs/fr/reference/widgets.md#grid) |
| `scroll(child)` | [`scroll`](https://hangarai.dev/docs/fr/reference/widgets.md#scroll) |
| `split(first, second)` | [`split`](https://hangarai.dev/docs/fr/reference/widgets.md#split) |
| `container(child)` | [`container`](https://hangarai.dev/docs/fr/reference/widgets.md#container) |
| `page(children)` | [`page`](https://hangarai.dev/docs/fr/reference/widgets.md#page) |
| `bar(children)` | [`bar`](https://hangarai.dev/docs/fr/reference/widgets.md#bar) |
| `space()` | [`space`](https://hangarai.dev/docs/fr/reference/widgets.md#space) |
| `fill()` | [`space`](https://hangarai.dev/docs/fr/reference/widgets.md#space) |
| `divider()` | [`divider`](https://hangarai.dev/docs/fr/reference/widgets.md#divider) |
| `tooltip(child, text)` | [`tooltip`](https://hangarai.dev/docs/fr/reference/widgets.md#tooltip) |
| `text(text)` | [`text`](https://hangarai.dev/docs/fr/reference/widgets.md#text) |
| `spans(spans)` | [`spans`](https://hangarai.dev/docs/fr/reference/widgets.md#spans) |
| `span(text)` | [`spans`](https://hangarai.dev/docs/fr/reference/widgets.md#spans) |
| `pre(text)` | [`pre`](https://hangarai.dev/docs/fr/reference/widgets.md#pre) |
| `log_lines(lines)` | [`log`](https://hangarai.dev/docs/fr/reference/widgets.md#log) |
| `log_line(text)` | [`log`](https://hangarai.dev/docs/fr/reference/widgets.md#log) |
| `key_value(pairs)` | [`keyValue`](https://hangarai.dev/docs/fr/reference/widgets.md#keyvalue) |
| `header(title)` | [`header`](https://hangarai.dev/docs/fr/reference/widgets.md#header) |
| `section(title, children)` | [`section`](https://hangarai.dev/docs/fr/reference/widgets.md#section) |
| `list(items)` | [`list`](https://hangarai.dev/docs/fr/reference/widgets.md#list) |
| `item(title)` | [`list`](https://hangarai.dev/docs/fr/reference/widgets.md#list) |
| `table(columns, rows)` | [`table`](https://hangarai.dev/docs/fr/reference/widgets.md#table) |
| `table_column(title)` | [`table`](https://hangarai.dev/docs/fr/reference/widgets.md#table) |
| `table_row(cells)` | [`table`](https://hangarai.dev/docs/fr/reference/widgets.md#table) |
| `cell(content)` | [`table`](https://hangarai.dev/docs/fr/reference/widgets.md#table) |
| `tree(id, nodes)` | [`tree`](https://hangarai.dev/docs/fr/reference/widgets.md#tree) |
| `tree_node(id, label)` | [`tree`](https://hangarai.dev/docs/fr/reference/widgets.md#tree) |
| `tabs(tabs, selected)` | [`tabs`](https://hangarai.dev/docs/fr/reference/widgets.md#tabs) |
| `tab_item(id, label)` | [`tabs`](https://hangarai.dev/docs/fr/reference/widgets.md#tabs) |
| `empty(title)` | [`empty`](https://hangarai.dev/docs/fr/reference/widgets.md#empty) |
| `loading(title)` | [`empty`](https://hangarai.dev/docs/fr/reference/widgets.md#empty) |
| `failed(title)` | [`empty`](https://hangarai.dev/docs/fr/reference/widgets.md#empty) |
| `denied(title)` | [`empty`](https://hangarai.dev/docs/fr/reference/widgets.md#empty) |
| `banner(kind, text)` | [`banner`](https://hangarai.dev/docs/fr/reference/widgets.md#banner) |
| `button(label)` | [`button`](https://hangarai.dev/docs/fr/reference/widgets.md#button) |
| `icon_button(icon, name)` | [`button`](https://hangarai.dev/docs/fr/reference/widgets.md#button) |
| `link(label)` | [`link`](https://hangarai.dev/docs/fr/reference/widgets.md#link) |
| `menu(items)` | [`menu`](https://hangarai.dev/docs/fr/reference/widgets.md#menu) |
| `menu_item(id, label)` | [`menu`](https://hangarai.dev/docs/fr/reference/widgets.md#menu) |
| `separator()` | [`menu`](https://hangarai.dev/docs/fr/reference/widgets.md#menu) |
| `text_input(placeholder, value)` | [`textInput`](https://hangarai.dev/docs/fr/reference/widgets.md#textinput) |
| `text_area(id, value)` | [`textArea`](https://hangarai.dev/docs/fr/reference/widgets.md#textarea) |
| `search(placeholder, value)` | [`search`](https://hangarai.dev/docs/fr/reference/widgets.md#search) |
| `select(options, selected)` | [`select`](https://hangarai.dev/docs/fr/reference/widgets.md#select) |
| `select_option(value, label)` | [`select`](https://hangarai.dev/docs/fr/reference/widgets.md#select), [`radio`](https://hangarai.dev/docs/fr/reference/widgets.md#radio) |
| `radio(options, selected)` | [`radio`](https://hangarai.dev/docs/fr/reference/widgets.md#radio) |
| `checkbox(label, checked)` | [`checkbox`](https://hangarai.dev/docs/fr/reference/widgets.md#checkbox) |
| `switch(label, on)` | [`switch`](https://hangarai.dev/docs/fr/reference/widgets.md#switch) |
| `filter(label, pressed)` | [`filter`](https://hangarai.dev/docs/fr/reference/widgets.md#filter) |
| `chip(label)` | [`chip`](https://hangarai.dev/docs/fr/reference/widgets.md#chip) |
| `state_label(status, label)` | [`state`](https://hangarai.dev/docs/fr/reference/widgets.md#state) |
| `glyph(status, label)` | [`glyph`](https://hangarai.dev/docs/fr/reference/widgets.md#glyph) |
| `progress(value)` | [`progress`](https://hangarai.dev/docs/fr/reference/widgets.md#progress) |
| `icon(icon)` | [`icon`](https://hangarai.dev/docs/fr/reference/widgets.md#icon) |
| `kit_image(path)` | [`image`](https://hangarai.dev/docs/fr/reference/widgets.md#image) |
| `data_image(path)` | [`image`](https://hangarai.dev/docs/fr/reference/widgets.md#image) |
| `file_image(path)` | [`image`](https://hangarai.dev/docs/fr/reference/widgets.md#image) |
| `held_image(id)` | [`image`](https://hangarai.dev/docs/fr/reference/widgets.md#image) |
| `canvas(id, width, height)` | [`canvas`](https://hangarai.dev/docs/fr/reference/widgets.md#canvas) |
| `swatch(ink, label)` | [`swatch`](https://hangarai.dev/docs/fr/reference/widgets.md#swatch) |
| `line_mark(line, kind)` | [`textArea`](https://hangarai.dev/docs/fr/reference/widgets.md#textarea) |
| `sparkline(values)` | [`sparkline`](https://hangarai.dev/docs/fr/reference/widgets.md#sparkline) |
| `bars(bars)` | [`bars`](https://hangarai.dev/docs/fr/reference/widgets.md#bars) |
| `bar_item(label, value)` | [`bars`](https://hangarai.dev/docs/fr/reference/widgets.md#bars) |

### Ce qu’un widget envoie

| Méthode | Sur | Donne |
| --- | --- | --- |
| `on_press(message)`, `on_press_maybe(option)` | Bouton, lien, ligne d’une liste, filtre, morceau de texte, pastille | Ton message. `None` le dessine désactivé. |
| `on_input(f)` | Champ, zone de texte, recherche | Tout le texte. |
| `on_submit(message)` | Champ, recherche | Ton message, sur Entrée. |
| `on_clear(message)` | Recherche | Ton message, depuis son bouton d’effacement. |
| `on_toggle(f)` | Case à cocher, interrupteur | Le nouvel état. |
| `on_select(f)` | Liste déroulante, boutons radio, onglets, menu, arbre | La valeur ou l’id choisis. |
| `on_open(message)` | Menu | Ton message, quand il s’ouvre. |
| `on_row(f)`, `on_sort(f)` | Tableau | Le rang d’une ligne, ou l’ordre demandé. |
| `on_range(f)` | Journal donné par morceaux | Les lignes à donner ensuite, avec `.window(first, total)`. |
| `on_draw(f)`, `on_point(f)`, `on_fit(f)` | Canevas | Le tracé, le point pressé, l’échelle. |

`element.map(f)` change les messages d’une partie en ceux d’une page plus grande.

## Mots et formats

```rust
let strings = Strings::new(&start.theme.locale)
    .add(
        "en",
        &[
            ("title", "Note"),
            ("chars_one", "{n} character"),
            ("chars_other", "{n} characters"),
        ],
    )
    .add(
        "fr",
        &[
            ("title", "Note"),
            ("chars_one", "{n} caractère"),
            ("chars_other", "{n} caractères"),
        ],
    );
```

`Strings` garde les mots de l’onglet. Une clé qui manque dans une langue est prise en anglais.

| Fonction | Ce qu’elle donne |
| --- | --- |
| `t(key)` | Les mots. |
| `tv(key, vars)` | Les mots, `{name}` rempli. |
| `tn(key, n, vars)` | `key_one` ou `key_other`, selon le nombre. |
| `set_locale(locale)`, `locale()` | La langue à parler. |
| `format::number(value, decimals, locale)` | `1,204.5` |
| `format::duration(ms, locale)` | `2 min 5 s` |
| `format::bytes(size, locale)` | `15 KB` |
| `format::since(at, now, offset, locale)` | `5 min ago` |
| `format::clock(at, offset, seconds)` | `21:14` |
| `format::date(at, now, offset, locale)` | `Oct 31, 09:14 PM` |
| `format::local_time(at, offset)` | Les parties d’une date, dans le fuseau de la personne. |
| `format::parse_iso(text)` | Une date comme `2026-10-31T21:14:56Z`, en millisecondes. |

`console::debug`, `info`, `warn` et `error` écrivent dans le journal de l’onglet. Hangar garde 200 lignes et montre les dernières quand l’onglet s’arrête. N’y mets jamais un secret.

## Tests

```rust
#[test]
fn a_note_is_saved_once_the_person_stops_typing() {
    let mut tab = Harness::<Notes>::new(testing::start().grant(["data.read", "data.write"]));
    tab.reply_to(
        "data.read",
        Err(KitError::new(KitError::NOT_FOUND, "no such file")),
    );
    tab.type_into("note", "Ship it");
    assert!(tab.shows("7 characters") && tab.waits("save"));
    tab.elapse("save");
    let sent = tab.reply_to("data.write", Ok(json!({})));
    assert_eq!(sent.params["text"], "Ship it");
}
```

`Harness`, dans `hangar_kit_sdk::testing`, panique quand un bouton ou un appel n’existe pas.

| Méthode | Ce qu’elle fait |
| --- | --- |
| `Harness::new(start)` | Démarre l’onglet. `testing::start()` prend `.grant([…])`, `.param(name, value)`, `.locale(…)`, `.utc_offset(…)` et `.caller(…)`, avec `StartExt`. |
| `shows(text)`, `texts()`, `view()` | Ce que dit la page. |
| `press(label)`, `type_into(name, text)`, `toggle(label, on)`, `choose(name, value)`, `open_menu(name)` | Se sert d’un widget, comme la personne. |
| `draw(id, mark)`, `point(id, point)` | Dessine sur un canevas, ou appuie dessus. |
| `range(id, start, end)` | Fait défiler un journal vers des lignes qu’il n’a pas. |
| `shortcut(keys)` | Presse un raccourci. |
| `calls()`, `methods()` | Les appels qui attendent une réponse. |
| `reply_to(method, answer)`, `reply(id, answer)` | Répond à l’un d’eux. |
| `timer(id)`, `elapse(key)`, `waits(key)` | Déclenche un minuteur ou un `after`, ou dit s’il attend. |
| `event(name, data)` | Envoie un événement. |
| `subscriptions()`, `take_operations()` | Ce que l’onglet écoute, et ce qu’il a demandé à la page. |
| `ui(handler, value)`, `ui_from(view, handler, value)` | Se sert d’une réaction par son numéro. |
| `kit()` | L’état de l’onglet. |
| `testing::set_now(ms)`, `testing::take_logs()` | Règle l’horloge, lit le journal. |

## Limites

| Quoi | Limite |
| --- | --- |
| Le module | 64 Mo |
| La mémoire | 128 Mo par onglet |
| `init` | 1 seconde |
| `update`, `view` | 250 ms chacune |
| Un message, dans un sens ou l’autre | 4 Mo |
| Les appels qui attendent | 16 |
| Les minuteurs, `after` compris | 16, toutes les 100 ms au plus court |
| Le journal | 200 lignes de 4 Ko |
| Un canevas exporté | 8 192 de côté, 5 000 tracés, 200 000 points |

Un onglet dont les mises à jour et les dessins occupent Hangar plus de la moitié du temps, passé un pic de 1,5 seconde, est arrêté aussi.

Il n’y a ni fichier, ni réseau, ni thread, ni horloge, ni environnement dans le module. Tout passe par un appel.

## Sans le SDK

Tout langage qui fait un module WebAssembly peut écrire un onglet. Les messages sont du JSON en UTF-8.

| Export | Type | Ce qu’il fait |
| --- | --- | --- |
| `memory` | memory | Sa mémoire : une seule, 32 bits. |
| `hangar_abi_version` | `() -> i32` | `1`. Appelé d’abord. |
| `hangar_alloc` | `(len: i32) -> i32` | La place d’un message de Hangar. |
| `hangar_init` | `(ptr: i32, len: i32) -> i64` | Un départ en entrée, une sortie en réponse. |
| `hangar_update` | `(ptr: i32, len: i32) -> i64` | Une entrée, une sortie en réponse. |
| `hangar_view` | `() -> i64` | La page. |

| Import, depuis `hangar` | Type | Ce qu’il fait |
| --- | --- | --- |
| `log` | `(level: i32, ptr: i32, len: i32)` | Une ligne du journal : 0 debug, 1 info, 2 warn, 3 error, 4 panic. |
| `now` | `() -> i64` | Les millisecondes depuis 1970, UTC. |

Une réponse `i64` est `ptr << 32 | len`. Hangar la copie avant son prochain appel. Ce que Hangar écrit appartient au module, qui le libère.

Le départ :

```json
{
  "abi": 1,
  "hangar": "3.4.11",
  "kit": { "id": "team-native", "name": "Team", "version": "1.0.0" },
  "tab": { "id": "team", "params": {}, "caller": null },
  "theme": { "scheme": "dark", "locale": "en" },
  "permissions": ["panes.read", "panes.send"],
  "visible": true,
  "utcOffset": 60
}
```

Les entrées. Ignore un `type` que tu ne connais pas.

```json
{ "type": "ui", "view": 7, "handler": 3, "value": { "text": "hello" } }
```

```json
{ "type": "reply", "id": 12, "result": [] }
```

```json
{ "type": "reply", "id": 13, "error": { "code": "denied", "message": "this tab was not granted panes.send" } }
```

```json
{ "type": "timer", "id": "poll" }
```

```json
{ "type": "event", "name": "panes.changed", "data": {} }
```

```json
{ "type": "shortcut", "keys": "mod+s" }
```

Une sortie. Laisse de côté ce qui ne change pas.

```json
{
  "calls": [{ "id": 12, "method": "panes.list", "params": {} }],
  "subscriptions": {
    "events": ["panes.changed"],
    "timers": [{ "id": "poll", "everyMs": 1000 }],
    "shortcuts": ["mod+s"]
  },
  "operations": [
    { "type": "focus", "id": "note" },
    { "type": "scrollTo", "id": "job", "line": 340 },
    { "type": "cursorTo", "id": "editor", "line": 12, "column": 1 }
  ]
}
```

Une page. `seq` revient dans `view` avec ce que fait la personne, et une réaction est un numéro à toi.

```json
{
  "seq": 7,
  "root": { "type": "page", "children": [{ "type": "header", "title": "Team" }] }
}
```
