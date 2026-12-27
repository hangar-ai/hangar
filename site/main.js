/* ═══════════════════════════════════════════════════════════════
   HangarAI site

   Small jobs around a static page; the page reads fine without them.

     1. links within the home page: a short dissolve, and a question
        linked to opens; the place one was reading, kept through a reload
        or a phone turned over
     2. the download for the system you are on, first and large
     3. the billing period of the offers (here and on pricing/)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  /* ── 1. links within the page ────────────────────────────────── */

  function openTarget() {
    var target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target && target.tagName === 'DETAILS') target.open = true;
  }
  window.addEventListener('hashchange', openTarget);
  openTarget();

  // Several screens of story lie between the header and what its links lead
  // to: rather than race through them, one picture gives way to the other.
  function dissolve(change) {
    if (!document.startViewTransition || reduced.matches) return change();
    document.startViewTransition(change);
  }
  if (document.getElementById('story')) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest('a[href^="#"]');
      var target = a && document.getElementById(a.getAttribute('href').slice(1));
      if (!target || !document.startViewTransition || reduced.matches) return;
      e.preventDefault();
      dissolve(function () { window.location.hash = a.getAttribute('href'); });
    });
  }

  // Where one was reading, by the line itself and not by a height: the page is
  // not as long on a phone turned over, nor while a reload draws it again.
  (function keepPlace() {
    var story = document.getElementById('story');
    if (!story) return;
    var marks = document.querySelectorAll('main > section:not(#story), #features li, .plan, .plat, .qa details, .foot');
    var width = window.innerWidth;
    var timer = 0;
    var held = null;

    function here() {
      if (story.getBoundingClientRect().bottom > window.innerHeight / 2) return null; // the story keeps its own
      var line = window.innerHeight * 0.4;
      var best = null;
      each(marks, function (el, i) {
        var top = el.getBoundingClientRect().top;
        if (top <= line && el.offsetWidth) best = { mark: i, top: Math.round(top), of: window.innerHeight };
      });
      return best;
    }
    function back(place) {
      var el = place && marks[place.mark];
      if (!el) return;
      var top = place.top > 0 ? place.top * window.innerHeight / place.of : Math.max(place.top, -el.offsetHeight);
      var off = el.getBoundingClientRect().top - top;
      if (Math.abs(off) > 2) window.scrollBy({ top: off, behavior: 'instant' });
    }
    function note() {
      if (window.innerWidth !== width) return;
      held = here();
      try { history.replaceState(Object.assign({}, history.state, { place: held }), ''); } catch (e) { /* refused when too often */ }
    }
    window.addEventListener('scroll', function () { clearTimeout(timer); timer = setTimeout(note, 160); }, { passive: true });
    window.addEventListener('resize', function () {
      if (window.innerWidth === width) return;
      var place = held;
      clearTimeout(timer);
      requestAnimationFrame(function () {
        back(place);
        requestAnimationFrame(function () { back(place); width = window.innerWidth; });
      });
    });

    var place = history.state && history.state.place;
    var how = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (!place || !how || (how.type !== 'reload' && how.type !== 'back_forward')) return;
    held = place;
    var moved = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (type) {
      window.addEventListener(type, function () { moved = true; }, { passive: true, once: true });
    });
    window.addEventListener('load', function () {
      [0, 120, 400].forEach(function (ms) { setTimeout(function () { if (!moved) back(place); }, ms); });
    });
  })();

  /* ── 2. the download for this system ─────────────────────────── */

  // A text in both languages, as the page writes its own (data-l).
  function both(el, en, fr) {
    el.textContent = '';
    [['en', en], ['fr', fr]].forEach(function (pair) {
      var span = document.createElement('span');
      span.dataset.l = pair[0];
      span.textContent = pair[1];
      el.appendChild(span);
    });
    return el;
  }

  (function platform() {
    var plats = document.querySelector('.plats');
    if (!plats) return;
    var ua = navigator.userAgent;
    var touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    var handheld = /Android|iPhone|iPad|iPod/.test(ua) || touchMac;
    var os = handheld ? null
      : /Mac OS X|Macintosh/.test(ua) ? 'macos'
      : /Windows/.test(ua) ? 'windows'
      : /Linux|X11|CrOS/.test(ua) ? 'linux'
      : null;

    // HangarAI installs on a computer: a phone sends itself the address.
    var send = document.getElementById('send');
    if (handheld && send && navigator.share) {
      send.hidden = false;
      send.addEventListener('click', function () {
        navigator.share({ title: 'HangarAI', url: 'https://hangarai.dev/#download' }).catch(function () { /* closed */ });
      });
    }

    var card = os && plats.querySelector('.plat[data-os="' + os + '"]');
    if (!card) return;
    plats.insertBefore(card, plats.firstChild);
    card.classList.add('is-you');
    var get = card.querySelector('.plat__get');
    get.classList.add('go--trial');
    var you = document.createElement('small');
    both(you, 'for this computer', 'pour cet ordinateur');
    card.querySelector('.plat__os').append(' ', you);

    // The Mac's file is a click away, on the releases page: its trial links
    // lead to the download, which says so.
    if (!/\.(exe|AppImage)$/.test(get.href)) return;

    // The trial's buttons fetch the file, and show what comes next.
    var status = document.createElement('p');
    status.className = 'plat__status';
    status.setAttribute('role', 'status');
    get.after(status);
    function started() {
      both(status, 'Your download starts. Open the file, then sign in: that is all.', 'Ton téléchargement démarre. Ouvre le fichier, puis connecte-toi : c’est tout.');
    }
    get.addEventListener('click', started);
    each(document.querySelectorAll('[data-trial]'), function (a) {
      a.href = get.href;
      a.addEventListener('click', function (e) {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        setTimeout(function () {
          dissolve(function () { document.getElementById('download').scrollIntoView({ behavior: 'instant', block: 'start' }); });
          started();
        }, 60);
      });
    });
  })();

  /* ── 3. the billing period ─────────────────────────────────────
     The monthly and yearly prices are both in the page; the switch
     shows one. Without script both stay, each with its own button. */

  each(document.querySelectorAll('.pricing'), function (box) {
    var buttons = box.querySelectorAll('[data-set-period]');
    each(buttons, function (button) {
      button.addEventListener('click', function () {
        box.dataset.period = button.dataset.setPeriod;
        each(buttons, function (b) { b.setAttribute('aria-pressed', String(b === button)); });
      });
    });
  });
})();
