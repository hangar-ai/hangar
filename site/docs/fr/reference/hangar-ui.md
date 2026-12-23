# Hangar UI

Une feuille de style et un petit script pour la page d’un [onglet](https://hangarai.dev/docs/fr/guides/tabs.md), pour qu’elle ressemble à une partie de Hangar, dans le thème et la langue de la personne.

> **Note.** C’est pour les onglets HTML. La vue d’une extension n’en a pas besoin : elle est faite de [widgets](https://hangarai.dev/docs/fr/reference/widgets.md), et Hangar les dessine.

```html
<link rel="stylesheet" href="/_hangar/kit.css" />
<script src="/_hangar/kit.js"></script>
<script src="/_hangar/kit-ui.js"></script>
```

| Adresse | Ce que c’est |
| --- | --- |
| `/_hangar/kit.css` | Les couleurs, les tailles et les composants. Suffit pour une page sans comportement. |
| `/_hangar/kit.js` | [`window.hangar`](https://hangarai.dev/docs/fr/reference/tab-api.md). Il garde la page dans le thème de Hangar. |
| `/_hangar/kit-ui.js` | Les [comportements](#behaviours), `hangar.ui`. Charge-le après `kit.js`. |

Hangar les sert lui-même. Il n’y a rien à installer.

## Des règles qui valent le coup

- **Un état est un petit signe et un mot**, jamais une page colorée.
- **Un seul bouton principal** par écran.
- **Rien n’est jamais vide.** Vide, en chargement, raté ou refusé : chacun dit quoi faire ensuite.
- **N’écris jamais une couleur.** Prends un [jeton](#tokens) : ta page est alors juste dans tous les thèmes.
- La page peut faire 288 pixels de large. Rien ne défile sur le côté.
- Tout marche au clavier. Une icône seule a un `aria-label`.

## Mise en page

### Page

`kit-page` est la colonne avec marges que sont la plupart des pages. `kit-fill` est une page de toute la hauteur, où seul `kit-grow` défile, entre deux `kit-bar`.

```html
<div class="kit-bar">
  <div class="kit-search"><input type="search" placeholder="Search…" aria-label="Search" /></div>
  <button class="kit-btn kit-btn--small" type="button">Pause</button>
</div>
<div class="kit-grow"><p class="kit-page">The one part that scrolls.</p></div>
<div class="kit-bar kit-bar--foot"><span class="kit-mono">editor.log</span><span class="kit-num">122 lines</span></div>
```

![Un champ de recherche et un bouton dans une barre, un texte, et un pied avec un nom de fichier et un nombre de lignes](https://hangarai.dev/docs/img/ui/page.webp)

`kit-stack` met les choses l’une sous l’autre, `kit-actions` met les boutons côte à côte.

### En-tête

```html
<header class="kit-header">
  <div class="kit-header__main">
    <h1 class="kit-header__title">Release 1.7.0</h1>
    <p class="kit-header__state"><span class="kit-state kit-state--failure">Failed</span> in 4 min 16 s</p>
  </div>
  <div class="kit-header__actions">
    <button class="kit-btn kit-btn--small kit-btn--primary" type="button">Run again</button>
  </div>
</header>
```

![Un titre, l’état Failed avec son signe, et un bouton bleu Run again](https://hangarai.dev/docs/img/ui/header.webp)

### Section

```html
<section class="kit-section">
  <div class="kit-section__head">
    <h2 class="kit-section__title">Jobs</h2>
    <span class="kit-section__count">4</span>
    <div class="kit-section__actions"><button class="kit-btn kit-btn--small kit-btn--ghost" type="button">Expand</button></div>
  </div>
  <p class="kit-dim">Two passed, two are waiting.</p>
</section>
```

![Un petit titre en capitales, un nombre et un bouton Expand](https://hangarai.dev/docs/img/ui/section.webp)

## Texte et signes

### Texte

```html
<p>Normal, <span class="kit-dim">second</span>, <span class="kit-muted">detail</span>, <span class="kit-small">small</span></p>
<p><span class="kit-mono">a4f90c1</span> <span class="kit-num">1,204</span> <span class="kit-code">gh auth login</span></p>
<p class="kit-truncate" title="The whole of a value too long for its place">The whole of a value too long for its place, cut with three dots at the end</p>
```

![Des textes plus ou moins discrets, un commit, un nombre, une commande, et une ligne coupée par trois points](https://hangarai.dev/docs/img/ui/text.webp)

`kit-wrap` laisse une longue adresse se couper. `kit-sr` est lu à voix haute et pas affiché.

### État

```html
<div class="kit-actions">
  <span class="kit-state kit-state--running">Running</span>
  <span class="kit-state kit-state--success">Passed</span>
  <span class="kit-state kit-state--failure">Failed</span>
  <span class="kit-state kit-state--waiting">Queued</span>
  <span class="kit-state kit-state--neutral">Cancelled</span>
</div>
```

![Cinq états, chacun avec un signe de sa forme et de sa couleur, et son mot](https://hangarai.dev/docs/img/ui/state.webp)

`kit-glyph` est le signe seul, `kit-dot` un plus petit, avec les mêmes fins. Donne-leur `role="img"` et un `aria-label`.

### Icône

```html
<div class="kit-actions">
  <span class="kit-icon kit-icon--alert"></span>
  <span class="kit-icon kit-icon--check"></span>
  <span class="kit-icon kit-icon--chevron-down"></span>
  <span class="kit-icon kit-icon--close"></span>
  <span class="kit-icon kit-icon--copy"></span>
  <span class="kit-icon kit-icon--info"></span>
  <span class="kit-icon kit-icon--lock"></span>
  <span class="kit-icon kit-icon--more"></span>
  <span class="kit-icon kit-icon--plus"></span>
  <span class="kit-icon kit-icon--restart"></span>
  <span class="kit-icon kit-icon--search"></span>
</div>
```

![Les onze icônes en ligne](https://hangarai.dev/docs/img/ui/icon.webp)

Elles prennent la couleur du texte autour.

### Pastille

```html
<div class="kit-chips">
  <span class="kit-chip">rust</span>
  <button class="kit-filter" type="button" aria-pressed="true">Prints <span class="kit-filter__count">61</span></button>
  <button class="kit-filter" type="button" aria-pressed="false">Errors <span class="kit-filter__count kit-filter__count--danger">10</span></button>
</div>
```

![Une pastille grise, un filtre actif et un filtre inactif, chacun avec son nombre](https://hangarai.dev/docs/img/ui/chip.webp)

### Progression

```html
<div class="kit-stack">
  <div class="kit-progress" role="progressbar" aria-label="Steps" aria-valuenow="40" aria-valuemin="0" aria-valuemax="100">
    <div class="kit-progress__fill" style="width: 40%"></div>
  </div>
  <div class="kit-progress kit-progress--success" role="progressbar" aria-label="Steps"><div class="kit-progress__fill" style="width: 100%"></div></div>
  <div class="kit-progress kit-progress--failure" role="progressbar" aria-label="Steps"><div class="kit-progress__fill" style="width: 62%"></div></div>
  <div class="kit-progress kit-progress--stale" role="progressbar" aria-label="Last known"><div class="kit-progress__fill" style="width: 70%"></div></div>
</div>
```

![Quatre barres : bleue à 40 %, verte et pleine, rouge à 62 %, en tirets à 70 %](https://hangarai.dev/docs/img/ui/progress.webp)

`kit-progress--indeterminate` bouge quand il n’y a rien à mesurer. `--stale` est la dernière valeur connue, qui n’est peut-être plus vraie.

## Listes

### Lignes

```html
<ul class="kit-rows">
  <li>
    <button class="kit-row is-selected" type="button">
      <span class="kit-row__lead"><span class="kit-glyph kit-glyph--failure" role="img" aria-label="Failed"></span></span>
      <span class="kit-row__main">
        <span class="kit-row__title">Tests on macOS</span>
        <span class="kit-row__sub">Failed at the step Build</span>
      </span>
      <span class="kit-row__end">4 min 16 s</span>
    </button>
  </li>
  <li>
    <button class="kit-row" type="button">
      <span class="kit-row__lead"><span class="kit-glyph kit-glyph--success" role="img" aria-label="Passed"></span></span>
      <span class="kit-row__main"><span class="kit-row__title">Tests on Linux</span></span>
      <span class="kit-row__end">2 min 3 s</span>
    </button>
  </li>
</ul>
```

![Deux lignes, la première choisie, avec un signe, un titre, une deuxième ligne et une durée](https://hangarai.dev/docs/img/ui/rows.webp)

Une ligne qui est un `button` ou un `a` se clique. `kit-rows--group` dessine la liste comme une boîte. `kit-row--wrap` laisse le texte prendre plusieurs lignes.

### Paires

```html
<dl class="kit-kv">
  <dt>Branch</dt>
  <dd>main</dd>
  <dt>Duration</dt>
  <dd>4 min 16 s</dd>
</dl>
```

![Branch : main. Duration : 4 min 16 s](https://hangarai.dev/docs/img/ui/pairs.webp)

### Code et journal

```html
<div class="kit-log" tabindex="0" style="--kit-log-height: 200px">
  <div class="kit-log__line kit-log__line--head"><span class="kit-log__text">Tests</span></div>
  <div class="kit-log__line"><span class="kit-log__num">1</span><span class="kit-log__text">cart keeps its lines ... ok</span></div>
  <div class="kit-log__line kit-log__line--warning"><span class="kit-log__num">2</span><span class="kit-log__text">warning: unused variable</span></div>
  <div class="kit-log__line kit-log__line--error"><span class="kit-log__num">3</span><span class="kit-log__text">error: login refuses a used code</span></div>
</div>
```

![Un journal avec un titre, une ligne normale, un avertissement en orange et une erreur en rouge](https://hangarai.dev/docs/img/ui/log.webp)

Pour quelques lignes, `<pre class="kit-pre">`. Pour un vrai journal, [`hangar.ui.log`](#hangar.ui.log) le construit.

## Contrôles

### Bouton

```html
<div class="kit-actions">
  <button class="kit-btn" type="button">Default</button>
  <button class="kit-btn kit-btn--primary" type="button">Primary</button>
  <button class="kit-btn kit-btn--danger" type="button">Delete</button>
  <button class="kit-btn kit-btn--ghost" type="button">Ghost</button>
  <button class="kit-btn kit-btn--small" type="button">Small</button>
  <button class="kit-btn kit-btn--icon" type="button" aria-label="Run again"><span class="kit-icon kit-icon--restart"></span></button>
  <button class="kit-btn" type="button" disabled>Not now</button>
</div>
```

![Les sept boutons : normal, principal en bleu, supprimer en rouge, discret, petit, une icône, et un désactivé](https://hangarai.dev/docs/img/ui/button.webp)

### Champ

```html
<label class="kit-field">
  <span class="kit-field__label">Repository</span>
  <input class="kit-input" type="text" value="hangar" aria-invalid="true" />
  <span class="kit-field__error">Write it as owner/name.</span>
</label>
```

![Un champ avec son nom, un bord rouge et ce qui ne va pas en dessous](https://hangarai.dev/docs/img/ui/field.webp)

`kit-field__hint` est une ligne d’aide. `kit-input` marche aussi sur un `textarea`.

### Liste et interrupteur

```html
<div class="kit-stack">
  <span class="kit-select">
    <select aria-label="Branch"><option>main</option></select>
  </span>
  <label class="kit-switch">
    <input type="checkbox" role="switch" checked />
    <span class="kit-switch__track"></span>
    Follow the end of the log
  </label>
</div>
```

![Une liste déroulante avec main choisi, et un interrupteur allumé](https://hangarai.dev/docs/img/ui/select.webp)

### Onglets

```html
<div class="kit-tabs" id="views" role="tablist" aria-label="View">
  <button class="kit-tab" id="tab-jobs" role="tab" type="button" aria-selected="true" aria-controls="panel-jobs">Jobs</button>
  <button class="kit-tab" id="tab-log" role="tab" type="button" aria-selected="false" aria-controls="panel-log">Log</button>
</div>
<div class="kit-tabpanel" id="panel-jobs" role="tabpanel" aria-labelledby="tab-jobs">Four jobs.</div>
<div class="kit-tabpanel" id="panel-log" role="tabpanel" aria-labelledby="tab-log" hidden>Nothing yet.</div>
```

![Deux onglets, Jobs choisi, et son contenu en dessous](https://hangarai.dev/docs/img/ui/tabs.webp)

[`hangar.ui.tabs`](#hangar.ui.tabs) les fait marcher.

## Messages

### Bandeau

```html
<div class="kit-stack">
  <p class="kit-banner"><span class="kit-banner__text">Refreshed every 30 seconds.</span></p>
  <p class="kit-banner kit-banner--warning"><span class="kit-banner__text">Showing 2,000 lines of 8,412.</span></p>
  <p class="kit-banner kit-banner--error" role="alert">
    <span class="kit-banner__text">gh did not answer. Check your connection.</span>
    <span class="kit-banner__action"><button class="kit-btn kit-btn--small" type="button">Try again</button></span>
  </p>
</div>
```

![Trois bandeaux : simple, un avertissement, et une erreur avec un bouton Try again](https://hangarai.dev/docs/img/ui/banner.webp)

### État vide

```html
<div class="kit-empty">
  <span class="kit-icon kit-icon--alert kit-empty__icon"></span>
  <p class="kit-empty__title">gh is not installed</p>
  <p class="kit-empty__text">This tab reads the CI with GitHub CLI. Install it, sign in, then try again.</p>
  <div class="kit-empty__actions"><button class="kit-btn kit-btn--small kit-btn--primary" type="button">Try again</button></div>
</div>
```

![Une icône, ce qui manque, quoi faire, et un bouton Try again](https://hangarai.dev/docs/img/ui/empty.webp)

Le même bloc dit qu’il n’y a encore rien, que quelque chose charge, ou qu’une permission manque.

## Comportements

`hangar.ui`, de `kit-ui.js`, se sert des classes ci-dessus.

### `hangar.ui.confirm(button, options)`

Pose la question à la place du bouton. Une promesse de `true` ou `false`. Annuler vient d’abord et a le focus, donc un double clic ne confirme jamais.

```js
const remove = document.getElementById("remove");
remove.onclick = async () => {
  const sure = await hangar.ui.confirm(remove, { message: "Delete this run?", confirm: "Delete" });
  if (sure) console.log("deleted");
};
```

| Option | Ce que c’est |
| --- | --- |
| `message` | La question. |
| `confirm` `cancel` | Les mots des deux boutons. |
| `danger` | `false` pour un bouton bleu au lieu d’un rouge. |
| `signal` | Un `AbortSignal` qui retire la question. La promesse a aussi `cancel()`. |

### `hangar.ui.toast(message, options?)`

Dit ce qui vient de se passer, au pied de la page, pendant 4 secondes. Une erreur reste jusqu’à ce qu’on la ferme. Rend `{ close() }`.

```js
hangar.ui.toast("Run deleted.", {
  kind: "success",
  action: { label: "Undo", onClick: () => console.log("undone") },
});
```

`kind` vaut `info`, `success`, `warning` ou `error`. `duration` est en millisecondes. Trois s’affichent à la fois.

### `hangar.ui.menu(anchor, items, options?)`

Ouvre un menu sous un bouton. Les flèches, Entrée et Échap marchent. Rappelé sur le même bouton, il le ferme.

```js
const more = document.getElementById("more");
more.onclick = () =>
  hangar.ui.menu(more, [
    { label: "Run again", onSelect: () => console.log("again") },
    { label: "Copy the link", hint: "Ctrl+C", onSelect: () => console.log("copied") },
    "-",
    { label: "Delete", danger: true, onSelect: () => console.log("deleted") },
  ]);
```

Un élément peut aussi avoir `disabled` et `checked`. `{ align: "end" }` aligne les bords droits.

### `hangar.ui.tabs(list, options?)`

Fait marcher les [onglets](#tabs), à la souris et aux flèches. `onChange` reçoit l’identifiant de l’onglet choisi. Rend `{ select(id) }`.

```js
hangar.ui.tabs(document.getElementById("views"), { onChange: (id) => console.log(id) });
```

### `hangar.ui.copyButton(button, source)`

Fait copier un texte par un bouton, ou ce que rend une fonction, et le dit un instant. `hangar.ui.copy(text)` copie seulement : une promesse qui dit si ça a marché. Il faut que ça vienne d’un clic.

```js
hangar.ui.copyButton(document.getElementById("copy"), () => location.href);
```

### `hangar.ui.list(scroller, options)`

Montre une très longue liste : seul ce qui est près de la vue est dans la page. `scroller` a besoin d’une hauteur et de `overflow: auto`.

```js
const lines = Array.from({ length: 100_000 }, (_, index) => `Line ${index + 1}`);
const list = hangar.ui.list(document.getElementById("scroller"), {
  count: lines.length,
  render: (index) => {
    const row = document.createElement("div");
    row.textContent = lines[index];
    return row;
  },
});
list.scrollTo(4500, { context: 3 });
```

Après avoir ajouté des lignes, `list.setCount(lines.length, { stick: true })` garde à la fin une vue qui y était. Il y a aussi `refresh()`, `toEnd()`, `element(index)` et `destroy()`.

### `hangar.ui.log(root, options)`

Construit un journal qui s’ouvre sur sa première erreur, ou à la fin s’il n’y en a pas, et compte les erreurs.

```js
const log = hangar.ui.log(document.getElementById("log"), {
  label: "Tests",
  lines: ["cart keeps its lines ... ok", { text: "login refuses a used code ... FAILED", kind: "error" }],
});
log.append(["1 failed, 1 passed"]);
```

Une ligne est un texte, ou `{ text, kind, time }`, avec `kind` parmi `error`, `warning` et `head`. Sans `kind`, Hangar devine les erreurs d’après les mots : donne `isError` quand tu sais mieux que lui. `open: "start"` ouvre en haut. Il y a aussi `setLines`, `next`, `previous` et `errors`.

### `hangar.ui.i18n(words)`

Rend une fonction pour la langue de Hangar. `_one` et `_other` suivent le nombre `n`.

```js
const t = hangar.ui.i18n({
  en: { jobs_one: "{n} job", jobs_other: "{n} jobs" },
  fr: { jobs_one: "{n} job", jobs_other: "{n} jobs" },
});
console.log(t("jobs", { n: 2 }));
```

`hangar.ui.locale()` vaut `en` ou `fr`.

### `hangar.ui.format`

Écrit les valeurs comme Hangar, dans la langue de la personne.

| Appel | Anglais | Français |
| --- | --- | --- |
| `format.duration(88_000)` | `1 min 28 s` | `1 min 28 s` |
| `format.since(at)` | `5 min ago` | `il y a 5 min` |
| `format.bytes(15_000)` | `15 KB` | `15 Ko` |
| `format.number(1204.5)` | `1,204.5` | `1 204,5` |
| `format.date(at)` | `Oct 31, 09:38 PM` | `31 oct., 21:38` |
| `format.clock(at, { seconds: true })` | `21:38:12` | `21:38:12` |

`at` est une `Date` ou des millisecondes.

## Jetons

Chaque couleur et chaque taille est une variable CSS. Hangar leur donne les valeurs du thème de la personne.

| Couleur | Pour |
| --- | --- |
| `--kit-bg` | La page |
| `--kit-surface` `--kit-raised` `--kit-float` | Un groupe, un bouton, ce qui flotte |
| `--kit-field` `--kit-well` | L’intérieur d’un champ, derrière du code |
| `--kit-hover` `--kit-selected` | Une ligne sous le pointeur, une ligne choisie |
| `--kit-text` `--kit-text-dim` | Le texte, et les deuxièmes lignes |
| `--kit-text-muted` `--kit-text-faint` | Les détails, sur les surfaces unies seulement |
| `--kit-line` `--kit-border` | Entre deux lignes, autour d’un contrôle |
| `--kit-accent` `--kit-on-accent` | Un bouton principal, et son texte |
| `--kit-accent-text` `--kit-accent-soft` | Un lien, une teinte légère |
| `--kit-ok` `--kit-warn` `--kit-danger` `--kit-neutral` | Un état, en texte |
| `--kit-ok-fill` `--kit-warn-fill` `--kit-neutral-fill` | Un état, en forme |
| `--kit-focus` | L’anneau du focus |

| Taille | Pour |
| --- | --- |
| `--kit-font` `--kit-mono` | La police de Hangar, et celle des terminaux |
| `--kit-fs-title` `--kit-fs-body` `--kit-fs-small` `--kit-fs-code` | 15, 13, 11,5 et 11,5 px |
| `--kit-radius-sm` `--kit-radius` `--kit-radius-lg` | 5, 6 et 8 px |
| `--kit-space-4` `--kit-space-8` `--kit-space-16` | Nommés d’après leur taille, de 2 à 24 px |
| `--kit-scale` | La taille choisie par la personne pour Hangar. Les tailles ci-dessus la suivent |
