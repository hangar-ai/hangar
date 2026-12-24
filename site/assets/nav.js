/* ═══════════════════════════════════════════════════════════════
   HangarAI site: the header, on every page

   The header is written in each page (the same markup everywhere, from
   the home page's by scripts/site-assemble.mjs); this wires it. Without
   it the links work, and the menu button leads to the footer's map.

     1. the bar: clear over the home page's story, on its own ground
        as it leaves; past the first screen, on a phone, the trial comes in
        beside the menu
     2. the language: the focus stays on the switch
     3. the sheet: the rest of the header, on a phone or a tablet
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var root = document.documentElement;
  var bar = document.getElementById('bar');
  if (!bar) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ── 1. the bar ──────────────────────────────────────────────── */

  var story = document.getElementById('story');
  var waiting = false;
  function place() {
    waiting = false;
    bar.classList.toggle('is-on', window.scrollY > window.innerHeight * 0.6);
    if (!story) return;
    // The story's picture holds still, then leaves by the top: the ground
    // comes in as it goes, before its words reach the header.
    var gone = 1 - story.getBoundingClientRect().bottom / window.innerHeight;
    bar.style.setProperty('--ground-in', Math.max(0, Math.min(1, gone * 6)).toFixed(3));
  }
  function soon() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(place);
  }
  // On a phone, Features steps aside by the width of the trial, which each language changes.
  var trial = bar.querySelector('.go--trial');
  function room() {
    if (trial) bar.style.setProperty('--trial', trial.offsetWidth + 'px');
  }
  room();
  place();
  window.addEventListener('scroll', soon, { passive: true });
  window.addEventListener('resize', function () { room(); soon(); });
  if (document.fonts) document.fonts.ready.then(room);
  if (window.HangarLang) window.HangarLang.on(room);

  /* ── 2. the language ─────────────────────────────────────────── */

  // The button pressed gives way to the other language's: the focus follows.
  var langs = bar.querySelectorAll('.bar__lang');
  Array.prototype.forEach.call(langs, function (button, i) {
    button.addEventListener('click', function () {
      setTimeout(function () { langs[1 - i].focus({ preventScroll: true }); }, 0);
    });
  });

  /* ── 3. the sheet ────────────────────────────────────────────── */

  var sheet = document.getElementById('sheet');
  var menu = bar.querySelector('.bar__menu');
  if (!sheet || !menu) return;
  var hideT = 0;
  var rest = document.querySelectorAll('main, .foot');

  function isOpen() { return menu.getAttribute('aria-expanded') === 'true'; }
  function setSheet(open, instant) {
    if (isOpen() === open) return;
    clearTimeout(hideT);
    menu.setAttribute('aria-expanded', String(open));
    root.classList.toggle('sheet-open', open);
    Array.prototype.forEach.call(rest, function (el) { el.inert = open; });
    if (open) {
      sheet.hidden = false;
      void sheet.offsetHeight;
      sheet.classList.add('is-open');
    } else {
      sheet.classList.remove('is-open');
      if (instant || reduced.matches) sheet.hidden = true;
      else hideT = setTimeout(function () { sheet.hidden = true; }, 220);
    }
  }
  menu.addEventListener('click', function (e) {
    e.preventDefault();
    setSheet(!isOpen());
  });
  // It is a link to the footer's map without script: Space works as on a button.
  menu.addEventListener('keydown', function (e) {
    if (e.key !== ' ') return;
    e.preventDefault();
    menu.click();
  });
  // Any link of the bar or of the sheet closes it, before the jump.
  [bar, sheet].forEach(function (el) {
    el.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (a && a !== menu) setSheet(false, true);
    }, true);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) {
      setSheet(false);
      menu.focus();
    }
  });
  var wide = window.matchMedia('(min-width: 900px)');
  function roomy() { if (wide.matches) setSheet(false, true); }
  if (wide.addEventListener) wide.addEventListener('change', roomy);
  else if (wide.addListener) wide.addListener(roomy);
})();
