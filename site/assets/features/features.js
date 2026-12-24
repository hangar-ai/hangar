/* ═══════════════════════════════════════════════════════════════
   features/: the scenes the home page does not have, the field that
   filters, and the light that follows the reading.
   (assets/features/home.js first: the object and the index.)
   ═══════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const { index, SCENES, t, kit } = window.HangarFeatures;
  const { ic, br, head, main, you, say, rows, row, busy, ok, gauge, btn, bar, cup, shop, team, wish } = kit;
  const NORE = 'Atelier Nore';
  const later = '<i class="f-ring"></i>';
  const tick = (on) => `<i class="f-tick${on ? ' is-on' : ''}">${on ? ic('check') : ''}</i>`;

  /* ── the scenes ──────────────────────────────────────────────── */

  Object.assign(SCENES, {
    'one-conversation': {
      a: () => head('Ava', NORE) + main(wish() + say(t('On it. I’ll tell you when it’s ready.', 'C’est parti. Je te dis quand c’est prêt.')) + team(3), 'f-many') + bar(),
    },
    'a-copy-each': {
      a: () => head(NORE, '3 copies', ic('git-branch')) + main(rows(
        ...[['Milo', t('The payment', 'Le paiement'), 4], ['Iris', t('The page', 'La page'), 7], ['Nora', t('The receipt', 'Le reçu'), 2]].map(([who, x, n]) => row({ m: ic('copy'), who, x, end: t(`${n} files changed`, `${n} fichiers changés`) })))
        + `<div class="f-card f-late">${ic('check', 'f-ok')}<span class="f-t"><b>${t('Your project', 'Ton projet')}</b><small>${t('The three parts joined, in order. Nothing overwritten.', 'Les trois parties réunies, dans l’ordre. Rien d’écrasé.')}</small></span></div>`, 'f-tests'),
    },
    'the-board': {
      a: () => head(t('Board', 'Tableau'), NORE, '') + `<div class="f-cols">${[
        [t('To do', 'À faire'), [[t('Gift wrapping', 'Le papier cadeau')], [t('The English page', 'La page en anglais')]]],
        [t('Under way', 'En cours'), [[t('The receipt', 'Le reçu'), 'Nora', 64], [t('The tests', 'Les tests'), 'Hugo', 38]]],
        [t('Done', 'Fini'), [[t('The payment', 'Le paiement'), 'Milo'], [t('The page', 'La page'), 'Iris'], [t('The photos', 'Les photos'), 'Lina']]],
      ].map(([title, cards], c) => `<div><p class="f-soft">${title} <span>${cards.length}</span></p>${cards.map(([b, who, n]) => `<div class="f-task f-r"><b>${b}</b>${who ? `<small>${who}${c === 2 ? ic('check', 'f-ok') : ''}</small>` : ''}${n ? gauge(n, 'f-is-blue') : ''}</div>`).join('')}</div>`).join('')}</div>`,
    },
    'change-your-mind': {
      a: () => head('Ava', NORE) + main(team(3) + you(t('In fact, let people pay in three times too.', 'Finalement, permets aussi de payer en trois fois.')) + `<p class="f-soft f-read f-late">${ic('check')}${t('Read by Milo, who is adding it', 'Lu par Milo, qui l’ajoute')}</p>`, 'f-tests') + bar(),
    },
    'show-it': {
      a: () => head('Ava', NORE) + main(`<div class="f-you f-r f-with"><div class="f-shot">${cup()}</div>${t('The cup is too close to the edge.', 'La tasse est trop près du bord.')}</div>` + say(t('I see it. Iris is moving it.', 'Je vois. Iris la décale.'))) + bar(),
    },
    'project-manager': {
      a: () => head(t('All your projects', 'Tous tes projets'), '', '') + main(you(t('Where do my projects stand?', 'Où en sont mes projets\u00a0?')) + say(t('Two move forward, one waits for you.', 'Deux avancent, un t’attend.')) + rows(
        row({ m: '<i class="f-dot f-dot-warm"></i>', b: NORE, x: t('One question', 'Une question'), end: t('Waits for you', 'T’attend'), ok: 'f-warm' }),
        row({ m: busy, b: t('The blog', 'Le blog'), x: t('3 at work', '3 au travail'), end: t('60%', '60\u00a0%') }),
        row({ m: busy, b: t('Bookings', 'Réservations'), x: t('5 at work', '5 au travail'), end: t('35%', '35\u00a0%') }))),
    },
    'second-look': {
      a: () => head(t('The payment', 'Le paiement'), t('Risky', 'À risque'), ic('shield')) + main(rows(
        row({ m: ok, who: 'Milo', x: t('wrote it', 'l’a écrit'), end: br('openai') }),
        row({ m: busy, who: 'Iris', x: t('reads it, without having written it', 'le relit, sans l’avoir écrit'), end: br('claude') }))
        + `<div class="f-card f-r"><span class="f-t"><b>${t('A refund could go below zero.', 'Un remboursement peut passer sous zéro.')}</b><small>${t('To mend before it goes in', 'À corriger avant d’entrer')}</small></span></div><div class="f-rows f-late">${row({ m: ok, who: 'Milo', x: t('has mended it', 'l’a corrigé'), end: t('Accepted', 'Accepté'), ok: 'f-ok' })}</div>`, 'f-tests'),
    },
    'see-changes': {
      a: () => head(t('What changed', 'Ce qui a changé'), t('2 files', '2 fichiers'), '') + main(rows(
        row({ m: ic('file'), x: 'receipt.ts', end: '<i class="f-ok">+12</i> <i class="f-bad">−3</i>' }), row({ m: ic('file'), x: 'checkout.html', end: '<i class="f-ok">+48</i> <i class="f-bad">−9</i>' }))
        + `<div class="f-mono f-diff f-r"><p>  const lines = order.items;</p><p class="is-cut">- const total = sum(lines);</p><p class="is-add">+ const total = sum(lines)</p><p class="is-add">+   + order.delivery;</p><p>  return { lines, total };</p></div><div class="f-ends f-r">${btn(t('Undo', 'Annuler'))}${btn(t('Save', 'Enregistrer'), 1)}</div>`, 'f-tests'),
    },
    'nothing-leaves': {
      a: () => head(t('On your computer', 'Sur ton ordinateur'), '', ic('lock')) + main(rows(
        row({ m: ic('folder'), x: t('Your project', 'Ton projet'), end: t('Here', 'Ici') }),
        row({ m: ic('file'), x: t('Your conversations', 'Tes conversations'), end: t('Here', 'Ici') }),
        row({ m: ic('file'), x: t('The team’s memory', 'La mémoire de l’équipe'), end: t('Here', 'Ici') }))
        + `<div class="f-card f-ask f-r"><span class="f-t"><b>${t('Put the shop online?', 'Mettre la boutique en ligne\u00a0?')}</b><small>${t('It’s ready. You decide.', 'Elle est prête. C’est toi qui décides.')}</small></span><span class="f-ends">${btn(t('Not yet', 'Pas encore'))}${btn(t('Put online', 'Mettre en ligne'), 1)}</span></div>`, 'f-tests'),
    },
    'computer-off': {
      b: () => head(t('Server, Germany', 'Serveur, Allemagne'), t('until 7:00 am', 'jusqu’à 7:00'), ic('server')) + main(team(4), 'f-tight'),
      f: () => `<div class="f-off">${ic('moon')}<b>${t('Your computer', 'Ton ordinateur')}</b><span>${t('Off', 'Éteint')}</span></div>`,
    },
    'picks-up': {
      a: () => head('Ava', NORE) + main(wish() + say(t('On it. Four of us.', 'C’est parti. On s’y met à quatre.')) + `<p class="f-cut f-r"><span>${t('Computer restarted, 9:12 am', 'Ordinateur redémarré, 9:12')}</span></p>` + say(t('I’m back. The receipt was left: Nora takes it up again.', 'Me revoilà. Il restait le reçu\u00a0: Nora le reprend.')) + rows(row({ m: busy, who: 'Nora', x: t('The receipt', 'Le reçu'), end: br('antigravity'), load: 61 }))),
    },
    'your-server': {
      b: () => head(t('Your server', 'Ton serveur'), 'Linux', ic('server')) + main(team(4), 'f-tight'),
      f: () => head(t('This computer', 'Cet ordinateur'), '', ic('laptop')) + main(rows(row({ m: ic('folder'), b: NORE, x: t('on your server', 'sur ton serveur') }), row({ m: ic('folder'), b: t('The blog', 'Le blog'), x: t('here', 'ici') })), 'f-tight'),
    },
    discord: {
      a: () => head('# atelier-nore', t('On your server', 'Sur ton serveur'), '') + main([
        ['A', 'Ava', t('10:14 pm', '22:14'), t('Milo has finished the payment. The tests pass.', 'Milo a fini le paiement. Les tests passent.')],
        ['A', 'Ava', t('10:16 pm', '22:16'), `${t('Do you ship outside Europe?', 'Tu livres en dehors de l’Europe\u00a0?')}<span class="f-ends">${btn(t('Europe only', 'En Europe'), 1)}${btn(t('Worldwide', 'Partout'))}</span>`],
        [t('Y', 'T'), t('You', 'Toi'), t('10:17 pm', '22:17'), t('Europe only, for €5.', 'En Europe, pour 5\u00a0€.')],
      ].map(([l, who, h, text], n) => `<div class="f-post f-r"><i>${l}</i><div><b>${who}</b> <small>${h}</small><div>${text}</div></div></div>`).join('')),
    },
    dictation: {
      a: () => head('Ava', NORE) + main(`<p class="f-voice f-r">${[3, 5, 9, 14, 8, 12, 18, 11, 6, 9, 16, 20, 13, 7, 10, 17, 12, 8, 5, 11, 15, 9, 6, 4, 8, 13, 7, 4].map((h) => `<i style="height:${h / 10}em"></i>`).join('')}</p><p class="f-soft f-mid f-r">${ic('mic')}${t('Let go when you’re done', 'Relâche quand tu as fini')}</p>`, 'f-low') + bar(`<b>${t('Add a button to give it as a present', 'Ajoute un bouton pour offrir la tasse')}</b>`),
    },
    'your-ais': {
      a: () => head(t('Your AIs', 'Tes IA'), '', '') + main(rows(
        ...[['claude', 'Claude Code', '', t('Your account', 'Ton compte')], ['openai', 'Codex', t('beta', 'bêta'), t('Your account', 'Ton compte')], ['opencode', 'OpenCode', '', t('Your account', 'Ton compte')]].map(([a, n, tag, x]) => row({ m: br(a), x: `<span class="f-hi">${n}</span> <small class="f-tag">${tag}</small>`, end: x, cls: 'f-tall' })),
        row({ m: br('antigravity'), x: `<span class="f-hi">Antigravity</span> <small class="f-tag">${t('beta', 'bêta')}</small>`, end: btn(t('Install', 'Installer'), 1), cls: 'f-tall' })) + `<p class="f-soft f-r f-after">${t('One is enough to start.', 'Une seule suffit pour commencer.')}</p>`, 'f-tight'),
    },
    'what-it-uses': {
      a: () => head(t('This week', 'Cette semaine'), '', '') + main(`<div class="f-days f-r">${[34, 58, 42, 88, 71, 25, 12].map((h, i) => `<span><i class="f-fill-up" style="height:${h}%"></i><small>${t('MTWTFSS', 'LMMJVSD')[i]}</small></span>`).join('')}</div>`
        + rows(row({ x: NORE, end: t('62%', '62\u00a0%') }), row({ x: t('The blog', 'Le blog'), end: t('27%', '27\u00a0%') }), row({ x: t('Bookings', 'Réservations'), end: t('11%', '11\u00a0%') }))
        + `<div class="f-budget f-r"><p><span>${t('Credits spent today', 'Crédits dépensés aujourd’hui')}</span><span>${t('38 out of 100', '38 sur 100')}</span></p>${gauge(38, 'f-is-go')}</div>`, 'f-tests'),
    },
    'other-models': {
      a: () => head('Hangar Harness', t('V4 preview', 'Aperçu V4'), '') + main(rows(
        ...[['OpenAI', t('With your key', 'Avec ta clé')], ['Google Gemini', t('With your key', 'Avec ta clé')], ['OpenRouter', t('With your key', 'Avec ta clé')], ['Groq', t('With your key', 'Avec ta clé')]].map(([x, end]) => row({ x: `<span class="f-hi">${x}</span>`, end })),
        row({ b: 'Ollama', x: t('Nothing leaves your computer', 'Rien ne sort de ton ordinateur'), end: t('On this computer', 'Sur cet ordinateur'), ok: 'f-ok', cls: 'f-tall' })), 'f-tight') + bar(),
    },
    images: {
      a: () => head('Iris', NORE) + main(you(t('The same cup, on a plain background.', 'La même tasse, sur un fond uni.')) + `<div class="f-drawn f-r"><div class="f-shot">${cup()}</div></div><p class="f-soft f-read f-late">${ic('check')}${t('Saved in your project: cobalt-cup.png', 'Rangée dans ton projet\u00a0: tasse-cobalt.png')}</p>`, 'f-tests'),
    },
    'share-links': {
      a: () => head(t('Shared', 'Partagé'), '', ic('link')) + main(`<div class="f-link f-r"><div class="f-qr"><svg viewBox="0 0 25 25" shape-rendering="crispEdges"><path d="M0 0h7v1h-7zM9 0h3v1h-3zM16 0h1v1h-1zM18 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM9 1h1v1h-1zM11 1h1v1h-1zM14 1h2v1h-2zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM8 2h2v1h-2zM16 2h1v1h-1zM18 2h1v1h-1zM20 2h3v1h-3zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h7v1h-7zM18 3h1v1h-1zM20 3h3v1h-3zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM8 4h1v1h-1zM10 4h3v1h-3zM18 4h1v1h-1zM20 4h3v1h-3zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h2v1h-2zM11 5h2v1h-2zM14 5h3v1h-3zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h7v1h-7zM8 7h4v1h-4zM14 7h2v1h-2zM0 8h1v1h-1zM2 8h5v1h-5zM9 8h3v1h-3zM13 8h2v1h-2zM18 8h5v1h-5zM4 9h1v1h-1zM8 9h2v1h-2zM11 9h2v1h-2zM14 9h1v1h-1zM16 9h1v1h-1zM19 9h1v1h-1zM23 9h1v1h-1zM0 10h4v1h-4zM5 10h2v1h-2zM13 10h4v1h-4zM18 10h1v1h-1zM21 10h1v1h-1zM23 10h2v1h-2zM0 11h1v1h-1zM3 11h1v1h-1zM7 11h4v1h-4zM15 11h1v1h-1zM17 11h2v1h-2zM20 11h1v1h-1zM24 11h1v1h-1zM6 12h1v1h-1zM8 12h1v1h-1zM10 12h2v1h-2zM15 12h1v1h-1zM17 12h2v1h-2zM20 12h1v1h-1zM22 12h3v1h-3zM0 13h4v1h-4zM5 13h1v1h-1zM8 13h2v1h-2zM12 13h2v1h-2zM16 13h1v1h-1zM19 13h1v1h-1zM21 13h1v1h-1zM23 13h1v1h-1zM0 14h1v1h-1zM4 14h3v1h-3zM10 14h1v1h-1zM13 14h3v1h-3zM17 14h1v1h-1zM19 14h3v1h-3zM23 14h2v1h-2zM0 15h1v1h-1zM4 15h2v1h-2zM7 15h1v1h-1zM10 15h1v1h-1zM12 15h2v1h-2zM19 15h2v1h-2zM24 15h1v1h-1zM0 16h1v1h-1zM2 16h2v1h-2zM5 16h3v1h-3zM12 16h1v1h-1zM14 16h7v1h-7zM22 16h1v1h-1zM8 17h1v1h-1zM16 17h1v1h-1zM20 17h2v1h-2zM0 18h7v1h-7zM9 18h1v1h-1zM11 18h2v1h-2zM16 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM22 18h3v1h-3zM0 19h1v1h-1zM6 19h1v1h-1zM8 19h1v1h-1zM10 19h2v1h-2zM14 19h1v1h-1zM16 19h1v1h-1zM20 19h2v1h-2zM24 19h1v1h-1zM0 20h1v1h-1zM2 20h3v1h-3zM6 20h1v1h-1zM8 20h2v1h-2zM11 20h1v1h-1zM15 20h6v1h-6zM22 20h3v1h-3zM0 21h1v1h-1zM2 21h3v1h-3zM6 21h1v1h-1zM8 21h2v1h-2zM12 21h3v1h-3zM17 21h2v1h-2zM20 21h5v1h-5zM0 22h1v1h-1zM2 22h3v1h-3zM6 22h1v1h-1zM8 22h2v1h-2zM13 22h3v1h-3zM21 22h2v1h-2zM24 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM12 23h2v1h-2zM15 23h7v1h-7zM24 23h1v1h-1zM0 24h7v1h-7zM8 24h1v1h-1zM10 24h1v1h-1zM12 24h1v1h-1zM14 24h1v1h-1zM17 24h1v1h-1zM19 24h6v1h-6z"/></svg></div><div><b>${t('The payment page', 'La page de paiement')}</b><p class="f-soft">hangarai.dev/s/…</p><p class="f-soft">${t('Online for 30 days', 'En ligne pour 30\u00a0jours')}</p><span class="f-ends">${btn(t('Copy the link', 'Copier le lien'), 1)}</span></div></div>` + rows(row({ m: ic('file'), x: 'Catalogue.pdf', end: t('12 days left', 'encore 12\u00a0jours') }), row({ m: ic('image'), x: t('Cobalt cup', 'Tasse cobalt'), end: t('26 days left', 'encore 26\u00a0jours') }))),
    },
    replays: {
      a: () => head(t('A night at Atelier Nore', 'Une nuit à l’Atelier Nore'), t('8 h in 1 min', '8\u00a0h en 1\u00a0min'), '') + main(rows(
        row({ m: ok, who: 'Milo', x: t('The payment', 'Le paiement'), end: t('11:40 pm', '23:40') }), row({ m: ok, who: 'Nora', x: t('The receipt', 'Le reçu'), end: t('2:15 am', '2:15') }), row({ m: busy, who: 'Iris', x: t('The page', 'La page'), end: t('3:08 am', '3:08'), load: 66 }), row({ m: later, who: 'Hugo', x: t('The tests', 'Les tests') }))
        + `<div class="f-time f-r"><i class="f-play">${ic('play')}</i><div>${gauge(58, 'f-is-blue')}<p><span>${t('10:14 pm', '22:14')}</span><span>${t('3:08 am', '3:08')}</span><span>${t('7:02 am', '7:02')}</span></p></div></div>`, 'f-tests'),
    },
    'meeting-notes': {
      a: () => head(t('Meeting, 10:00 am', 'Réunion, 10:00'), t('24 min', '24\u00a0min'), ic('mic')) + main(`<div class="f-heard f-r"><p>${t('“We can keep the white box,”', '«\u00a0On peut garder la boîte blanche,\u00a0»')}</p><p>${t('“and offer the ribbon at Christmas.”', '«\u00a0et offrir le ruban à Noël.\u00a0»')}</p></div><p class="f-big f-r">${t('What was decided', 'Ce qui a été décidé')}</p>` + rows(
        row({ m: ok, x: t('Keep the white box', 'Garder la boîte blanche') }), row({ m: ok, x: t('A free ribbon in December', 'Un ruban offert en décembre') })) + `<div class="f-ends f-r">${btn(t('Hand it to the team', 'Confier à l’équipe'), 1)}</div>`, 'f-tests'),
    },
    kits: {
      a: () => head(t('Library', 'Bibliothèque'), '', '') + main(rows(
        row({ b: 'Focus timer', x: t('25 minutes, then a break', '25\u00a0minutes, puis une pause'), end: t('Added', 'Ajouté'), ok: 'f-ok', cls: 'f-tall' }),
        row({ b: 'Todo finder', x: t('All that was left for later in your project', 'Tout ce qui a été remis à plus tard dans ton projet'), end: btn(t('Add', 'Ajouter')), cls: 'f-tall' }),
        row({ b: 'Standup', x: t('Under way, on hold, done since yesterday', 'En cours, en attente, fini depuis hier'), end: btn(t('Add', 'Ajouter')), cls: 'f-tall' }),
        row({ b: t('Yours', 'Le tien'), x: t('Describe it: your team writes it', 'Décris-le\u00a0: ton équipe l’écrit'), end: btn(t('Start', 'Commencer'), 1), cls: 'f-tall' })), 'f-tight'),
    },
    refresh: {
      a: () => head(t('Make it new again', 'Remettre à neuf'), NORE, '') + main(rows(
        row({ m: tick(1), b: t('3 notes no longer true', '3 notes qui ne sont plus vraies'), x: t('“Delivery is free”', '«\u00a0La livraison est gratuite\u00a0»'), cls: 'f-tall' }),
        row({ m: tick(1), b: t('12 tasks finished long ago', '12 tâches finies depuis longtemps'), x: t('To put away', 'À ranger'), cls: 'f-tall' }),
        row({ m: tick(1), b: t('7 old copies', '7 vieilles copies'), x: t('Already in your project', 'Déjà dans ton projet'), cls: 'f-tall' }),
        row({ m: tick(0), b: t('1 task to look at again', '1 tâche à revoir'), x: t('You decide', 'À toi de voir'), cls: 'f-tall' })) + `<div class="f-ends f-r f-after">${btn(t('Undo everything', 'Tout annuler'))}${btn(t('Tidy', 'Ranger'), 1)}</div>`, 'f-tight'),
    },
    terminal: {
      a: () => head('Milo', 'Codex', br('openai')) + `<div class="f-main f-mono f-term">${[
        t('› Let customers pay in one tap', '› Payer en un geste'), '', t('• I read the shop’s page.', '• J’ai lu la page de la boutique.'), t('• Edited <u>src/checkout.ts:42</u>', '• Modifié <u>src/checkout.ts:42</u>'), t('• Edited <u>src/pay.ts:7</u>', '• Modifié <u>src/pay.ts:7</u>'), '', '$ npm test', t('<i class="f-ok">✓</i> 24 passed', '<i class="f-ok">✓</i> 24 réussis'), '', '<i class="f-caret"></i>'].map((l) => `<p class="f-r">${l || ' '}</p>`).join('')}</div>`,
    },
    light: {
      a: () => head(t('33 themes', '33 thèmes'), 'Graphite', '') + main(`<div class="f-themes f-r"><i class="is-on" style="--g:#121316;--h:#1b1c1f;--i:#c8c9ce;--j:#3e8bff"></i><i style="--g:#1a1b26;--h:#23242f;--i:#c0caf5;--j:#7aa2f7"></i><i style="--g:#1e1e2e;--h:#272736;--i:#cdd6f4;--j:#cba6f7"></i><i style="--g:#282a36;--h:#31333e;--i:#f8f8f2;--j:#bd93f9"></i><i style="--g:#282c34;--h:#31343c;--i:#b1b8c4;--j:#61afef"></i><i style="--g:#2e3440;--h:#363c48;--i:#d8dee9;--j:#88c0d0"></i><i style="--g:#282828;--h:#313131;--i:#ebdbb2;--j:#fabd2f"></i><i style="--g:#0d1117;--h:#171b20;--i:#c9d1d9;--j:#58a6ff"></i><i style="--g:#0b0e14;--h:#15181d;--i:#bfbdb6;--j:#e6b450"></i><i style="--g:#191724;--h:#22202d;--i:#e0def4;--j:#c4a7e7"></i><i style="--g:#002b36;--h:#0a333e;--i:#a5b1b3;--j:#2aa198"></i><i style="--g:#1e1e1e;--h:#272727;--i:#cccccc;--j:#0078d4"></i><i style="--g:#011627;--h:#0b1f30;--i:#d6deeb;--j:#82aaff"></i><i style="--g:#2d2a2e;--h:#353336;--i:#fcfcfa;--j:#ffd866"></i><i style="--g:#292d3e;--h:#323546;--i:#b3b8d5;--j:#c792ea"></i><i style="--g:#262335;--h:#2f2c3d;--i:#f8f8f2;--j:#ff7edb"></i><i style="--g:#193549;--h:#223d50;--i:#ffffff;--j:#ffc600"></i><i style="--g:#2d2b55;--h:#35335c;--i:#ffffff;--j:#fad000"></i><i style="--g:#23262e;--h:#2c2f36;--i:#d5ced9;--j:#00e8c6"></i><i style="--g:#1f2430;--h:#282d38;--i:#cccac2;--j:#ffcc66"></i><i style="--g:#1c1e26;--h:#25272f;--i:#d5d8da;--j:#e95678"></i><i style="--g:#292a2b;--h:#323333;--i:#e6e6e6;--j:#19f9d8"></i><i style="--g:#1f1f28;--h:#282831;--i:#dcd7ba;--j:#7e9cd8"></i><i style="--g:#2d353b;--h:#353d43;--i:#d3c6aa;--j:#a7c080"></i><i style="--g:#1b1e28;--h:#242731;--i:#a6accd;--j:#5de4c7"></i><i style="--g:#eff1f5;--h:#e5e7eb;--i:#4c4f69;--j:#8839ef"></i><i style="--g:#ffffff;--h:#f5f5f5;--i:#24292f;--j:#0969da"></i><i style="--g:#fafafa;--h:#f0f0f0;--i:#383a42;--j:#4078f2"></i><i style="--g:#fdf6e3;--h:#f3ecda;--i:#4d5e64;--j:#268bd2"></i><i style="--g:#f5f5f5;--h:#ebebeb;--i:#333333;--j:#325cc0"></i><i style="--g:#fcfcfc;--h:#f2f2f2;--i:#595e63;--j:#f2ae49"></i><i style="--g:#faf4ed;--h:#f0eae4;--i:#575279;--j:#907aa9"></i><i style="--g:#fbfbfb;--h:#f1f1f1;--i:#403f53;--j:#288ed7"></i></div>`),
    },
    company: {
      a: () => head('Maison Nore', t('12 seats', '12 places'), '') + main(rows(
        row({ b: 'Clara', x: t('Owner', 'Propriétaire'), end: t('Everything', 'Tout') }), row({ b: 'Sacha', x: t('Administrator', 'Admin'), end: t('Seats and rules', 'Places et règles') }), row({ b: 'Paul', x: t('Member', 'Membre'), end: t('Their projects', 'Ses projets') }))
        + `<div class="f-card f-r">${ic('shield')}<span class="f-t"><b>${t('Rules for every computer', 'Règles pour chaque ordinateur')}</b><small>${t('Signed, and applied at once', 'Signées, et appliquées tout de suite')}</small></span></div><div class="f-budget f-r"><p><span>${t('Shared credits', 'Crédits en commun')}</span><span>${t('18,400 left', 'il en reste 18\u00a0400')}</span></p>${gauge(61, 'f-is-go')}</div>`, 'f-tests'),
    },
  });

  /* ── the page ────────────────────────────────────────────────── */

  const box = document.querySelector('.f-page');
  if (!box) return;
  const form = box.querySelector('.f-find');
  const field = form.querySelector('input');
  const clear = form.querySelector('button');
  const said = box.querySelector('.f-found');
  const none = box.querySelector('.f-none');
  const groups = [...box.querySelectorAll('.f-group')];
  const list = box.querySelector('.f-list');

  // A line chosen (its address, a click, the keyboard) keeps the light until one
  // scrolls away from it, whatever with: the wheel, a finger, a key, the scroll bar.
  let held = null;
  const hold = () => { held = { at: performance.now(), y: scrollY }; };
  function holding() {
    if (!held) return false;
    if (performance.now() - held.at < 400) held.y = scrollY; // the page is only coming to it
    else if (Math.abs(scrollY - held.y) > 60) held = null;
    return !!held;
  }
  let page;

  // The line being read: at the top of the page the first, at its end the last.
  function read() {
    if (!page.wide.matches || holding()) return;
    const seen = page.lines.filter((li) => !li.hidden);
    if (!seen.length) return;
    const r = list.getBoundingClientRect();
    // Just under the field, on a page magnified or not.
    const from = 150 * (form.getBoundingClientRect().height / form.offsetHeight || 1);
    const room = innerHeight - from;
    // It comes down to a third of the screen, stays there, and goes to the foot at the end.
    const all = Math.max(1, r.height - room);
    const done = Math.min(all, Math.max(0, from - r.top));
    const p = all < 1.7 * room ? done / all : 0.33 * Math.min(1, done / (0.7 * room)) + 0.67 * Math.max(0, 1 - (all - done) / room);
    const at = r.height < room ? r.top : from + p * room;
    let best = seen[0];
    for (const li of seen) if (li.getBoundingClientRect().top <= at) best = li;
    // Its name gone under the field, the light is already on the next.
    const under = form.getBoundingClientRect().bottom;
    const next = seen[seen.indexOf(best) + 1];
    if (next && best.querySelector('.f-name').getBoundingClientRect().top < under) best = next;
    page.light(best, false, 130);
  }
  let asked = 0;
  addEventListener('scroll', () => { asked ||= requestAnimationFrame(() => { asked = 0; read(); }); }, { passive: true });

  // Reached with the keyboard: the page may scroll to show it, the light stays on it.
  box.addEventListener('focusin', (e) => { if (e.target.closest('.f-line') && e.target.matches(':focus-visible')) hold(); });
  // Chosen: it takes the light where it stands, and the address says which it is.
  box.addEventListener('click', (e) => {
    const li = e.target.closest('.f-name')?.closest('.f-line');
    if (!li || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (page.wide.matches) {
      hold();
      page.light(li);
    }
    const shown = page.wide.matches || li.classList.contains('is-open');
    history.replaceState(history.state, '', shown ? `#${li.id}` : location.pathname + location.search);
    e.preventDefault();
  });

  // features/#night-shift
  function go(instant) {
    const li = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!li || !page.lines.includes(li)) return;
    if (li.hidden) { field.value = ''; filter(); }
    hold();
    if (page.wide.matches) page.light(li, instant);
    else if (!li.classList.contains('is-open')) page.unfold(li, true);
    li.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  /* ── the field ───────────────────────────────────────────────── */

  const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const SMALL = new Set('a an and are can do does for how i in is it me my of on or the to with au aux avec ce ces comment dans de des du elle en est et il j je l la le les ma mes mon ou par peut peux pour qu que qui s sa ses son sur t ta te tes ton tu un une y'.split(' '));
  const book = [...box.querySelectorAll('.f-line')].map((li) => {
    // Both languages, whichever is shown.
    const read = (of, what) => [...of.querySelectorAll(what)].map((e) => [...e.children].map((c) => c.textContent).join(' ') || e.textContent).join(' ');
    const name = plain(read(li, '.f-name')).split(' ');
    const words = plain(`${li.dataset.find} ${read(li.closest('.f-group'), '.f-label')}`).split(' ');
    const text = plain(read(li, '.f-says, .f-limit')).split(' ');
    return { li, near: [...name, ...words], all: [...new Set([...name, ...words, ...text])] };
  });
  // One letter wrong, missing or swapped is still the word (two in a long one).
  function apart(a, b, most) {
    if (Math.abs(a.length - b.length) > most) return most + 1;
    let two = [];
    let one = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const now = [i];
      for (let j = 1; j <= b.length; j++) {
        now[j] = Math.min(one[j] + 1, now[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], two[j - 2] + 1);
      }
      two = one;
      one = now;
    }
    return one[b.length];
  }
  const begins = (words, q) => words.some((w) => w.startsWith(q));
  const close = (words, q) => {
    const most = q.length > 6 ? 2 : q.length > 3 ? 1 : 0;
    return most > 0 && words.some((w) => w.length > 2 && apart(w.slice(0, Math.max(q.length, w.length > q.length + 2 ? q.length : w.length)), q, most) <= most);
  };

  function find(text) {
    const asks = plain(text).split(' ').filter(Boolean);
    const q = asks.length > 1 ? asks.filter((w, i) => !SMALL.has(w) || (i === asks.length - 1 && w.length > 2)) : asks;
    if (!q.length) return { all: true };
    let found = book.filter((b) => q.every((w) => begins(b.all, w)));
    if (!found.length) found = book.filter((b) => q.every((w) => begins(b.all, w) || close(b.near, w)));
    if (found.length) return { found };
    // Nothing has all of it: what has the most of it, three lines at most.
    const score = (b) => q.reduce((n, w) => n + (w.length < 3 ? 0 : begins(b.near, w) ? 3 : close(b.near, w) ? 2 : begins(b.all, w) ? 1 : 0), 0);
    const near = book.map((b) => ({ ...b, n: score(b) })).filter((b) => b.n > 0).sort((a, b) => b.n - a.n).slice(0, 3);
    return { near };
  }

  let sayT = 0;
  function filter() {
    const text = field.value.trim();
    const r = find(text);
    const shown = new Set((r.found || r.near || []).map((b) => b.li));
    const open = box.querySelector('.is-open');
    let again = false;
    if (open && !r.all) page.unfold(null);
    if (!open && r.all && !page.wide.matches) again = true;
    for (const b of book) b.li.hidden = !r.all && !shown.has(b.li);
    if (again) page.unfold(page.lines[0], true);
    for (const g of groups) g.hidden = !g.querySelector('.f-line:not([hidden])');
    box.classList.toggle('is-finding', !r.all);
    clear.hidden = !field.value;
    none.hidden = !r.near;
    none.classList.toggle('is-near', !!r.near?.length);
    if (r.near) none.querySelectorAll('q').forEach((q) => { q.textContent = (text.length > 60 ? `${text.slice(0, 58).trim()}…` : text).replace(/ ([?!:;»])/g, '\u00a0$1'); });
    box.classList.toggle('is-empty', !!r.near && !r.near.length);
    if (page.wide.matches) {
      held = null;
      read();
    }
    clearTimeout(sayT);
    sayT = setTimeout(() => {
      const n = shown.size;
      said.textContent = r.all ? '' : r.found ? t(`${n} feature${n > 1 ? 's' : ''}`, `${n} fonctionnalité${n > 1 ? 's' : ''}`) : none.innerText;
    }, 500);
  }

  page = index(box);
  field.addEventListener('input', () => {
    filter();
    // The results stand under the field, wherever one was in the list.
    const top = form.getBoundingClientRect();
    const first = list.getBoundingClientRect().top;
    if (first < top.top) scrollBy({ top: first - top.bottom - 8, behavior: 'instant' });
  });
  clear.addEventListener('click', () => { field.value = ''; filter(); field.focus(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const first = page.lines.find((li) => !li.hidden);
    if (!first) return;
    if (page.wide.matches) first.querySelector('.f-name').focus();
    else { field.blur(); if (!first.classList.contains('is-open')) page.unfold(first); }
  });
  field.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !field.value) return;
    e.preventDefault();
    field.value = '';
    filter();
  });
  addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    e.preventDefault();
    field.focus();
    field.select();
  });
  addEventListener('hashchange', () => go(false));
  const label = () => { field.placeholder = t(field.dataset.en, field.dataset.fr); };
  window.HangarLang?.on(label);
  label();
  if (field.value) filter(); // kept by the browser on a reload
  go(true);
  read();
})();
