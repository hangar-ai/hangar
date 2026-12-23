# Focus timer

25 minutes dans la barre d’état, puis une carte qui dit que c’est l’heure de la pause.

Demande l’aperçu V4, Hangar 3.4.11 ou plus récent.

![La barre d’état avec le minuteur en marche](https://hangarai.dev/docs/img/recipes/focus-timer-bar.webp)

![La carte à la fin : Time for a break, avec les boutons 5 more minutes et Done](https://hangarai.dev/docs/img/recipes/focus-timer.webp)

[Télécharge le kit](https://hangarai.dev/docs/kits/focus-timer.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

- Un clic dans la barre d’état le lance, et l’arrête.
- **Focus timer · Start** et **Focus timer · Stop** font pareil depuis la palette.

## Le code

`focus-timer/hangar-kit.json`

```json
{
  "schema": 3,
  "id": "focus-timer",
  "name": "Focus timer",
  "description": "25 minutes in the status bar, then a break.",
  "version": "1.0.0",
  "extension": { "api": 1, "runtime": "node", "main": "main.mjs" }
}
```

`focus-timer/main.mjs`

```js
const WORK = 25 * 60
const MORE = 5 * 60

export async function activate(hangar) {
  let end = 0
  let timer
  let card

  const left = () => Math.max(0, Math.ceil((end - Date.now()) / 1000))
  const clock = seconds =>
    `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  const draw = () => timer
    ? { type: 'button', kind: 'ghost', icon: 'clock', label: clock(left()), tooltip: 'Stop the timer', onPress: 1 }
    : { type: 'button', kind: 'ghost', icon: 'clock', label: 'Focus', tooltip: 'Start 25 minutes', onPress: 1 }

  const view = await hangar.window.createView('clock', 'Focus timer', 'statusBarTrailing', draw(), toggle)

  async function start(seconds) {
    clearInterval(timer)
    await card?.dispose()
    card = undefined
    end = Date.now() + seconds * 1000
    timer = setInterval(() => tick().catch(() => {}), 1000)
    await view.update(draw())
  }

  async function stop() {
    clearInterval(timer)
    timer = undefined
    await view.update(draw())
  }

  async function toggle() {
    await (timer ? stop() : start(WORK))
  }

  async function tick() {
    if (left() > 0) return view.update(draw())
    await stop()
    card = await hangar.window.createView('break', 'Break', 'overlay', {
      type: 'column', spacing: 10, padding: 12, children: [
        { type: 'text', text: 'Time for a break', weight: 'semibold' },
        { type: 'text', text: 'Your agents keep working.', tone: 'muted' },
        { type: 'row', spacing: 8, children: [
          { type: 'button', label: '5 more minutes', onPress: 1 },
          { type: 'button', label: 'Done', kind: 'primary', onPress: 2 }
        ] }
      ]
    }, async ({ handler }) => {
      if (handler === 1) return start(MORE)
      await card?.dispose()
      card = undefined
    })
  }

  hangar.subscriptions.add({ dispose: () => clearInterval(timer) })
  // Another kit can give a length: commands.execute('focus-timer.start', { minutes: 50 }).
  await hangar.commands.register('start', 'Focus timer · Start', args => start((args?.minutes ?? WORK / 60) * 60))
  await hangar.commands.register('stop', 'Focus timer · Stop', stop)
}
```

[Télécharge le kit](https://hangarai.dev/docs/kits/focus-timer.zip) en .zip, décompresse-le, puis ajoute le dossier dans **Réglages › Kits**.

## Comment ça marche

- L’élément de la barre d’état est redessiné chaque seconde. Ça ne coûte rien : la vue est un seul bouton.
- La carte est une deuxième vue dans l’emplacement `overlay`, par-dessus la fenêtre. `dispose()` la retire.
- `start` prend un argument. Un autre kit peut l’appeler : `hangar.commands.execute('focus-timer.start', { minutes: 50 })`.
- Le minuteur garde l’heure de la fin, pas un compte, donc il reste juste même après une mise en veille.

## Fais-en le tien

- Note chaque séance avec [`hangar.memory.write`](https://hangarai.dev/docs/fr/reference/api.md#memory).
- Lance-le tout seul quand une de tes tâches passe en *doing*, avec `board.changed`.
