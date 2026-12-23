# Commandes et raccourcis

Une commande est une ligne de la palette. Elle peut avoir un raccourci, prendre des arguments, donner une réponse et remplacer une commande de Hangar.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

## Ajoute une commande

```js
await hangar.commands.register('clean', 'Board · Delete what is done', async () => {
  const { tasks } = await hangar.board.get()
  const done = tasks.filter(task => task.column === 'done')
  for (const task of done) await hangar.board.delete(task.id)
  await hangar.window.notify(`${done.length} tasks deleted`)
})
```

![La palette avec les commandes d’un kit](https://hangarai.dev/docs/img/guides/palette.webp)

Le premier argument est le nom de la commande dans ton kit. Partout ailleurs, elle est connue par son identifiant complet, `<kit id>.clean`. Le second est ce que montre la palette : commence par ce sur quoi elle agit, comme Hangar le fait, pour qu’une recherche la trouve.

Si la fonction lève une erreur, la personne la voit dans un message, sous le nom du kit. Depuis Hangar 3.4.14, sa trace entière est sur la carte du kit dans **Réglages › Kits**, derrière **Détails**.

## Donne-lui un raccourci

```js
await hangar.commands.register('shell', 'Panes · Open a shell', () =>
  hangar.panes.create({ agent: 'shell', focus: true }), { shortcut: 'secondary-alt-n' })
```

Écris les touches de modification puis la touche, reliées par `-`. `secondary` est Commande sur macOS et Ctrl ailleurs. Les autres sont `ctrl`, `alt`, `shift` et `cmd`. Un raccourci tient en une frappe et demande au moins `ctrl`, `alt`, `cmd` ou `secondary` : les lettres seules sont aux terminaux.

Un raccourci qu’un autre kit utilise déjà dans ce projet est refusé, et `register` lève une erreur. Le tien l’emporte sur celui de Hangar quand ils sont identiques, donc regarde d’abord **Réglages › Raccourcis**.

## Prends des arguments, donne une réponse

Un kit peut appeler les commandes d’un autre kit du même projet. Ce que ta fonction renvoie est la réponse.

```js
await hangar.commands.register('count', 'Board · Count the tasks', async args => {
  const { tasks } = await hangar.board.get()
  return tasks.filter(task => !args?.column || task.column === args.column).length
})

const doing = await hangar.commands.execute(`${hangar.id}.count`, { column: 'doing' })
```

Depuis la palette ou un raccourci, `args` vaut `null`. Les arguments et les réponses sont du JSON. Une commande a 30 secondes pour répondre.

## Lance une commande native

```js
await hangar.commands.register('tidy', 'Panes · Tidy, then show the board', async () => {
  await hangar.commands.executeNative('panes.tidy')
  await hangar.commands.executeNative('board.open')
})
```

Voici [toutes les commandes natives](https://hangarai.dev/docs/fr/reference/native.md#commands). Elles agissent sur ce qui est à l’écran, donc le projet de ton kit doit être celui que la personne regarde. Sinon, l’appel lève `Workspace is not active`.

## Remplace une commande native

`replaces` met ta commande à la place de celle de Hangar : dans la palette, sur son raccourci et sur ses boutons.

```js
await hangar.commands.register('close', 'Panes · Close, unless an agent is at work', async () => {
  const { panes } = await hangar.panes.list()
  const busy = panes.filter(pane => pane.activity === 'working')
  if (busy.length) return hangar.window.notify(`${busy[0].name} is still at work`)
  await hangar.commands.executeNative('panes.close')
}, { replaces: 'panes.close' })
```

`executeNative` lance toujours celle de Hangar, donc ta commande peut finir par l’originale. `execute` te rappellerait.

Un seul kit à la fois peut remplacer une commande dans un projet.

## Enlève une commande

`register` renvoie un objet avec un `dispose()`. Tu en as rarement besoin : Hangar enlève les commandes d’un kit quand le kit s’arrête.

```js
const party = await hangar.commands.register('party', 'Only today', () => hangar.window.notify('Shipped!'))
setTimeout(() => party.dispose(), 1000)
```
