# Widgets

De quoi est faite une [vue](https://hangarai.dev/docs/fr/guides/views.md). Tu donnes un arbre d’objets simples, et Hangar le dessine avec ses propres contrôles, dans le thème de la personne.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

Chaque image ci-dessous est l’exemple qui la suit, dessiné par Hangar.

- Un champ marqué « obligatoire » doit être là. Les autres disent ce qu’ils valent quand tu les laisses de côté.
- Un champ qui commence par `on` prend un nombre de ton choix. Quand la personne agit, ton listener reçoit `{ handler, value }` avec ce nombre : voir [Vues](https://hangarai.dev/docs/fr/guides/views.md#answer-the-person).
- Un `type` que Hangar ne connaît pas ne dessine rien, donc un kit écrit pour un Hangar plus récent s’ouvre quand même. Un champ avec une mauvaise valeur fait refuser toute la vue, et dit lequel.

## Mise en page

### `column`

Des widgets de haut en bas. La plupart des vues commencent par là.

![Le widget column de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/column.webp)

```js
{
  type: 'column', spacing: 8, children: [
    { type: 'text', text: 'Release 2.4', weight: 'semibold' },
    { type: 'text', text: '3 tasks left before the build', tone: 'muted' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `children` | widgets | Les widgets à l’intérieur, dans l’ordre. |
| `spacing` | nombre | L’écart entre deux enfants, en pixels. |
| `padding` | [Padding](#padding) | L’espace à l’intérieur des bords. |
| `align` | [Align](#align), `start` par défaut | Où se placent les enfants de gauche à droite. |
| `width` | [Length](#length) | Sa largeur. |
| `height` | [Length](#length) | Sa hauteur. |

### `row`

Des widgets de gauche à droite.

![Le widget row de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/row.webp)

```js
{
  type: 'row', spacing: 8, align: 'center', children: [
    { type: 'glyph', status: 'running', label: 'Running' },
    { type: 'text', text: 'Build the installer' },
    { type: 'space', width: 'fill' },
    { type: 'button', label: 'Stop', onPress: 1 }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `children` | widgets | Les widgets à l’intérieur, dans l’ordre. |
| `spacing` | nombre | L’écart entre deux enfants, en pixels. |
| `padding` | [Padding](#padding) | L’espace à l’intérieur des bords. |
| `align` | [Align](#align), `start` par défaut | Où se placent les enfants de haut en bas. `center` convient à une ligne de contrôles. |
| `wrap` | vrai ou faux | Les enfants qui ne tiennent pas passent à la ligne. |
| `width` | [Length](#length) | Sa largeur. |
| `height` | [Length](#length) | Sa hauteur. |

### `grid`

Des widgets en colonnes égales. Donne un nombre de colonnes, ou la largeur minimale d’une colonne, et Hangar en met autant que possible.

![Le widget grid de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/grid.webp)

```js
{
  type: 'grid', minWidth: 120, spacing: 8, children: [
    { type: 'container', surface: 'card', border: true, radius: 8, padding: 12, child: { type: 'text', text: 'Todo · 7' } },
    { type: 'container', surface: 'card', border: true, radius: 8, padding: 12, child: { type: 'text', text: 'Doing · 3' } },
    { type: 'container', surface: 'card', border: true, radius: 8, padding: 12, child: { type: 'text', text: 'Done · 24' } }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `children` | widgets | Les widgets à l’intérieur, dans l’ordre. |
| `columns` | nombre | Le nombre de colonnes. |
| `minWidth` | nombre | La largeur minimale d’une colonne, en pixels. Sert quand `columns` est absent. |
| `spacing` | nombre | L’écart entre deux enfants, en pixels. |

### `scroll`

Une partie qui défile. Le dock et l’inspecteur ne font pas défiler ta vue : mets dedans ce qui peut grandir.

![Le widget scroll de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/scroll.webp)

```js
{
  type: 'scroll', id: 'names', height: { px: 96 }, child: {
    type: 'column', spacing: 6, children: [
      'auth.rs', 'billing.rs', 'cache.rs', 'delivery.rs', 'events.rs', 'files.rs', 'graph.rs'
    ].map(text => ({ type: 'text', text, mono: true }))
  }
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `id` | texte | Son nom dans la vue, pour que Hangar garde son état entre deux mises à jour. |
| `child` | widget, obligatoire | Le widget à l’intérieur. |
| `axis` | [Axis](#axis), `vertical` par défaut | Le sens du défilement. |
| `width` | [Length](#length) | Sa largeur. |
| `height` | [Length](#length) | Sa hauteur. `fill` par défaut. |
| `stickToEnd` | vrai ou faux | Reste à la fin quand du contenu s’ajoute, comme un journal. |

### `split`

Deux parties qui se partagent la place.

![Le widget split de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/split.webp)

```js
{
  type: 'split', axis: 'horizontal', ratio: 0.35,
  first: { type: 'text', text: 'Files' },
  second: { type: 'text', text: 'What the chosen file holds', tone: 'muted' }
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `first` | widget, obligatoire | La première partie. |
| `second` | widget, obligatoire | L’autre partie. |
| `axis` | [Axis](#axis), `vertical` par défaut | `horizontal` les met côte à côte, `vertical` l’une au-dessus de l’autre. |
| `ratio` | nombre | La part de la première, de 0,1 à 0,9. 0,5 par défaut. |

### `container`

Un widget sur une surface, avec une marge intérieure, un bord et des coins arrondis.

![Le widget container de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/container.webp)

```js
{
  type: 'container', surface: 'card', border: true, radius: 8, padding: 14,
  child: { type: 'text', text: 'The night build passed in 4 min 12 s.' }
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `child` | widget, obligatoire | Le widget à l’intérieur. |
| `padding` | [Padding](#padding) | L’espace à l’intérieur des bords. |
| `surface` | [Surface](#surface), `none` par défaut | Sur quoi il est dessiné. |
| `border` | vrai ou faux | Un filet autour. |
| `radius` | nombre | Ses coins, en pixels. |
| `width` | [Length](#length) | Sa largeur. |
| `height` | [Length](#length) | Sa hauteur. |
| `alignX` | [Align](#align), `start` par défaut | Où se place le widget de gauche à droite. |
| `alignY` | [Align](#align), `start` par défaut | Où se place le widget de haut en bas. |

### `page`

La colonne d’un panneau entier, avec ses marges, qui défile d’un bloc. Le plus court chemin vers une vue de dock propre.

![Le widget page de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/page.webp)

```js
{
  type: 'page', children: [
    { type: 'header', title: 'Release 2.4' },
    { type: 'text', text: 'Three tasks left before the build.', tone: 'muted' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `children` | widgets | Les widgets à l’intérieur, dans l’ordre. |
| `fill` | vrai ou faux | La page garde la hauteur de son panneau et ne défile pas : mets un `scroll` dedans. |

### `bar`

Une ligne de contrôles en haut d’une page, ou en bas.

![Le widget bar de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/bar.webp)

```js
{
  type: 'bar', children: [
    { type: 'filter', label: 'Open', count: '7', pressed: true, onPress: 1 },
    { type: 'filter', label: 'Mine', count: '2', onPress: 2 },
    { type: 'space', width: 'fill' },
    { type: 'button', label: 'New task', kind: 'primary', onPress: 3 }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `children` | widgets | Les widgets à l’intérieur, dans l’ordre. |
| `foot` | vrai ou faux | Dessinée comme le pied de la page, son filet au-dessus. |

### `space`

Un espace vide. Avec `fill`, il pousse la suite jusqu’au bord.

![Le widget space de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/space.webp)

```js
{
  type: 'row', children: [
    { type: 'text', text: 'Left' },
    { type: 'space', width: 'fill' },
    { type: 'text', text: 'Right' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `width` | [Length](#length) | Sa largeur. |
| `height` | [Length](#length) | Sa hauteur. |

### `divider`

Un filet entre deux parties.

![Le widget divider de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/divider.webp)

```js
{
  type: 'column', spacing: 8, children: [
    { type: 'text', text: 'Above' },
    { type: 'divider' },
    { type: 'text', text: 'Below' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `vertical` | vrai ou faux | De haut en bas, entre les parties d’une ligne. |

### `tooltip`

Un widget avec des mots qui s’affichent quand le pointeur s’arrête dessus.

![Le widget tooltip de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/tooltip.webp)

```js
{
  type: 'tooltip', text: 'Last green build on main',
  child: { type: 'chip', label: 'a41f9c2', tone: 'ok' }
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `child` | widget, obligatoire | Le widget à l’intérieur. |
| `text` | texte, obligatoire | Les mots affichés. |

## Texte

### `text`

Des mots dans un seul style.

![Le widget text de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/text.webp)

```js
{
  type: 'column', spacing: 6, children: [
    { type: 'text', text: 'Ready to ship', size: 'title', weight: 'semibold' },
    { type: 'text', text: 'Every check passed on the last commit.' },
    { type: 'text', text: 'npm run release', code: true }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `text` | texte, obligatoire | Le texte. |
| `size` | [TextSize](#text-size), `body` par défaut | Sa taille dans l’échelle du texte. |
| `tone` | [Tone](#tone), `default` par défaut | Ce que sa couleur veut dire. |
| `weight` | [Weight](#weight), `normal` par défaut | Sa graisse. |
| `mono` | vrai ou faux | Dans la police du terminal. |
| `numeric` | vrai ou faux | Un nombre : des chiffres de même largeur, à la fin de sa case. |
| `code` | vrai ou faux | Une commande à taper, sur un fond en creux. |
| `wrap` | [Wrap](#wrap), `word` par défaut | Ce que fait un texte trop long pour sa largeur. |
| `align` | [Align](#align), `start` par défaut | Où se place le texte dans sa case. |

### `spans`

Plusieurs styles sur la même ligne. Un morceau avec `onPress` est un lien.

![Le widget spans de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/spans.webp)

```js
{
  type: 'spans', spans: [
    { text: 'Ada', weight: 'semibold' },
    { text: ' moved ' },
    { text: 'Fix the login form', tone: 'accent', onPress: 1 },
    { text: ' to Done' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `spans` | liste | Les morceaux : `{ text, tone?, weight?, mono?, onPress? }`. |
| `size` | [TextSize](#text-size), `body` par défaut | Sa taille dans l’échelle du texte. |
| `wrap` | [Wrap](#wrap), `word` par défaut | Ce que fait une ligne trop longue pour sa largeur. |

### `pre`

Du texte préformaté, qui défile à l’intérieur.

![Le widget pre de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/pre.webp)

```js
{
  type: 'pre', height: 116,
  text: 'error[E0308]: mismatched types\n  --> src/api.rs:42:9\n   |\n42 |     Ok(count)\n   |        ^^^^^ expected u64, found usize'
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `text` | texte, obligatoire | Le texte. |
| `height` | nombre | Jusqu’où il grandit avant de défiler, en pixels. 240 par défaut. |

### `log`

Des lignes avec leur numéro et leur genre, dessinées quand elles arrivent à l’écran : des dizaines de milliers défilent comme dix.

![Le widget log de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/log.webp)

```js
{
  type: 'log', id: 'build', height: 104, atEnd: true, lines: [
    { number: 1, kind: 'head', text: 'cargo test -p api' },
    { number: 2, text: 'running 48 tests' },
    { number: 3, kind: 'warning', text: 'warning: unused variable: retries' },
    { number: 4, kind: 'error', text: 'test pages_are_cut_at_the_limit ... FAILED' },
    { number: 5, text: 'test result: 47 passed; 1 failed' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `id` | texte | Son nom dans la vue, pour que Hangar garde son état entre deux mises à jour. |
| `lines` | liste | Les lignes : `{ text, kind?, number?, current? }`. `current` en montre une comme choisie. |
| `height` | nombre | Jusqu’où il grandit avant de défiler, en pixels. 240 par défaut. |
| `atEnd` | vrai ou faux | S’ouvre à la fin et y reste. |
| `total` | nombre | Le nombre de lignes du journal entier, quand tu n’en donnes qu’une partie. |
| `first` | nombre | La place, dans le journal entier, de la première ligne donnée, à partir de 0. |
| `onRange` | gestionnaire | Appelé quand des lignes que tu n’as pas données arrivent à l’écran, avec `value.range`, `{ start, end }` : les lignes à donner. |

### `keyValue`

Des noms et des valeurs, sur deux colonnes.

![Le widget keyValue de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/keyvalue.webp)

```js
{
  type: 'keyValue', pairs: [
    { key: 'Branch', value: { type: 'text', text: 'release/2.4', mono: true } },
    { key: 'Checks', value: { type: 'state', status: 'success', label: 'Passed' } },
    { key: 'Size', value: { type: 'text', text: '18.4 MB' } }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `pairs` | liste | Les lignes : `{ key, value }`, où `value` est un widget. |

## Parties d’une page

### `header`

Le titre d’une vue, une ligne d’état en dessous, des actions à la fin.

![Le widget header de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/header.webp)

```js
{
  type: 'header', title: 'Release 2.4',
  state: [{ type: 'state', status: 'running', label: 'Building' }],
  actions: [{ type: 'button', label: 'Refresh', kind: 'ghost', onPress: 1 }]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `lead` | widgets | Des widgets avant le titre, un bouton de retour par exemple. |
| `title` | texte, obligatoire | Son titre. |
| `state` | widgets | La ligne sous le titre. |
| `actions` | widgets | Des contrôles à la fin, en général des boutons. |

### `section`

Une partie titrée d’une page, avec un compte et des actions.

![Le widget section de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/section.webp)

```js
{
  type: 'section', title: 'In progress', count: '2', children: [
    { type: 'text', text: 'Fix the login form' },
    { type: 'text', text: 'Write the changelog' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `title` | texte, obligatoire | Son titre. |
| `count` | texte | Un compte à côté du titre, en texte. |
| `actions` | widgets | Des contrôles à la fin, en général des boutons. |
| `children` | widgets | Les widgets à l’intérieur, dans l’ordre. |

### `list`

Des rangées avec un symbole, un titre, une seconde ligne et une valeur à la fin.

![Le widget list de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/list.webp)

```js
{
  type: 'list', group: true, items: [
    { lead: { type: 'glyph', status: 'running', label: 'Running' }, title: 'Fix the login form',
      sub: 'Ada · 12 min', end: { type: 'text', text: '64%' }, onPress: 1 },
    { lead: { type: 'glyph', status: 'waiting', label: 'Waiting' }, title: 'Write the changelog',
      sub: 'Grace · needs an answer', onPress: 2 },
    { lead: { type: 'glyph', status: 'success', label: 'Done' }, title: 'Cache the avatars',
      sub: 'Linus', end: { type: 'text', text: '1 h' }, onPress: 3 }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `items` | liste | Les rangées. [Leurs champs](#list-items) sont plus bas. |
| `group` | vrai ou faux | Dessine les rangées en une boîte, séparées par des filets. |

#### Les rangées d’une liste

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `lead` | widget | Un widget avant le titre. |
| `title` | texte, obligatoire | Son titre. |
| `sub` | texte | Une seconde ligne. |
| `end` | widget | Un widget à la fin, en général une valeur. |
| `actions` | widgets | Des contrôles après la valeur. |
| `body` | widgets | Des widgets sous le titre et sa seconde ligne. |
| `selected` | vrai ou faux | Dessinée comme choisie. |
| `wrap` | vrai ou faux | Le titre et la seconde ligne passent à la ligne au lieu d’être coupés. |
| `mono` | vrai ou faux | Le titre dans la police du terminal. |
| `tooltip` | texte | Des mots affichés au survol. |
| `onPress` | gestionnaire | Fait de la rangée un bouton. Aucune valeur. |

### `table`

Des colonnes, des rangées et un tri par colonne. Un clic sur l’en-tête d’une colonne `sortable` trie les rangées par le `key` de leurs cases : donne un `key` à toutes les cases de cette colonne.

![Le widget table de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/table.webp)

```js
{
  type: 'table', id: 'tests', height: { px: 132 },
  columns: [
    { title: 'Suite', sortable: true },
    { title: 'Tests', align: 'end', width: { px: 72 }, sortable: true },
    { title: 'Time', align: 'end', width: { px: 72 } }
  ],
  rows: [['api', 48, '1.2 s'], ['billing', 31, '0.8 s'], ['ui', 112, '6.4 s']].map(([suite, tests, time]) => ({
    cells: [
      { content: { type: 'text', text: suite }, key: suite },
      { content: { type: 'text', text: String(tests), numeric: true }, key: tests },
      { content: { type: 'text', text: time, numeric: true } }
    ]
  }))
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `id` | texte | Son nom dans la vue, pour que Hangar garde son état entre deux mises à jour. |
| `columns` | liste, obligatoire | Les colonnes : `{ title, align?, width?, sortable? }`. |
| `rows` | liste | Les rangées : `{ cells: [{ content, key? }] }`. `content` est un widget, `key` un texte ou un nombre. |
| `sort` | objet | L’ordre de départ : `{ column, descending? }`, la colonne comptée à partir de 0. |
| `selected` | nombre | La rangée choisie, par sa place dans `rows`. |
| `height` | [Length](#length) | Sa hauteur, en `px`. 240 pixels sinon. |
| `onSort` | gestionnaire | C’est toi qui tries, pas Hangar : appelé avec `value.sort`, `{ column, descending }`. |
| `onRow` | gestionnaire | Appelé avec `value.index`, la place de la rangée dans `rows`. |

### `tree`

Des nœuds qui s’ouvrent et se ferment. Hangar retient lesquels sont ouverts.

![Le widget tree de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/tree.webp)

```js
{
  type: 'tree', id: 'files', selected: 'src/api.rs', onSelect: 1, nodes: [
    { id: 'src', label: 'src', icon: 'folder', open: true, children: [
      { id: 'src/api.rs', label: 'api.rs' },
      { id: 'src/main.rs', label: 'main.rs' }
    ] },
    { id: 'Cargo.toml', label: 'Cargo.toml' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `id` | texte, obligatoire | Son nom dans la vue, pour que Hangar garde son état entre deux mises à jour. |
| `nodes` | liste | Les nœuds : `{ id, label, icon?, open?, children? }`. `open` dit comment un nœud s’affiche au début. |
| `selected` | texte | Le `id` du nœud choisi. |
| `onSelect` | gestionnaire | Appelé avec `value.text`, le `id` du nœud. |

### `tabs`

Une rangée d’onglets. Dessine toi-même en dessous le panneau de celui qui est choisi.

![Le widget tabs de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/tabs.webp)

```js
{
  type: 'tabs', selected: 'open', onSelect: 1, tabs: [
    { id: 'open', label: 'Open', count: '7' },
    { id: 'review', label: 'In review', count: '2' },
    { id: 'done', label: 'Done' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `tabs` | liste, obligatoire | Les onglets : `{ id, label, count? }`. |
| `selected` | texte, obligatoire | Le `id` de l’onglet choisi. |
| `onSelect` | gestionnaire | Appelé avec `value.text`, le `id` de l’onglet. |

### `empty`

Ce qu’une partie montre quand elle n’a rien à montrer : vide, en chargement, en échec ou refusée.

![Le widget empty de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/empty.webp)

```js
{
  type: 'empty', title: 'No task in progress', text: 'Move one to Doing and it shows here.',
  actions: [{ type: 'button', label: 'Open the board', onPress: 1 }]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `kind` | [EmptyKind](#empty-kind), `empty` par défaut | Lequel des quatre c’est. |
| `icon` | [icône](#icon-names) | Une icône à la place de celle du genre. |
| `title` | texte, obligatoire | Son titre. |
| `text` | texte | Ce qui s’est passé, ou quoi faire. |
| `actions` | widgets | Des boutons sous le texte. |
| `children` | widgets | Des widgets entre le texte et les boutons. |

### `banner`

Une ligne qui reste tant que la situation dure. Pour ce qui vient juste d’arriver, prends `window.notify`.

![Le widget banner de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/banner.webp)

```js
{
  type: 'banner', kind: 'warning', title: 'Two tests are slow',
  text: 'The ui suite takes twice as long as last week.',
  actions: [{ type: 'button', label: 'Show', onPress: 1 }]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `title` | texte | En gras, avant le texte. |
| `text` | texte, obligatoire | Le texte. |
| `kind` | [Notice](#notice), `info` par défaut | Sa couleur et son icône. |
| `actions` | widgets | Des contrôles à la fin, en général des boutons. |

## Contrôles

### `button`

Un bouton avec des mots, une icône, ou les deux. Sans `onPress`, il est dessiné désactivé. Un seul `primary` par vue.

![Le widget button de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/button.webp)

```js
{
  type: 'row', spacing: 8, align: 'center', children: [
    { type: 'button', label: 'Ship it', kind: 'primary', onPress: 1 },
    { type: 'button', label: 'Later', onPress: 2 },
    { type: 'button', label: 'Discard', kind: 'danger', onPress: 3 },
    { type: 'button', label: 'Details', kind: 'ghost', onPress: 4 },
    { type: 'button', label: 'Not now' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `label` | texte | Ses mots. |
| `icon` | [icône](#icon-names) | Une icône avant les mots. |
| `kind` | [ButtonKind](#button-kind), `default` par défaut | Son aspect. |
| `small` | vrai ou faux | Dessiné plus petit, depuis Hangar 3.4.14. |
| `tooltip` | texte | Des mots affichés au survol. Donnes-en toujours à un bouton qui n’est qu’une icône. |
| `onPress` | gestionnaire | Appelé quand on clique. Aucune valeur. |

### `link`

Des mots qui agissent comme un bouton.

![Le widget link de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/link.webp)

```js
{ type: 'link', label: 'Show the 12 older runs', onPress: 1 }
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `label` | texte, obligatoire | Ses mots. |
| `onPress` | gestionnaire | Appelé quand on clique. Aucune valeur. |

### `menu`

Un bouton qui ouvre une liste d’actions.

![Le widget menu de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/menu.webp)

```js
{
  type: 'menu', id: 'more', label: 'Actions', onSelect: 1, items: [
    { item: { id: 'rerun', label: 'Run again', hint: 'Ctrl+R' } },
    { item: { id: 'log', label: 'Open the log' } },
    'separator',
    { item: { id: 'delete', label: 'Delete', danger: true } }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `id` | texte | Son nom dans la vue, pour que Hangar garde son état entre deux mises à jour. |
| `label` | texte | Ses mots. Sans eux, le bouton est trois points. |
| `icon` | [icône](#icon-names) | Une icône avant les mots. |
| `kind` | [ButtonKind](#button-kind), `default` par défaut | Son aspect, comme celui d’un bouton. |
| `small` | vrai ou faux | Dessiné plus petit, depuis Hangar 3.4.14. |
| `items` | liste, obligatoire | Les actions : `{ item: { id, label, hint?, danger?, disabled?, checked? } }`, ou `'separator'`. |
| `onSelect` | gestionnaire | Appelé avec `value.text`, le `id` de l’action. |
| `onOpen` | gestionnaire | Appelé quand il s’ouvre. Aucune valeur. |

### `textInput`

Une ligne de texte à taper.

![Le widget textInput de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/textinput.webp)

```js
{
  type: 'textInput', id: 'focus', label: 'Focus', value: 'Ship the login form',
  placeholder: 'What matters today?', hint: 'Your agents can read it.', onInput: 1, onSubmit: 2
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `id` | texte | Son nom dans la vue, pour que Hangar garde son état entre deux mises à jour. |
| `value` | texte | Le texte affiché. Redonne le nouveau à ta prochaine mise à jour. |
| `placeholder` | texte | Affiché tant que le champ est vide. |
| `label` | texte | Les mots au-dessus du champ. |
| `hint` | texte | Une ligne d’aide en dessous. |
| `error` | texte | Ce qui ne va pas dans la valeur. Le champ s’affiche en erreur. |
| `secure` | vrai ou faux | Des points à la place du texte. |
| `mono` | vrai ou faux | Dans la police du terminal. |
| `width` | [Length](#length) | Sa largeur. |
| `onInput` | gestionnaire | Appelé à chaque changement avec `value.text`, tout le texte. |
| `onSubmit` | gestionnaire | Appelé sur Entrée avec `value.text`. |

### `textArea`

Plusieurs lignes de texte à taper.

![Le widget textArea de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/textarea.webp)

```js
{
  type: 'textArea', id: 'note', label: 'Note for the team', height: 84, onInput: 1,
  value: 'The avatar cache is in.\nNext: the login form, then the changelog.'
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `id` | texte, obligatoire | Son nom dans la vue, pour que Hangar garde son état entre deux mises à jour. |
| `value` | texte | Le texte affiché. Redonne le nouveau à ta prochaine mise à jour. |
| `placeholder` | texte | Affiché tant que le champ est vide, depuis Hangar 3.4.14. |
| `label` | texte | Les mots au-dessus du champ. |
| `hint` | texte | Une ligne d’aide en dessous. |
| `error` | texte | Ce qui ne va pas dans la valeur. Le champ s’affiche en erreur. |
| `height` | nombre | Sa hauteur, en pixels. |
| `fill` | vrai ou faux | Prend la hauteur qui reste, dans une `page` avec `fill`. |
| `mono` | vrai ou faux | Dans la police du terminal. |
| `lineNumbers` | vrai ou faux | Le numéro de chaque ligne à côté d’elle, depuis Hangar 3.4.14. Les longues lignes défilent alors au lieu de passer à la ligne. |
| `marks` | liste | Des lignes à signaler, depuis Hangar 3.4.14 : `{ line, kind?, label? }`, la première étant 1. Une barre de la couleur de `kind` se place à côté du numéro, et `label` s’affiche quand le pointeur reste sur la ligne. |
| `onInput` | gestionnaire | Appelé à chaque changement avec `value.text`, tout le texte. |

### `search`

Un champ de recherche, avec un bouton pour l’effacer.

![Le widget search de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/search.webp)

```js
{ type: 'search', id: 'q', placeholder: 'Find a task', value: 'login', onInput: 1 }
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `id` | texte | Son nom dans la vue, pour que Hangar garde son état entre deux mises à jour. |
| `value` | texte | Le texte affiché. Redonne le nouveau à ta prochaine mise à jour. |
| `placeholder` | texte | Affiché tant que le champ est vide. |
| `onInput` | gestionnaire | Appelé à chaque changement avec `value.text`, tout le texte. |
| `onSubmit` | gestionnaire | Appelé sur Entrée avec `value.text`. |
| `onClear` | gestionnaire | Appelé quand le champ devient vide. Aucune valeur. |

### `select`

Une valeur parmi beaucoup, dans une liste qui s’ouvre.

![Le widget select de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/select.webp)

```js
{
  type: 'select', label: 'Branch', selected: 'main', onSelect: 1, options: [
    { value: 'main', label: 'main' },
    { value: 'release', label: 'release/2.4' },
    { value: 'old', label: 'release/2.3', disabled: true }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `options` | liste, obligatoire | Les choix : `{ value, label, disabled? }`. |
| `selected` | texte | Le `value` de l’option choisie. |
| `placeholder` | texte | Affiché tant que rien n’est choisi. |
| `label` | texte | Les mots au-dessus du champ. |
| `width` | [Length](#length) | Sa largeur, depuis Hangar 3.4.14. Assez large pour lire par défaut. |
| `onSelect` | gestionnaire | Appelé avec `value.text`, le `value` de l’option. |

### `radio`

Une valeur parmi deux à cinq, toutes visibles.

![Le widget radio de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/radio.webp)

```js
{
  type: 'radio', label: 'Run the tests', selected: 'save', onSelect: 1, options: [
    { value: 'save', label: 'On each save' },
    { value: 'done', label: 'When a task is done' },
    { value: 'never', label: 'Only when I ask' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `options` | liste, obligatoire | Les choix : `{ value, label, disabled? }`. |
| `selected` | texte | Le `value` de l’option choisie. |
| `label` | texte | Les mots au-dessus du champ. |
| `horizontal` | vrai ou faux | Côte à côte. |
| `onSelect` | gestionnaire | Appelé avec `value.text`, le `value` de l’option. |

### `checkbox`

Une case à cocher.

![Le widget checkbox de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/checkbox.webp)

```js
{ type: 'checkbox', label: 'Include drafts', checked: true, onToggle: 1 }
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `label` | texte, obligatoire | Ses mots. |
| `checked` | vrai ou faux | Cochée. |
| `onToggle` | gestionnaire | Appelé avec `value.bool`, le nouvel état. |

### `switch`

Activé ou non, pour un réglage qui s’applique tout de suite.

![Le widget switch de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/switch.webp)

```js
{ type: 'switch', label: 'Follow the branch', on: true, onToggle: 1 }
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `label` | texte, obligatoire | Ses mots. |
| `on` | vrai ou faux | Activé. |
| `onToggle` | gestionnaire | Appelé avec `value.bool`, le nouvel état. |

### `filter`

Une étiquette qui s’active, avec un compte.

![Le widget filter de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/filter.webp)

```js
{
  type: 'row', spacing: 6, children: [
    { type: 'filter', label: 'All', count: '31', pressed: true, onPress: 1 },
    { type: 'filter', label: 'Failed', count: '2', countTone: 'danger', onPress: 2 }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `label` | texte, obligatoire | Ses mots. |
| `count` | texte | Un compte après les mots, en texte. |
| `countTone` | [Tone](#tone), `default` par défaut | Ce que la couleur du compte veut dire. |
| `pressed` | vrai ou faux | Dessiné comme actif. Inverse-le à ta prochaine mise à jour. |
| `onPress` | gestionnaire | Appelé quand on clique. Aucune valeur. |

### `swatch`

Un carré de couleur à choisir.

![Le widget swatch de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/swatch.webp)

```js
{
  type: 'row', spacing: 6, children: ['red', 'orange', 'green', 'blue', 'purple'].map((ink, i) => (
    { type: 'swatch', ink, label: ink, selected: ink === 'blue', onPress: i + 1 }
  ))
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `ink` | [Ink](#ink), obligatoire | Un nom (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `purple`, `magenta`, `gray`, `black`, `white`) ou une couleur, `'#e5484d'`. |
| `label` | texte, obligatoire | Son nom, affiché au survol. |
| `selected` | vrai ou faux | Dessiné avec un anneau. |
| `onPress` | gestionnaire | Appelé quand on clique. Aucune valeur. |

## États

### `chip`

Un mot court : une étiquette, un compte, une version.

![Le widget chip de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/chip.webp)

```js
{
  type: 'row', spacing: 6, children: [
    { type: 'chip', label: 'backend' },
    { type: 'chip', label: 'passed', tone: 'ok' },
    { type: 'chip', label: '2 failed', tone: 'danger' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `label` | texte, obligatoire | Ses mots. |
| `tone` | [Tone](#tone), `default` par défaut | Ce que sa couleur veut dire. |

### `state`

Un état, avec un symbole et un mot.

![Le widget state de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/state.webp)

```js
{
  type: 'row', spacing: 16, children: [
    { type: 'state', status: 'running', label: 'Building' },
    { type: 'state', status: 'waiting', label: 'Needs you' },
    { type: 'state', status: 'success', label: 'Passed' },
    { type: 'state', status: 'failure', label: 'Failed' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `status` | [Status](#status), obligatoire | Quel état. |
| `label` | texte, obligatoire | Ses mots. |

### `glyph`

Le symbole d’un état tout seul, en tête d’une rangée.

![Le widget glyph de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/glyph.webp)

```js
{
  type: 'row', spacing: 12, align: 'center', children: [
    { type: 'glyph', status: 'running', label: 'Running' },
    { type: 'glyph', status: 'waiting', label: 'Waiting' },
    { type: 'glyph', status: 'success', label: 'Passed' },
    { type: 'glyph', status: 'failure', label: 'Failed' },
    { type: 'glyph', status: 'neutral', label: 'Not started' },
    { type: 'glyph', status: 'success', label: 'Online', dot: true }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `status` | [Status](#status), obligatoire | Quel état. |
| `label` | texte, obligatoire | Son nom, affiché au survol. |
| `dot` | vrai ou faux | Sa plus petite forme, un point. |

### `progress`

Où en est quelque chose.

![Le widget progress de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/progress.webp)

```js
{ type: 'progress', value: 0.64, label: '31 of 48 tests' }
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `value` | nombre | De 0 à 1. Ne le mets pas quand il n’y a rien à mesurer. |
| `kind` | [ProgressKind](#progress-kind), `normal` par défaut | Sa couleur. |
| `label` | texte | Des mots avec la barre. |

### `icon`

Une des icônes de Hangar.

![Le widget icon de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/icon.webp)

```js
{
  type: 'row', spacing: 14, align: 'center', children: [
    { type: 'icon', icon: 'folder', size: 18 },
    { type: 'icon', icon: 'check', tone: 'ok', size: 18 },
    { type: 'icon', icon: 'alert', tone: 'warn', size: 18 }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `icon` | [icône](#icon-names), obligatoire | [Son nom](#icon-names). |
| `tone` | [Tone](#tone), `default` par défaut | Ce que sa couleur veut dire. |
| `size` | nombre | Sa taille, en pixels. 14 par défaut. |

## Images et graphiques

### `image`

Une image, PNG, JPEG, GIF, WebP ou SVG, de 10 Mo au plus. Dans la vue d’une extension, elle est dessinée depuis Hangar 3.4.14 : avant, `description` prend sa place. Elle est lue une fois tant qu’elle est à l’écran : donne un autre nom à une image qui change.

![Le widget image de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/image.webp)

```js
{
  type: 'image', source: { kit: 'assets/map.png' }, height: { px: 72 },
  description: 'A map of the modules and who works on each'
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `source` | objet, obligatoire | `{ kit: 'chemin' }`, un fichier du kit, `{ data: 'chemin' }`, un de ses données, ou `{ file: 'chemin' }`, un du projet. Les onglets natifs prennent aussi `held`. |
| `width` | [Length](#length) | Sa largeur. |
| `height` | [Length](#length) | Sa hauteur. |
| `fit` | [Fit](#fit), `contain` par défaut | Comment l’image remplit sa case. `scaleDown` est dessiné comme `contain`. |
| `description` | texte | Ce qu’elle montre, en mots. |

### `sparkline`

Une ligne de valeurs, pour voir une tendance d’un coup d’œil.

![Le widget sparkline de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/sparkline.webp)

```js
{
  type: 'sparkline', values: [12, 14, 13, 18, 17, 22, 21, 26, 24, 31], tone: 'accent', fill: true,
  label: 'Tasks done a day'
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `values` | nombres, obligatoire | Les valeurs, dans l’ordre. |
| `tone` | [Tone](#tone), `default` par défaut | Ce que sa couleur veut dire. |
| `height` | nombre | Sa hauteur, en pixels. V4 dessine au moins 64. |
| `min` | nombre | Le bas de l’échelle. La plus petite valeur par défaut. |
| `max` | nombre | Le haut de l’échelle. La plus grande valeur par défaut. |
| `fill` | vrai ou faux | Teinte la surface sous la ligne. |
| `label` | texte | Ce qu’elle montre, au survol. |

### `bars`

Une barre par valeur.

![Le widget bars de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/bars.webp)

```js
{
  type: 'bars', bars: [
    { label: 'api', value: 1.2, text: '1.2 s' },
    { label: 'billing', value: 0.8, text: '0.8 s' },
    { label: 'ui', value: 6.4, text: '6.4 s', tone: 'warn' }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `bars` | liste, obligatoire | Les barres : `{ label, value, text?, tone? }`. Donne `text` : sans lui, V4 n’écrit rien. |
| `max` | nombre | Le haut de l’échelle. La plus grande valeur par défaut. |
| `axis` | [Axis](#axis) | `horizontal` par défaut. |
| `height` | nombre | La hauteur d’un graphique `vertical`, en pixels. |

### `canvas`

Des formes aux positions que tu choisis, dans tes propres unités. On peut dessiner dessus avec un outil.

![Le widget canvas de l’exemple ci-dessous, dessiné par Hangar](https://hangarai.dev/docs/img/widgets/canvas.webp)

```js
{
  type: 'canvas', id: 'plan', width: 360, height: 96, marks: [
    { type: 'rect', x: 4, y: 24, w: 92, h: 44, ink: 'blue', width: 2 },
    { type: 'line', from: { x: 96, y: 46 }, to: { x: 156, y: 46 }, arrow: true, ink: 'gray', width: 2 },
    { type: 'rect', x: 160, y: 24, w: 92, h: 44, ink: 'green', width: 2 },
    { type: 'line', from: { x: 252, y: 46 }, to: { x: 304, y: 46 }, arrow: true, ink: 'gray', width: 2 },
    { type: 'ellipse', x: 308, y: 24, w: 44, h: 44, ink: 'purple', width: 2 }
  ]
}
```

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `id` | texte, obligatoire | Son nom dans la vue, pour que Hangar garde son état entre deux mises à jour. |
| `width` | nombre, obligatoire | Sa largeur, dans ses propres unités. |
| `height` | nombre, obligatoire | Sa hauteur, dans ses propres unités. |
| `background` | objet | Une image sous les tracés, comme la `source` d’une `image`. Depuis Hangar 3.4.14 dans la vue d’une extension. |
| `marks` | liste | [Ce qui est dessiné](#canvas-marks), dans l’ordre. |
| `zoom` | nombre | Le nombre de pixels d’une unité. Sans lui, le dessin tient dans sa largeur. |
| `fitHeight` | nombre | La plus grande hauteur qu’il prend sans `zoom`. 480 par défaut. |
| `tool` | [Tool](#tool) | Ce qu’un glissement dessine. Sans outil, un clic est un point. |
| `ink` | [Ink](#ink), `red` par défaut | La couleur de ce qu’un glissement dessine. |
| `stroke` | nombre | L’épaisseur de ce qu’un glissement dessine, en unités. |
| `description` | texte | Ce qu’il montre, au survol. |
| `onDraw` | gestionnaire | Appelé avec `value.mark`, la forme qui vient d’être dessinée. |
| `onPoint` | gestionnaire | Appelé avec `value.point`, `{ x, y }`. |
| `onFit` | gestionnaire | Sans `zoom`, appelé avec `value.number`, l’échelle à laquelle il est dessiné, chaque fois qu’elle change. Depuis Hangar 3.4.14. |

#### Les tracés d’un dessin

| Champ | Valeur | Ce qu’il fait |
| --- | --- | --- |
| `type` | objet, obligatoire | La forme, avec ses propres champs à côté : `line` a `from`, `to` et `arrow?`. `rect` et `ellipse` ont `x`, `y`, `w` et `h`. `path` a `points`. `circle` a `center` et `r`. `text` a `at`, `text`, `size`, `bold?` et `align?`. Un point est `{ x, y }`. |
| `ink` | [Ink](#ink), `red` par défaut | La couleur de son trait. |
| `width` | nombre | L’épaisseur de son trait, en unités. |
| `fill` | [Ink](#ink) | La couleur à l’intérieur. |

## Valeurs

Les mots qu’un champ peut contenir. Le premier est celui d’un champ absent, sauf si son widget dit autre chose.

### Length

Largeur ou hauteur. `'fill'` prend la place qui reste, `'shrink'` ce que demande le contenu, `{ px: 120 }` ce nombre de pixels, `{ portion: 2 }` une part de la place.

### Padding

Espace à l’intérieur des bords. `8` de chaque côté, `[4, 8]` pour haut et bas puis gauche et droite, ou `[1, 2, 3, 4]` pour haut, droite, bas, gauche.

### Align

Où se place quelque chose. `start` `center` `end`

### Axis

Une direction. `vertical` `horizontal` `both`

### TextSize

L’échelle du texte. `body` `title` `row` `control` `small` `code` `meta` `label` `chip`

![Chaque TextSize, dessiné par Hangar avec son nom](https://hangarai.dev/docs/img/widgets/values-text-size.webp)

### Tone

Ce que veut dire une couleur. `default` `dim` `muted` `faint` `accent` `ok` `warn` `danger` `neutral`

![Chaque Tone, dessiné par Hangar avec son nom](https://hangarai.dev/docs/img/widgets/values-tone.webp)

### Weight

La graisse. `normal` `medium` `semibold` `bold`

### Wrap

Un texte trop long pour sa largeur. `word` `truncate`

### Status

Un état. `neutral` `running` `success` `failure` `waiting`

![Chaque Status, dessiné par Hangar avec son nom](https://hangarai.dev/docs/img/widgets/values-status.webp)

### Surface

Sur quoi un conteneur est dessiné. `none` `card` `raised` `float` `field` `well` `selected` `accent` `danger`

![Chaque Surface, dessiné par Hangar avec son nom](https://hangarai.dev/docs/img/widgets/values-surface.webp)

### ButtonKind

L’aspect d’un bouton. `default` `primary` `danger` `ghost`

### Notice

Le genre d’un bandeau. `info` `success` `warning` `error`

### EmptyKind

Pourquoi une partie ne montre rien. `empty` `loading` `error` `denied`

### ProgressKind

L’état d’une barre. `normal` `stale` `success` `failure`

### LineKind

Une ligne de journal. `normal` `error` `warning` `head` `added` `removed`

### Fit

Comment une image remplit sa case. `contain` `cover` `fill` `scaleDown`

### Tool

Ce qu’un glissement dessine. `line` `arrow` `rect` `ellipse` `free` `point`

### Ink

Une couleur à toi. Un nom (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `purple`, `magenta`, `gray`, `black`, `white`) ou `'#e5484d'`.

### Icônes

`alert` `check` `chevron-down` `close` `copy` `info` `lock` `more` `plus` `restart` `search` `updown` `arrow-left` `arrow-right` `arrow-up-right` `chevron-left` `chevron-right` `chevron-up` `minus` `pencil` `trash` `folder` `link` `send` `download` `play` `pause` `stop` `clock` `filter` `undo` `expand` `collapse`

Avant Hangar 3.4.14, V4 dessine `filter` comme `search`, et `arrow-up-right` comme `link`.

![Chaque icône, dessinée par Hangar avec son nom](https://hangarai.dev/docs/img/widgets/values-icons.webp)
