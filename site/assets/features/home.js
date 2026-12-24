/* ═══════════════════════════════════════════════════════════════
   Everything it does: the index, and the object beside it

     1. the object: one window, a second one behind, a small one in
        front, and a phone. A scene says which of them stand, and what
        they hold: { a, b, f, p }, each a function that writes it
     2. the ten scenes of the home page (features.js adds the others)
     3. the index: the line one points at, or opens with a finger

   Icons: Lucide (LUCIDE-LICENSE). Without script, the page reads as
   text: every line has its sentence under it.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const root = document.documentElement;
  const here = document.currentScript.src.replace(/[^/]*$/, '');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const t = (en, fr) => (root.dataset.lang === 'fr' ? fr : en);

  /* ── 1. the object ───────────────────────────────────────────── */

  const ICONS = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    'arrow-up': '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    mic: '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
    play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
    file: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    'undo-2': '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    moon: '<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>',
    server: '<rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
    laptop: '<path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"/><path d="M20.054 15.987H3.946"/>',
    'git-branch': '<path d="M15 6a9 9 0 0 0-9 9V3"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    bell: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
  };
  const BRANDS = {
    claude: ['0 0 256 257', '<path d="m50.228 170.321 50.357-28.257.843-2.463-.843-1.361h-2.462l-8.426-.518-28.775-.778-24.952-1.037-24.175-1.296-6.092-1.297L0 125.796l.583-3.759 5.12-3.434 7.324.648 16.202 1.101 24.304 1.685 17.629 1.037 26.118 2.722h4.148l.583-1.685-1.426-1.037-1.101-1.037-25.147-17.045-27.22-18.017-14.258-10.37-7.713-5.25-3.888-4.925-1.685-10.758 7-7.713 9.397.649 2.398.648 9.527 7.323 20.35 15.75L94.817 91.9l3.889 3.24 1.555-1.102.195-.777-1.75-2.917-14.453-26.118-15.425-26.572-6.87-11.018-1.814-6.61c-.648-2.723-1.102-4.991-1.102-7.778l7.972-10.823L71.42 0 82.05 1.426l4.472 3.888 6.61 15.101 10.694 23.786 16.591 32.34 4.861 9.592 2.592 8.879.973 2.722h1.685v-1.556l1.36-18.211 2.528-22.36 2.463-28.776.843-8.1 4.018-9.722 7.971-5.25 6.222 2.981 5.12 7.324-.713 4.73-3.046 19.768-5.962 30.98-3.889 20.739h2.268l2.593-2.593 10.499-13.934 17.628-22.036 7.778-8.749 9.073-9.657 5.833-4.601h11.018l8.1 12.055-3.628 12.443-11.342 14.388-9.398 12.184-13.48 18.147-8.426 14.518.778 1.166 2.01-.194 30.46-6.481 16.462-2.982 19.637-3.37 8.88 4.148.971 4.213-3.5 8.62-20.998 5.184-24.628 4.926-36.682 8.685-.454.324.519.648 16.526 1.555 7.065.389h17.304l32.21 2.398 8.426 5.574 5.055 6.805-.843 5.184-12.962 6.611-17.498-4.148-40.83-9.721-14-3.5h-1.944v1.167l11.666 11.406 21.387 19.314 26.767 24.887 1.36 6.157-3.434 4.86-3.63-.518-23.526-17.693-9.073-7.972-20.545-17.304h-1.36v1.814l4.73 6.935 25.017 37.59 1.296 11.536-1.814 3.76-6.481 2.268-7.13-1.297-14.647-20.544-15.1-23.138-12.185-20.739-1.49.843-7.194 77.448-3.37 3.953-7.778 2.981-6.48-4.925-3.436-7.972 3.435-15.749 4.148-20.544 3.37-16.333 3.046-20.285 1.815-6.74-.13-.454-1.49.194-15.295 20.999-23.267 31.433-18.406 19.702-4.407 1.75-7.648-3.954.713-7.064 4.277-6.286 25.47-32.405 15.36-20.092 9.917-11.6-.065-1.686h-.583L44.07 198.125l-12.055 1.555-5.185-4.86.648-7.972 2.463-2.593 20.35-13.999-.064.065Z"/>'],
    openai: ['100 100 411 411', '<path fill-rule="evenodd" clip-rule="evenodd" d="M252.794 108.802C289.191 99.0484 326.265 110.305 351.148 135.135C385.113 126.072 422.85 134.862 449.492 161.505C476.136 188.149 484.925 225.888 475.862 259.85V259.854C500.696 284.735 511.95 321.81 502.198 358.207C492.447 394.602 464.161 421.084 430.215 430.217C421.083 464.162 394.603 492.448 358.206 502.199C321.812 511.951 284.734 500.693 259.852 475.864C225.887 484.927 188.15 476.137 161.507 449.495C134.864 422.851 126.073 385.111 135.136 351.149C110.304 326.266 99.0496 289.192 108.801 252.795C118.552 216.4 146.84 189.918 180.784 180.785C189.917 146.841 216.396 118.553 252.794 108.802ZM374.292 407.145C374.292 411.271 372.092 415.086 368.517 417.148L283.723 466.102C302.487 480.585 327.555 486.459 352.217 479.852C386.997 470.532 410.068 439.312 410.555 405.006V317.717C410.555 315.08 409.125 312.621 406.843 311.303L374.292 292.509V407.145ZM251.868 415.897C248.296 417.959 243.893 417.959 240.317 415.897L155.526 366.942C152.366 390.436 159.811 415.08 177.866 433.136H177.863C203.325 458.594 241.896 462.962 271.85 446.232L347.449 402.586C349.735 401.268 351.148 398.8 351.148 396.163V358.579L251.868 415.897ZM368.602 220.628C366.319 219.309 363.474 219.318 361.191 220.637L328.641 239.431L427.921 296.749C431.496 298.811 433.697 302.627 433.697 306.752V404.661C455.622 395.654 473.244 376.881 479.851 352.218C489.169 317.442 473.668 281.85 444.201 264.274L368.602 220.628ZM177.303 206.34C155.377 215.348 137.756 234.122 131.148 258.783C121.832 293.561 137.331 329.153 166.799 346.727L242.398 390.373C244.68 391.692 247.525 391.684 249.807 390.366L282.357 371.572L183.078 314.253C179.504 312.189 177.303 308.375 177.303 304.251V206.34ZM259.849 279.145V331.858L305.5 358.213L351.15 331.858V279.145L305.5 252.789L259.849 279.145ZM327.276 144.9C308.512 130.418 283.445 124.543 258.782 131.15C224.002 140.471 200.931 171.691 200.445 205.995V293.286C200.445 295.923 201.875 298.381 204.158 299.7L236.707 318.493V203.856C236.707 199.731 238.909 195.916 242.483 193.853L327.276 144.9ZM433.137 177.867C407.675 152.407 369.103 148.038 339.149 164.769L263.55 208.415C261.265 209.734 259.852 212.202 259.852 214.838V252.423L359.132 195.105C362.703 193.041 367.108 193.041 370.682 195.105L455.473 244.06C458.635 220.567 451.189 195.922 433.135 177.867H433.137Z"/>'],
    antigravity: ['0 0 24 24', '<path d="M12 2.2c1.1 0 2.05.62 2.55 1.62l6.9 14.3c.68 1.4-.34 3.03-1.9 3.03-.8 0-1.54-.45-1.91-1.17-1.46-2.85-3.44-4.23-5.64-4.23s-4.18 1.38-5.64 4.23c-.37.72-1.11 1.17-1.91 1.17-1.56 0-2.58-1.63-1.9-3.03l6.9-14.3C9.95 2.82 10.9 2.2 12 2.2Zm0 5.4-3.05 6.45c1-.45 2.02-.68 3.05-.68s2.05.23 3.05.68L12 7.6Z"/>'],
    opencode: ['0 0 24 24', '<path fill-rule="evenodd" d="M4 2h16v20H4zM8 6v12h8V6z"/>'],
  };
  const ic = (name, cls = '') => `<svg class="f-ic ${cls}" viewBox="0 0 24 24">${ICONS[name]}</svg>`;
  const br = (name) => `<svg class="f-br f-br-${name}" viewBox="${BRANDS[name][0]}">${BRANDS[name][1]}</svg>`;

  const head = (name, side = '', lead = '<i class="f-dot"></i>') => `<div class="f-head">${lead}<b>${name}</b>${side ? `<span>${side}</span>` : ''}</div>`;
  const main = (html, cls = '') => `<div class="f-main ${cls}">${html}</div>`;
  const you = (text) => `<div class="f-you f-r">${text}</div>`;
  const say = (text, cls = '') => `<p class="f-say f-r ${cls}">${text}</p>`;
  const rows = (...list) => `<div class="f-rows">${list.join('')}</div>`;
  // m: the mark; who: a name; b, x: a title and what is under it; end: what stands at the right.
  const row = ({ m, who, b, x, end, ok = '', load, cls = '' }) => `<div class="f-row f-r ${cls}">${m ? `<span class="f-m">${m}</span>` : ''}${who ? `<span class="f-who">${who}</span>` : ''}<span class="f-t">${b ? `<b>${b}</b>` : ''}${x ? (b ? `<small>${x}</small>` : x) : ''}</span>${end ? `<span class="f-end ${ok}">${end}</span>` : ''}${load ? `<i class="f-load f-fill" style="width:${load}%"></i>` : ''}</div>`;
  const busy = '<i class="f-dot"></i>';
  const ok = ic('check', 'f-ok');
  const lateOk = `<i class="f-m f-late">${ok}</i>`;
  const gauge = (n, tone = '') => `<div class="f-gauge"><i class="f-fill ${tone}" style="width:${n}%"></i></div>`;
  const btn = (label, on) => `<span class="f-btn${on ? ' f-main-btn' : ''}">${label}</span>`;
  const bar = (text, ai = 'claude', model = 'Claude Code') => `<div class="f-bar"><div class="f-field">${text || t('Message Ava…', 'Message à Ava…')}</div><div class="f-tools">${ic('plus')}${br(ai)}<span>${model}</span><i class="f-send">${ic('arrow-up')}</i></div></div>`;
  const glass = (html) => `<div class="f-glass"><div class="f-in">${html}</div></div>`;
  const cup = () => `<img src="${here}../story/cup.webp" width="800" height="800" alt="" decoding="async">`;
  const shop = () => `<div class="f-shot"><b>Atelier Nore</b>${cup()}</div><div class="f-buy"><p><span>${t('Cobalt cup', 'Tasse cobalt')}</span><span>${t('€38', '38\u00a0€')}</span></p><p><span>${t('Delivery', 'Livraison')}</span><span>${t('€5', '5\u00a0€')}</span></p><div class="f-pay">${t('Pay €43', 'Payer 43\u00a0€')}</div></div>`;

  const TEAM = () => [
    ['Milo', t('The payment', 'Le paiement'), 'openai', 72],
    ['Iris', t('The page', 'La page'), 'claude', 58],
    ['Nora', t('The receipt', 'Le reçu'), 'antigravity', 44],
    ['Hugo', t('The tests', 'Les tests'), 'claude', 30],
    ['Lina', t('The photos', 'Les photos'), 'claude', 81],
    ['Sami', t('The delivery', 'La livraison'), 'openai', 36],
    ['Zoé', t('The English version', 'La version anglaise'), 'opencode', 64],
    ['Noé', t('The stock', 'Le stock'), 'claude', 22],
  ];
  const team = (n = 4) => rows(...TEAM().slice(0, n).map(([who, x, ai, load]) => row({ m: busy, who, x, end: br(ai), load })));
  const wish = () => you(t('Let my customers pay in one tap, and email them the receipt.', 'Permets à mes clients de payer en un geste, et envoie-leur le reçu par mail.'));

  /* ── 2. the ten of the home page ─────────────────────────────── */

  const SCENES = {
    'several-at-once': {
      a: () => head('Ava', 'Atelier Nore') + main(say(t('On it. Eight of us.', 'C’est parti. On s’y met à huit.')) + team(8), 'f-many'),
    },
    memory: {
      a: () => head(t('Memory', 'Mémoire'), 'Atelier Nore', '') + main(rows(
        ...[
          [t('Prices always include tax.', 'Les prix sont toujours taxes comprises.'), t('You, in March', 'Toi, en mars')],
          [t('We deliver in Europe, for €5.', 'On livre en Europe, pour 5\u00a0€.'), t('Your answer to Nora', 'Ta réponse à Nora')],
          [t('We write the way we speak.', 'On écrit comme on parle.'), t('Iris, from your corrections', 'Iris, d’après tes corrections')],
          [t('The original photos are never touched.', 'On ne touche jamais aux photos d’origine.'), t('Lina, after a mistake', 'Lina, après une erreur')],
          [t('The payment is tried on a phone first.', 'Le paiement s’essaie d’abord sur un téléphone.'), 'Milo'],
        ].map(([b, x]) => row({ b, x, cls: 'f-tall' }))), 'f-tight'),
    },
    tested: {
      a: () => head(t('The tests', 'Les tests'), 'Atelier Nore', '') + main(rows(
        row({ m: ok, who: 'Milo', x: t('The payment', 'Le paiement'), end: t('24 passed', '24 réussis') }),
        row({ m: ok, who: 'Iris', x: t('The page', 'La page'), end: t('11 passed', '11 réussis') }),
        row({ m: ic('x', 'f-bad'), who: 'Nora', x: t('The receipt', 'Le reçu'), end: t('1 failed', '1 échec'), ok: 'f-bad' }))
        + `<div class="f-card f-r">${ic('undo-2')}<span class="f-t"><b>${t('The total forgets the delivery.', 'Le total oublie la livraison.')}</b><small>${t('Undone, and back to Nora', 'Annulé, et ça repart chez Nora')}</small></span></div>`
        + `<div class="f-rows f-late">${row({ m: ok, who: 'Nora', x: t('The receipt, mended', 'Le reçu, corrigé'), end: t('9 passed', '9 réussis'), ok: 'f-ok' })}</div>`, 'f-tests'),
    },
    'needs-you': {
      a: () => head(t('Needs you', 'Besoin de toi'), '3', ic('bell')) + main([
        ['Atelier Nore', t('Do you ship outside Europe?', 'Tu livres en dehors de l’Europe\u00a0?'), [btn(t('Answer', 'Répondre'), 1)]],
        [t('The blog', 'Le blog'), t('Send a test email?', 'Envoyer un mail d’essai\u00a0?'), [btn(t('Refuse', 'Refuser')), btn(t('Allow', 'Autoriser'), 1)]],
        [t('Bookings', 'Réservations'), t('The new calendar is ready.', 'Le nouveau calendrier est prêt.'), [btn(t('See it', 'Voir'), 1)]],
      ].map(([x, b, ends]) => `<div class="f-card f-ask f-r"><span class="f-t"><small>${x}</small><b>${b}</b></span><span class="f-ends">${ends.join('')}</span></div>`).join('') + `<p class="f-soft f-r">${t('Nothing else stops meanwhile.', 'Rien d’autre ne s’arrête en attendant.')}</p>`),
    },
    'night-shift': {
      a: () => head(t('Morning report', 'Rapport du matin'), t('7:00 am', '7:00'), ic('moon')) + main(
        `<p class="f-big f-r">${t('Three things ready. One waits for you.', 'Trois choses prêtes. Une t’attend.')}</p>` + rows(
          row({ m: ok, x: t('Pay in one tap', 'Payer en un geste'), end: t('11:40 pm', '23:40') }),
          row({ m: ok, x: t('The receipt by email', 'Le reçu par mail'), end: t('2:15 am', '2:15') }),
          row({ m: ok, x: t('The page on a phone', 'La page sur téléphone'), end: t('4:52 am', '4:52') }),
          row({ m: '<i class="f-dot f-dot-warm"></i>', b: t('Do you ship outside Europe?', 'Tu livres en dehors de l’Europe\u00a0?'), end: t('Waits for you', 'T’attend'), ok: 'f-warm' }))
        + `<div class="f-budget f-r"><p><span>${t('Your budget for the night', 'Ton budget pour la nuit')}</span><span>${t('12% of your week, out of 20', '12\u00a0% de ta semaine, sur 20')}</span></p>${gauge(60, 'f-is-go')}</div>`),
    },
    phone: {
      a: () => head('Ava', 'Atelier Nore') + main(wish() + say(t('On it. Four of us.', 'C’est parti. On s’y met à quatre.')) + team(4)),
      p: () => glass(`<div class="f-p-head"><b>Ava</b><span>${t('Waiting for your answer', 'Attend ta réponse')}</span></div><div class="f-p-ask f-r"><small>${t('Ava asks you a question', 'Ava te pose une question')}</small><b>${t('Do you ship outside Europe?', 'Tu livres en dehors de l’Europe\u00a0?')}</b>`
        + `<span class="f-opt f-pick"><i></i><span>${t('Europe only', 'En Europe')}<small>${t('€5 for everyone', '5\u00a0€ pour tous')}</small></span></span><span class="f-opt"><i></i><span>${t('Worldwide', 'Partout')}<small>${t('€15 further away', '15\u00a0€ plus loin')}</small></span></span>${btn(t('Send', 'Envoyer'), 1)}</div>`),
    },
    'your-computers': {
      b: () => head(t('The office computer', 'L’ordinateur du bureau'), t('5 at work', '5 au travail'), ic('monitor')) + main(team(5), 'f-tight'),
      f: () => head(t('Laptop', 'Portable'), '', ic('laptop')) + main(`<p class="f-soft f-r">${t('Connected to the office', 'Relié au bureau')}</p>` + you(t('Make the button bigger.', 'Agrandis le bouton.')) + say(t('Iris is on it, over there.', 'Iris s’en occupe, là-bas.'))),
    },
    'several-accounts': {
      a: () => head(t('Your accounts', 'Tes comptes'), t('This week', 'Cette semaine'), '') + main([
        ['claude', 'Claude Code', t('Personal', 'Personnel'), 88, 'f-is-warm', t('88% used', '88\u00a0% utilisés')],
        ['claude', 'Claude Code', t('Workshop', 'Atelier'), 21, 'f-is-go', t('21% used', '21\u00a0% utilisés'), 1],
        ['openai', 'Codex', t('Workshop', 'Atelier'), 43, '', t('43% used', '43\u00a0% utilisés')],
        ['opencode', 'OpenCode', t('Personal', 'Personnel'), 9, '', t('9% used', '9\u00a0% utilisés')],
      ].map(([ai, b, x, n, tone, left, next]) => `<div class="f-account f-r"><p>${br(ai)}<b>${b}</b><span>${x}</span><span>${left}</span></p>${gauge(n, tone)}${next ? `<small class="f-ok f-late">${t('The next piece of work starts here', 'Le prochain travail démarre ici')}</small>` : ''}</div>`).join(''), 'f-accounts'),
    },
    'see-it': {
      a: () => head('Ava', 'Atelier Nore') + `<div class="f-split">${main(you(t('Show me the payment page.', 'Montre-moi la page de paiement.')) + say(t('Here it is. One tap, and it’s paid.', 'La voilà. Un geste, et c’est payé.')) + you(t('A bit more air around the cup.', 'Un peu plus d’air autour de la tasse.')) + say(t('Done.', 'C’est fait.')))}<div class="f-show f-r">${shop()}</div></div>`,
    },
    'bigger-machine': {
      b: () => head(t('Rented machine', 'Machine louée'), t('Europe', 'Europe'), ic('server')) + main(`<p class="f-big f-r">${t('240 photos to retouch', '240 photos à retoucher')}</p><div class="f-budget f-r">${gauge(78, 'f-is-blue')}<p><span>${t('187 done', '187 faites')}</span><span>${t('32 cores', '32 cœurs')}</span></p></div>` + rows(
        row({ x: t('7.1 credits a minute', '7,1\u00a0crédits la minute'), end: t('for 2 min 10 s', 'depuis 2\u00a0min\u00a010\u00a0s') }))),
      f: () => head(t('Your computer', 'Ton ordinateur'), '', ic('laptop')) + main(say(t('The photos are being done elsewhere. You can carry on here.', 'Les photos se font ailleurs. Tu peux continuer ici.')) + bar()),
    },
  };

  // A stage: it builds itself the first time it is shown.
  function stage(el) {
    const obj = document.createElement('div');
    obj.className = 'f-obj';
    el.append(obj);
    const bodies = {};
    for (const k of ['a', 'b', 'f', 'p']) {
      bodies[k] = document.createElement('div');
      bodies[k].className = `f-body f-${k}`;
      obj.append(bodies[k]);
    }
    let shown = null;
    let timer = 0;
    let wait = 0;
    function write(id, fresh) {
      const s = SCENES[id];
      for (const k in bodies) {
        const box = bodies[k];
        if (s[k]) {
          box.innerHTML = k === 'p' ? s[k]() : `<div class="f-in">${s[k]()}</div>`;
          const layer = box.querySelector('.f-in');
          if (fresh) {
            layer.querySelectorAll('.f-r').forEach((r, n) => r.style.setProperty('--n', n));
            layer.classList.add('is-new');
          }
        }
        box.classList.toggle('is-up', !!s[k]);
      }
      obj.dataset.lay = Object.keys(bodies).filter((k) => s[k]).join(' ');
    }
    return {
      el,
      // lag: while the page scrolls, the object waits for the reading to settle.
      show(id, instant, lag = 0) {
        clearTimeout(wait);
        if (id === shown || !SCENES[id]) return;
        if (lag && !instant) {
          wait = setTimeout(() => this.show(id), lag);
          return;
        }
        const first = shown === null;
        shown = id;
        clearTimeout(timer);
        if (instant || quiet.matches) {
          obj.classList.add('f-now');
          write(id, false);
          return;
        }
        obj.classList.remove('f-now');
        // What was there leaves before what comes arrives.
        for (const k in bodies) {
          if (!SCENES[id][k]) bodies[k].classList.remove('is-up');
          else bodies[k].querySelector('.f-in')?.classList.add('is-out');
        }
        timer = setTimeout(() => write(id, true), first ? 0 : 130);
      },
      again() {
        if (!shown) return;
        clearTimeout(timer);
        write(shown, false);
      },
    };
  }

  /* ── 3. the index ────────────────────────────────────────────── */

  // follow: the page's own scroll also moves the light, line after line.
  function index(box, { follow = false, open = true } = {}) {
    const wide = matchMedia('(min-width: 1024px)');
    const lines = [...box.querySelectorAll('.f-line')];
    const side = box.querySelector('.f-side');
    const caption = box.querySelector('.f-caption');
    const show = stage(box.querySelector('.f-stage'));
    const name = (li) => li.querySelector('.f-name');
    let lit = null;

    function light(li, instant, lag) {
      if (li === lit) return;
      lit?.classList.remove('is-lit');
      lit = li;
      if (!li) return;
      li.classList.add('is-lit');
      show.show(li.dataset.f, instant, lag);
      if (!caption) return;
      caption.classList.remove('is-new');
      caption.replaceChildren(...[...li.querySelectorAll('.f-says, .f-limit')].map((p) => p.cloneNode(true)));
      if (!instant) {
        void caption.offsetWidth;
        caption.classList.add('is-new');
      }
    }

    // One line open at a time; the one touched stays under the finger.
    function unfold(li, instant) {
      const was = box.querySelector('.is-open');
      const top = li && li.getBoundingClientRect().top;
      if (was) {
        was.classList.remove('is-open', 'is-new');
        name(was).setAttribute('aria-expanded', 'false');
      }
      if (!li || li === was) {
        side.prepend(show.el);
        return;
      }
      li.classList.add('is-open');
      if (!instant) li.classList.add('is-new');
      name(li).setAttribute('aria-expanded', 'true');
      li.append(show.el);
      light(li, instant);
      if (instant) return;
      const moved = li.getBoundingClientRect().top - top;
      if (moved) scrollBy({ top: moved, behavior: 'instant' });
      const r = li.getBoundingClientRect();
      const above = parseFloat(getComputedStyle(li).scrollMarginTop) || 0;
      const over = Math.min(r.bottom - innerHeight, r.top - above);
      if (over > 0) scrollBy({ top: over, behavior: quiet.matches ? 'instant' : 'smooth' });
    }

    function shape() {
      const start = lit || lines[0];
      for (const li of lines) {
        const a = name(li);
        li.classList.remove('is-open', 'is-new');
        if (wide.matches) {
          a.removeAttribute('role');
          a.removeAttribute('aria-expanded');
        } else {
          a.setAttribute('role', 'button');
          a.setAttribute('aria-expanded', 'false');
        }
      }
      if (wide.matches) {
        side.prepend(show.el);
        light(start, true);
      } else if (open || lit) {
        lit?.classList.remove('is-lit');
        lit = null;
        unfold(start, true);
      }
    }

    // The mouse crosses lines on its way to another: the light waits a moment
    // before it follows, and longer when the hand is heading for the object.
    let aim = 0;
    let x = 0;
    let moved = false;
    let touch = false;
    box.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !wide.matches) return;
      const rightward = e.clientX - x > 3;
      x = e.clientX;
      moved = true;
      const li = e.target.closest('.f-line');
      if (!li || li === lit) {
        if (!li || li === lit) clearTimeout(aim);
        return;
      }
      clearTimeout(aim);
      aim = setTimeout(() => light(li), rightward ? 160 : 45);
    });
    box.addEventListener('pointerleave', () => clearTimeout(aim));
    box.addEventListener('pointerdown', (e) => { touch = e.pointerType !== 'mouse'; }, true);
    box.addEventListener('focusin', (e) => {
      const li = e.target.closest('.f-line');
      if (li && wide.matches && !touch && e.target.matches(':focus-visible')) light(li);
    });
    box.addEventListener('click', (e) => {
      const a = e.target.closest('.f-name');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const li = a.closest('.f-line');
      if (!wide.matches) {
        e.preventDefault();
        unfold(li);
      } else if (touch && li !== lit) {
        e.preventDefault();
        light(li);
      }
    });
    // Announced as a button, so the space bar presses it too.
    box.addEventListener('keydown', (e) => {
      if (e.key !== ' ' || wide.matches || !e.target.matches('.f-name')) return;
      e.preventDefault();
      unfold(e.target.closest('.f-line'));
    });

    if (follow) follow({ lines, wide, light, unfold, lit: () => lit, moved: (v) => (v === undefined ? moved : (moved = v)) });

    shape();
    wide.addEventListener('change', shape);
    window.HangarLang?.on(() => {
      show.again();
      const li = lit;
      lit = null;
      if (li) light(li, true);
    });
    return { lines, light, unfold, wide, lit: () => lit };
  }

  window.HangarFeatures = { index, SCENES, t, kit: { ic, br, head, main, you, say, rows, row, busy, ok, lateOk, gauge, btn, bar, glass, cup, shop, team, wish } };

  // On the home page: built in a quiet moment after the page has loaded, and
  // in any case before the visitor arrives.
  const box = document.querySelector('.f-home');
  if (!box) return;
  let built = false;
  const build = () => { if (!built) { built = true; near.disconnect(); index(box); } };
  const near = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) build(); }, { rootMargin: '100% 0px' });
  near.observe(box);
  const calm = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
  const loaded = () => calm(build, { timeout: 4000 });
  if (document.readyState === 'complete') loaded();
  else addEventListener('load', loaded, { once: true });
})();
