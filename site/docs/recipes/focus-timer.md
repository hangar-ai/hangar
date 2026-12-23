# Focus timer

25 minutes in the status bar, then a card that says it is time for a break.

Needs the V4 preview, Hangar 3.4.11 or later.

![The status bar with the timer at work](https://hangarai.dev/docs/img/recipes/focus-timer-bar.webp)

![The card at the end: Time for a break, with the buttons 5 more minutes and Done](https://hangarai.dev/docs/img/recipes/focus-timer.webp)

[Download the kit](https://hangarai.dev/docs/kits/focus-timer.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

- A click in the status bar starts it, and stops it.
- **Focus timer · Start** and **Focus timer · Stop** do the same from the palette.

## The code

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

[Download the kit](https://hangarai.dev/docs/kits/focus-timer.zip) as a .zip, unzip it, and add the folder in **Settings › Kits**.

## How it works

- The item in the status bar is drawn again each second. That is cheap: the view is one button.
- The card is a second view in the slot `overlay`, over the window. `dispose()` takes it away.
- `start` takes an argument. Another kit can call it: `hangar.commands.execute('focus-timer.start', { minutes: 50 })`.
- The timer keeps the time of the end, not a count, so it is right even after the computer slept.

## Make it yours

- Write each session down with [`hangar.memory.write`](https://hangarai.dev/docs/reference/api.md#memory).
- Start it by itself when a task of yours goes to *doing*, with `board.changed`.
