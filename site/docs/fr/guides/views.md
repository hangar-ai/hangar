# Vues et emplacements

Tu décris un arbre de widgets. Hangar le dessine avec les siens, dans le thème de la personne.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

## Dessine un panneau

`createView` prend un nom, un titre, un [emplacement](#slots) et un arbre de [widgets](https://hangarai.dev/docs/fr/reference/widgets.md). Il te donne la vue, que tu mets à jour aussi souvent que tu veux.

`main.mjs`

```js
export async function activate(hangar) {
  let count = 0
  const draw = () => ({
    type: 'column', spacing: 12, padding: 12, children: [
      { type: 'header', title: 'Counter' },
      { type: 'text', text: `Pressed ${count} times`, tone: 'muted' },
      { type: 'button', label: 'Press me', kind: 'primary', onPress: 1 }
    ]
  })

  const view = await hangar.window.createView('counter', 'Counter', 'inspector', draw(), async event => {
    if (event.handler === 1) count++
    await view.update(draw())
  })
}
```

![Le compteur dans l’inspecteur, après trois clics](https://hangarai.dev/docs/img/guides/counter.webp)

Envoie l’arbre entier à chaque fois. Il n’y a aucun style à écrire : un widget dit ce qu’il est, `tone: 'muted'` ou `kind: 'primary'`, et Hangar choisit la couleur.

## Réponds à la personne

Un widget utilisable prend un numéro, comme `onPress: 1`. Quand il sert, ta fonction reçoit ce numéro et ce qui a été saisi.

```js
const options = [{ value: 'open', label: 'Open' }, { value: 'done', label: 'Done' }]
let search = ''
let status = 'open'

const draw = () => ({
  type: 'column', spacing: 8, padding: 12, children: [
    { type: 'search', id: 'q', placeholder: 'Find a task', value: search, onInput: 1 },
    { type: 'select', options, selected: status, onSelect: 2 }
  ]
})
const view = await hangar.window.createView('find', 'Find', 'inspector', draw(), async ({ handler, value }) => {
  if (handler === 1) search = value.text
  if (handler === 2) status = value.text
  await view.update(draw())
})
```

- `value` est absent pour un clic. Pour les autres, c’est un objet avec une seule clé, donnée avec [chaque widget](https://hangarai.dev/docs/fr/reference/widgets.md).
- Un champ affiche toujours le `value` que tu lui donnes. À chaque `onInput`, garde le texte et mets la vue à jour avec, comme ci-dessus. Sans cette mise à jour, ce que la personne tape est effacé.
- Donne un `id` à un champ, une table, un arbre ou une zone qui défile. Hangar garde sous ce nom le curseur, le tri et la position.

> **Note.** Depuis Hangar 3.4.14, une erreur dans ta fonction s’affiche à l’écran sous le nom du kit, et sa trace entière est sur la carte du kit dans **Réglages › Kits**, derrière **Détails**. Dans une version plus ancienne, elle va dans le terminal depuis lequel Hangar a été lancé, et nulle part ailleurs. Pour ce qui peut échouer, un [`banner`](https://hangarai.dev/docs/fr/reference/widgets.md#banner) dans la vue en dit plus.

## Emplacements

L’emplacement dit où va la vue.

| Emplacement | Où | Bien pour |
| --- | --- | --- |
| `navigator` | Le panneau de gauche, en onglet | Une liste à parcourir |
| `inspector` | Le panneau de droite, en onglet | Des détails à côté du travail |
| `bottomDock` | Le panneau du bas, en onglet | Ce qui est large : une table, un journal |
| `statusBarLeading` `statusBarTrailing` | La barre en bas de la fenêtre | Un état court |
| `titleBarLeading` `titleBarTrailing` | La barre du haut | Un état ou un bouton |
| `overlay` | Une carte par-dessus le coin en haut à droite | Quelque chose à traiter maintenant |

![Deux kits à deux emplacements : une branche dans la barre de titre, un minuteur dans la barre d’état](https://hangarai.dev/docs/img/guides/slots.webp)

`await view.show()` ouvre le panneau et met son onglet devant. Ça marche pour `navigator`, `inspector` et `bottomDock`, quand le projet du kit est celui à l’écran.

Un panneau ne défile pas tout seul. Mets ce qui peut grandir dans un [`scroll`](https://hangarai.dev/docs/fr/reference/widgets.md#scroll) ou une [`page`](https://hangarai.dev/docs/fr/reference/widgets.md#page).

## Remplace une vue native

Une vue peut prendre la place d’une vue de Hangar : les panneaux au centre, le navigateur, le tableau, un morceau de barre. La vue native continue de tourner derrière et revient quand la tienne part.

```js
await hangar.commands.register('focus', 'Focus · Hide the panes', async () => {
  const view = await hangar.window.replaceView('focus', 'panes.canvas', {
    type: 'empty', title: 'One thing at a time', text: 'The agents keep working.',
    actions: [{ type: 'button', label: 'Back to the panes', onPress: 1 }]
  }, () => view.dispose())
})
```

`await hangar.window.listNativeViews()` donne les vues que tu peux remplacer. Elles sont aussi [listées ici](https://hangarai.dev/docs/fr/reference/native.md#views). Les réglages et les fenêtres de dialogue ne se remplacent pas.

Un seul kit à la fois peut remplacer une vue dans un projet. Le second est refusé avec une erreur.

> **Attention.** Laisse toujours un retour. Un `panes.canvas` remplacé cache les terminaux tant que tu ne libères pas la vue ou que le kit reste activé.

## Enlève une vue

Chaque vue a un `dispose()`. Hangar les enlève aussi toutes quand le kit est désactivé, rechargé ou s’arrête.
