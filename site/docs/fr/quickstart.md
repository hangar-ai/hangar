# Démarrage rapide

Tu vas écrire Focus, un kit qui tient une ligne : ce qui compte aujourd’hui. Tu la tapes, tes agents peuvent la lire.

Demande Hangar V4, 3.4.11 ou plus récent.

## Avant de commencer

- **Node.js 18 ou plus récent**, dans ton `PATH`. Hangar lance ton code avec.
- **Hangar V4**, la version qu’on te recommande et celle qu’ouvre une nouvelle installation. Si tu es dans la fenêtre classique, ouvre **Réglages › Version de Hangar** et choisis **Redémarrer dans Hangar V4**. Tes projets, tes tâches et tes réglages y sont les mêmes, et la fenêtre classique reste à un clic.
- **Un projet sur cet ordinateur**, ouvert dans Hangar. Une extension tourne sur l’ordinateur qui a le projet, et pas sur un serveur.

## 1. Une commande

Crée un dossier nommé `focus`, où tu veux, avec deux fichiers.

`hangar-kit.json`

```json
{
  "schema": 3,
  "id": "focus",
  "name": "Focus",
  "description": "Keep what matters today in sight, yours and your agents’.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`main.mjs`

```js
export async function activate(hangar) {
  await hangar.commands.register('show', 'Focus · Show', () =>
    hangar.window.notify('Nothing to focus on yet'))
}
```

Le manifeste dit quel fichier lancer. Hangar appelle une fois son `activate`, avec un objet qui contient tout ce qu’un kit peut faire.

Donne-le maintenant à Hangar :

1. Ouvre les réglages avec `Ctrl+,`, ou `Cmd+,` sur macOS, et choisis **Kits**. **Gérer les kits**, dans la palette (`Ctrl+Maj+P` ou `Cmd+Maj+P`), y mène aussi.
2. Choisis **Ajouter depuis un dossier**, puis ton dossier `focus`. Il est lié, pas copié.
3. La carte du kit dit ce qu’une extension peut faire sur ton ordinateur. Celle-ci est à toi : choisis **Faire confiance et activer**.

![La page Kits des réglages, avec la carte de Focus et son bouton Faire confiance et activer](https://hangarai.dev/docs/img/quickstart/trust.webp)

La carte dit maintenant **Activé**. Ferme les réglages, ouvre la palette, tape `focus` et appuie sur Entrée. Le message s’affiche en haut à droite de la fenêtre.

![La commande dans la palette](https://hangarai.dev/docs/img/quickstart/command.webp)

## 2. Une vue

Remplace le contenu de `main.mjs`.

`main.mjs`

```js
export async function activate(hangar) {
  let focus = ''

  const draw = () => ({
    type: 'column', spacing: 12, padding: 12, children: [
      { type: 'header', title: 'Focus' },
      { type: 'textInput', id: 'focus', value: focus, placeholder: 'What matters today?', onInput: 1 },
      { type: 'text', text: focus ? 'Your agents can read it.' : 'Write one thing.', tone: 'muted' }
    ]
  })

  const view = await hangar.window.createView('panel', 'Focus', 'inspector', draw(), async event => {
    if (event.handler === 1) focus = event.value.text
    await view.update(draw())
  })

  await hangar.commands.register('show', 'Focus · Show', () => view.show(), {
    shortcut: 'secondary-alt-f'
  })
}
```

Enregistre, puis choisis **Recharger l’extension** sur la carte du kit. Appuie sur `Ctrl+Alt+F`, ou `Cmd+Option+F` sur macOS : le panneau s’ouvre à droite. Écris dedans.

![Le panneau de Focus à droite de la fenêtre, avec une ligne tapée dedans](https://hangarai.dev/docs/img/quickstart/view.webp)

- `draw` renvoie un arbre de [widgets](https://hangarai.dev/docs/fr/reference/widgets.md). Tu n’écris jamais une couleur ni une police.
- `onInput: 1` est un numéro que tu choisis. Il revient dans `event.handler` quand la personne tape, avec le texte dans `event.value`.
- `view.update` dessine le nouvel arbre. Le curseur reste où il était.

## 3. Un outil MCP

Tes agents parlent déjà au serveur MCP de Hangar. Ajoute-lui un outil, à la fin de `activate`. Voici le fichier entier.

`main.mjs`

```js
export async function activate(hangar) {
  let focus = ''

  const draw = () => ({
    type: 'column', spacing: 12, padding: 12, children: [
      { type: 'header', title: 'Focus' },
      { type: 'textInput', id: 'focus', value: focus, placeholder: 'What matters today?', onInput: 1 },
      { type: 'text', text: focus ? 'Your agents can read it.' : 'Write one thing.', tone: 'muted' }
    ]
  })

  const view = await hangar.window.createView('panel', 'Focus', 'inspector', draw(), async event => {
    if (event.handler === 1) focus = event.value.text
    await view.update(draw())
  })

  await hangar.commands.register('show', 'Focus · Show', () => view.show(), {
    shortcut: 'secondary-alt-f'
  })

  await hangar.mcp.registerTool('current_focus', {
    description: 'Read what the person wants to get done today. Call it before you choose what to work on.'
  }, () => ({ focus: focus || null }))
}
```

Choisis encore **Recharger l’extension** et retape ton focus : il vit en mémoire, donc un rechargement le vide. Demande ensuite à un agent de ce projet quel est ton focus. S’il ne voit pas l’outil, redémarre son panneau : certains agents ne lisent la liste des outils qu’à leur démarrage.

![Un agent qui lit le focus avec l’outil current_focus](https://hangarai.dev/docs/img/quickstart/tool.webp)

[Télécharge le kit](https://hangarai.dev/docs/kits/focus.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

## Quand quelque chose ne va pas

- **Le kit ne démarre pas.** La raison s’affiche en rouge sur sa carte.
- **Une commande échoue.** Son erreur s’affiche dans un message en haut à droite.
- **Une vue ou un événement échoue.** Pareil, depuis Hangar 3.4.14. La trace entière de la dernière erreur est sur la carte du kit, derrière **Détails**.
- **Ce que tu écris avec `console.log`** va dans le terminal depuis lequel Hangar a été lancé. Lance-le depuis un terminal pendant que tu écris un kit.

## Ensuite

- Lis [Commandes](https://hangarai.dev/docs/fr/guides/commands.md), [Vues](https://hangarai.dev/docs/fr/guides/views.md) et [Outils MCP](https://hangarai.dev/docs/fr/guides/mcp-tools.md) pour tout ce que chacun sait faire.
- Pars d’une [recette](https://hangarai.dev/docs/fr/recipes.md) qui ressemble à ce que tu veux.
- Sache ce que veut dire [Faire confiance et activer](https://hangarai.dev/docs/fr/guides/trust.md) avant de donner un kit à quelqu’un.
