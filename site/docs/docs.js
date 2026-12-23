/* ═══════════════════════════════════════════════════════════════
   HangarAI site: the documentation

   The page reads without it. It adds:
     1. a copy button on each block of code, and on the page as Markdown
     2. the switch between the page and the Markdown an agent gets,
        kept from page to page
     3. the list of pages, opened from the bar under the header on a phone
     4. the section on screen, marked in the table of contents
     5. the search: one file a language, fetched the first time it opens,
        and read here. Nothing typed leaves the page.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var docs = body.dataset.docs;
  var $ = function (selector, all) {
    return all ? Array.prototype.slice.call(document.querySelectorAll(selector)) : document.querySelector(selector);
  };
  function fr() { return root.dataset.lang === 'fr'; }
  function say(en, french) { return fr() ? french : en; }

  /* ── 1. copy ─────────────────────────────────────────────────── */

  var COPY = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="5.75" y="5.75" width="7.5" height="7.5" rx="1.5"/><path d="M10.25 5.5V4.25a1.5 1.5 0 0 0-1.5-1.5h-4.5a1.5 1.5 0 0 0-1.5 1.5v4.5a1.5 1.5 0 0 0 1.5 1.5H5.5"/></svg>';
  var DONE = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg>';

  function labels() {
    $('.d-copy', true).forEach(function (button) {
      button.setAttribute('aria-label', button.classList.contains('is-done') ? say('Copied', 'Copié') : say('Copy this code', 'Copier ce code'));
    });
  }
  $('.d-body .d-code', true).forEach(function (block) {
    var pre = block.querySelector('pre');
    // What scrolls takes the keyboard too.
    if (pre.scrollWidth > pre.clientWidth) pre.tabIndex = 0;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'd-copy';
    button.innerHTML = COPY;
    button.addEventListener('click', function () {
      navigator.clipboard.writeText(pre.textContent + '\n').then(function () {
        button.innerHTML = DONE;
        button.classList.add('is-done');
        labels();
        setTimeout(function () {
          button.innerHTML = COPY;
          button.classList.remove('is-done');
          labels();
        }, 1600);
      });
    });
    block.appendChild(button);
  });
  labels();
  if (window.HangarLang) window.HangarLang.on(labels);

  // The page as Markdown, in the language on screen.
  function mdFile() { return docs + (fr() ? 'fr/' : '') + body.dataset.md; }
  var texts = {};
  function markdown() {
    var file = mdFile();
    texts[file] = texts[file] || fetch(file).then(function (answer) {
      if (!answer.ok) throw new Error(String(answer.status));
      return answer.text();
    }).catch(function (error) {
      delete texts[file];
      throw error;
    });
    return texts[file];
  }
  function mdAddress() { return 'https://hangarai.dev/docs/' + (fr() ? 'fr/' : '') + body.dataset.md; }
  function copied(button, text, refused) {
    var idle = button.querySelector('[data-idle]');
    var done = button.querySelector('[data-done]');
    // Safari wants the clipboard asked for in the click itself.
    var wrote = window.ClipboardItem
      ? navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then(function (t) { return new Blob([t], { type: 'text/plain' }); }) })])
      : text.then(function (t) { return navigator.clipboard.writeText(t); });
    wrote.then(function () {
      // The button keeps its width: nothing beside it moves.
      button.style.minWidth = button.offsetWidth + 'px';
      idle.hidden = true;
      done.hidden = false;
      setTimeout(function () { idle.hidden = false; done.hidden = true; button.style.minWidth = ''; }, 1800);
    }, refused);
  }
  // Refused: the page itself, to copy by hand.
  function toFile() { location.href = mdFile(); }
  $('[data-copy-page]').addEventListener('click', function () { copied(this, markdown(), toFile); });
  $('[data-copy]', true).forEach(function (button) {
    button.addEventListener('click', function () {
      var what = button.dataset.copy;
      if (what === 'page') return copied(button, markdown(), toFile);
      var prompt = $('#docs-prompt [data-l="' + (fr() ? 'fr' : 'en') + '"]');
      copied(button, Promise.resolve(what === 'address' ? mdAddress() : prompt.textContent.replace(/…$/, ' ')), function () {});
    });
  });

  /* ── 2. reading, or what an agent gets ───────────────────────── */

  var modes = $('[data-mode]', true);
  var code = $('#docs-md');
  // Each heading of the page, and its line in the Markdown, in the same order.
  var titles = $('.d-body h2[id], .d-body h3[id], .d-body h4[id]', true);
  var lines = [];
  var current; // The heading of the section on screen
  var watch;
  function llm() { return root.dataset.as === 'llm'; }
  function place(heading) { return llm() ? lines[titles.indexOf(heading)] : heading; }
  function span(kind, text) {
    var s = document.createElement('span');
    s.className = kind;
    s.textContent = text;
    return s;
  }
  function write(text) {
    var all = document.createDocumentFragment();
    var fence = false;
    lines = [];
    text.split('\n').forEach(function (row, i, rows) {
      var end = i < rows.length - 1 ? '\n' : '';
      if (/^```/.test(row)) { fence = !fence; all.appendChild(span('m', row + end)); return; }
      if (fence) { all.appendChild(span('p', row + end)); return; }
      if (/^#+ /.test(row)) {
        var title = span('h', row);
        if (/^##/.test(row)) lines.push(title);
        all.appendChild(title);
        all.appendChild(document.createTextNode(end));
        return;
      }
      if (/^\|( --- \|)+$/.test(row)) { all.appendChild(span('m', row + end)); return; }
      // Where a link leads is there, a step back.
      row.split(/(\]\([^)\s]+\))/).forEach(function (part, n) {
        all.appendChild(n % 2 ? span('m', part) : document.createTextNode(part));
      });
      all.appendChild(document.createTextNode(end));
    });
    code.textContent = '';
    code.appendChild(all);
    if (watch) lines.forEach(watch);
  }
  var shown = '';
  function show() {
    modes.forEach(function (button) { button.setAttribute('aria-pressed', String((button.dataset.mode === 'llm') === llm())); });
    if (!llm()) return Promise.resolve();
    var file = mdFile();
    $('#docs-md-at').textContent = mdAddress();
    $('#docs-md-at').href = file;
    if (shown === file) return Promise.resolve();
    return markdown().then(function (text) {
      if (file !== mdFile()) return;
      write(text);
      shown = file;
    }, function () {
      code.textContent = say('This page could not load. Try again, or open its address.', 'Cette page n’a pas pu se charger. Réessaie, ou ouvre son adresse.');
    });
  }
  function goTo(hash) {
    var heading = titles.filter(function (h) { return '#' + h.id === decodeURIComponent(hash); })[0];
    if (heading && place(heading)) place(heading).scrollIntoView();
  }
  modes.forEach(function (button) {
    button.addEventListener('click', function () {
      if (button.dataset.mode === 'llm') root.dataset.as = 'llm';
      else delete root.dataset.as;
      try { localStorage.setItem('hangar.docs', button.dataset.mode); } catch (e) {}
      // The same section stays in front of the reader.
      var section = window.scrollY > 200 && current;
      show().then(function () { if (section && place(section)) place(section).scrollIntoView(); });
    });
  });
  // In the Markdown, a link to a section leads to its line.
  $('.d-toc a, .d-here a', true).forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!llm()) return;
      e.preventDefault();
      history.replaceState(null, '', a.hash);
      goTo(a.hash);
    });
  });
  if (window.HangarLang) window.HangarLang.on(show);
  show().then(function () { if (llm() && location.hash) goTo(location.hash); });

  /* ── 3. the pages, on a phone ────────────────────────────────── */

  var nav = $('#docs-nav');
  var menu = $('#docs-menu');
  function pages(open) {
    if (open) root.style.setProperty('--sub-top', Math.max(0, Math.round(menu.parentNode.getBoundingClientRect().top)) + 'px');
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    root.classList.toggle('d-nav-open', open);
  }
  menu.addEventListener('click', function (e) {
    e.preventDefault();
    pages(menu.getAttribute('aria-expanded') !== 'true');
  });
  menu.addEventListener('keydown', function (e) {
    if (e.key === ' ') { e.preventDefault(); menu.click(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { pages(false); menu.focus(); }
  });
  window.matchMedia('(min-width: 900px)').addEventListener('change', function () { pages(false); });
  // The page's own line in a long list is in sight.
  var here = nav.querySelector('[aria-current="page"]');
  if (here && here.offsetTop > nav.clientHeight - 80) nav.scrollTop = here.offsetTop - nav.clientHeight / 2;

  /* ── 4. where you are ────────────────────────────────────────── */

  var marks = {};
  $('.d-toc a', true).forEach(function (a) { marks[a.hash.slice(1)] = a; });
  var heads = $('.d-body h2[id], .d-body h3[id]', true).filter(function (h) { return marks[h.id]; });
  if (heads.length && 'IntersectionObserver' in window) {
    var mark = function () {
      var found = null;
      for (var i = 0; i < heads.length; i++) {
        var at = place(heads[i]);
        if (!at || at.getBoundingClientRect().top > 140) break;
        found = heads[i];
      }
      if (found === current) return;
      if (current) marks[current.id].removeAttribute('aria-current');
      if (found) marks[found.id].setAttribute('aria-current', 'true');
      current = found;
    };
    var seen = new IntersectionObserver(mark, { rootMargin: '0px 0px -60% 0px', threshold: [0, 1] });
    watch = function (h) { seen.observe(h); };
    heads.forEach(watch);
    lines.forEach(watch);
    window.addEventListener('scrollend', mark);
  }

  /* ── 5. the search ───────────────────────────────────────────── */

  var dialog = $('#docs-search');
  var input = $('#docs-q');
  var list = $('#docs-hits');
  var none = $('#docs-none');
  var indexes = {};
  var chosen = -1;

  function fold(text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function load() {
    var lang = fr() ? 'fr' : 'en';
    indexes[lang] = indexes[lang] || fetch(docs + 'search.' + lang + '.json').then(function (answer) {
      if (!answer.ok) throw new Error(String(answer.status));
      return answer.json();
    }).then(function (rows) {
      return rows.map(function (row) {
        return { page: row[0], head: row[1], url: row[2], text: row[3], p: fold(row[0]), h: fold(row[1]), t: fold(row[3]) };
      });
    }).catch(function (error) {
      delete indexes[lang];
      throw error;
    });
    return indexes[lang];
  }
  function score(row, words) {
    var total = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var name = row.h || row.p;
      var s = 0;
      if (name === w) s = 120;
      else if (name.indexOf(w) === 0) s = 70;
      else if (new RegExp('[^a-z0-9]' + w.replace(/[^\w]/g, '\\$&')).test(name)) s = 55;
      else if (name.indexOf(w) > 0) s = 40;
      else if (row.t.indexOf(w) >= 0) s = 10;
      else if (row.p.indexOf(w) >= 0) s = 6;
      if (!s) return 0;
      total += s;
    }
    return total + (row.h ? 0 : 8);
  }
  function marked(parent, text, words) {
    var folded = fold(text);
    // An accent folded away would shift the marks: then there are none.
    if (folded.length !== text.length) { parent.appendChild(document.createTextNode(text)); return; }
    var at = 0;
    while (at < text.length) {
      var next = -1;
      var length = 0;
      words.forEach(function (w) {
        var i = folded.indexOf(w, at);
        if (i >= 0 && (next < 0 || i < next)) { next = i; length = w.length; }
      });
      if (next < 0) break;
      parent.appendChild(document.createTextNode(text.slice(at, next)));
      var m = document.createElement('mark');
      m.textContent = text.slice(next, next + length);
      parent.appendChild(m);
      at = next + length;
    }
    parent.appendChild(document.createTextNode(text.slice(at)));
  }
  function choose(i) {
    var items = list.children;
    if (items[chosen]) items[chosen].setAttribute('aria-selected', 'false');
    chosen = items.length ? (i + items.length) % items.length : -1;
    if (items[chosen]) {
      items[chosen].setAttribute('aria-selected', 'true');
      items[chosen].scrollIntoView({ block: 'nearest' });
      input.setAttribute('aria-activedescendant', items[chosen].id);
    } else input.removeAttribute('aria-activedescendant');
  }
  var turn = 0;
  function search() {
    var words = fold(input.value).split(/\s+/).filter(Boolean);
    var mine = ++turn;
    if (!words.length) {
      list.textContent = '';
      none.textContent = '';
      input.setAttribute('aria-expanded', 'false');
      choose(-1);
      return;
    }
    load().then(function (rows) {
      if (mine !== turn) return;
      var hits = rows.map(function (row, i) { return { row: row, i: i, s: score(row, words) }; })
        .filter(function (hit) { return hit.s; })
        .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
        .slice(0, 12);
      list.textContent = '';
      hits.forEach(function (hit, i) {
        var li = document.createElement('li');
        li.id = 'hit-' + i;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        var a = document.createElement('a');
        a.href = docs + hit.row.url;
        a.tabIndex = -1;
        var b = document.createElement('b');
        marked(b, hit.row.head || hit.row.page, words);
        if (hit.row.head) {
          var where = document.createElement('i');
          where.textContent = '  ' + hit.row.page;
          b.appendChild(where);
        }
        a.appendChild(b);
        var from = Math.max(0, hit.row.t.indexOf(words[0]) - 40);
        var line = document.createElement('span');
        marked(line, (from ? '…' : '') + hit.row.text.slice(from, from + 160), words);
        a.appendChild(line);
        li.appendChild(a);
        li.addEventListener('pointermove', function () { if (chosen !== i) choose(i); });
        list.appendChild(li);
      });
      input.setAttribute('aria-expanded', String(hits.length > 0));
      none.textContent = hits.length ? '' : say('Nothing found. Try a method’s name, such as createView.', 'Rien trouvé. Essaie le nom d’une méthode, comme createView.');
      choose(0);
    }, function () {
      if (mine === turn) none.textContent = say('The search could not load. Reload the page.', 'La recherche n’a pas pu se charger. Recharge la page.');
    });
  }
  function open() {
    if (dialog.open) return;
    pages(false);
    dialog.showModal();
    input.select();
    load().catch(function () {});
    if (input.value) search();
  }
  $('[data-search]', true).forEach(function (button) { button.addEventListener('click', open); });
  dialog.querySelector('[data-close]').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog || e.target.closest('a')) dialog.close();
  });
  input.addEventListener('input', search);
  input.addEventListener('keydown', function (e) {
    // A search field takes the first Escape to empty itself.
    if (e.key === 'Escape') { e.preventDefault(); dialog.close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); choose(chosen + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); choose(chosen - 1); }
    else if (e.key === 'Enter' && list.children[chosen]) { e.preventDefault(); list.children[chosen].querySelector('a').click(); }
  });
  document.addEventListener('keydown', function (e) {
    var typing = /^(input|textarea|select)$/i.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey)) {
      e.preventDefault();
      open();
    }
  });
})();
