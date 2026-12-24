// Runs in the page: what is on screen now, and what is wrong with it that a machine can tell.
(() => {
  const round = (v) => Math.round(v * 10) / 10;
  const label = (e) => { const p = []; for (let n = e; n && n !== document.body && p.length < 3; n = n.parentElement) p.unshift(n.id ? `#${n.id}` : n.tagName.toLowerCase() + (n.classList[0] ? `.${n.classList[0]}` : '')); return p.join(' '); };

  function seen() {
    const memo = new Map();
    const opacity = (e) => { if (!e || e === document) return 1; if (memo.has(e)) return memo.get(e); const o = +getComputedStyle(e).opacity * opacity(e.parentElement); memo.set(e, o); return o; };
    // Kept for the screen reader, not for the eye.
    const spoken = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); if (c.clipPath === 'inset(50%)' || (/absolute|fixed/.test(c.position) && /hidden|clip/.test(c.overflow) && n.offsetWidth <= 1)) return true; } return false; };
    const out = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      if (!n.data.trim()) continue;
      const e = n.parentElement;
      if (!e || /^(SCRIPT|STYLE|NOSCRIPT|TITLE|DESC)$/i.test(e.tagName)) continue;
      if (e.checkVisibility && !e.checkVisibility({ contentVisibilityAuto: true })) continue; // a closed question
      const s = getComputedStyle(e);
      if (s.visibility !== 'visible' || s.display === 'none') continue;
      const o = opacity(e); if (o < .02) continue;
      const g = document.createRange(); g.selectNodeContents(n);
      const rects = [...g.getClientRects()].filter((r) => r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight);
      if (!rects.length) continue;
      // What passes under a fixed bar is not read there.
      const bar = (r) => { const h = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2))); let f = h; while (f && f !== document.body && !/fixed|sticky/.test(getComputedStyle(f).position)) f = f.parentElement; return f && f !== document.body && !f.contains(e); };
      for (let i = rects.length; i--;) if (bar(rects[i])) rects.splice(i, 1);
      if (!rects.length) continue;
      if (rects[0].width <= 1.5 || spoken(e)) continue;
      let block = e; while (block.parentElement && /^inline/.test(getComputedStyle(block).display)) block = block.parentElement;
      out.push({ n, e, s, o, rects, block, quiet: !!e.closest('[aria-hidden="true"]'), t: n.data.trim().replace(/\s+/g, ' ').slice(0, 44) });
    }
    return out;
  }

  function look({ touch, noise = '#st-mess' }) {
    const W = document.documentElement.clientWidth, H = innerHeight, found = [], texts = seen();
    const say = (kind, what, where, extra = '') => found.push({ kind, what, where, extra });
    if (document.scrollingElement.scrollWidth > W + 1) say('sideways', `the page is ${document.scrollingElement.scrollWidth} wide`, `${W}`);
    for (const x of texts) {
      if (noise && x.e.closest(noise)) continue;
      if (x.o < .3) continue;
      const l = Math.min(...x.rects.map((r) => r.left)), r = Math.max(...x.rects.map((r) => r.right)), b = Math.max(...x.rects.map((q) => q.bottom)), t = Math.min(...x.rects.map((q) => q.top));
      if (l < -1 || r > W + 1) say(x.quiet ? 'object cut by the side' : 'text cut by the side', x.t, label(x.e), `${round(l)}…${round(r)} of ${W}`);
      let pinned = false;
      for (let p = x.e; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p); if (s.position === 'fixed') pinned = true;
        if (/hidden|clip/.test(s.overflowX + s.overflowY) && p !== document.documentElement) {
          const q = p.getBoundingClientRect(), over = Math.max(q.left - l, r - q.right, t < q.top && b > q.top ? q.top - t : 0, b > q.bottom && t < q.bottom ? b - q.bottom : 0);
          if (over > 2 && q.width > 2 && s.textOverflow !== 'ellipsis') { say(x.quiet ? 'cut inside an object' : 'text cut by its box', x.t, label(x.e), `${round(over)} px, by ${label(p)}`); break; }
          if (s.textOverflow === 'ellipsis' && p.scrollWidth > p.clientWidth + 1) say('shortened', x.t, label(x.e));
        }
      }
      if (pinned && !x.quiet && (b > H + 1 || t < -1)) say('text cut by the screen', x.t, label(x.e), `${round(t)}…${round(b)} of ${H}`);
    }
    // Words over words.
    const words = texts.filter((x) => !x.quiet && x.o > .15);
    for (let i = 0; i < words.length; i++) for (const y of texts) {
      const x = words[i]; if (x === y || y.o < .15 || x.block === y.block || x.block.contains(y.block) || y.block.contains(x.block)) continue;
      if (!y.quiet && words.indexOf(y) < i) continue;
      if (noise && y.e.closest(noise)) continue;
      let area = 0; for (const a of x.rects) for (const c of y.rects) { const w = Math.min(a.right, c.right) - Math.max(a.left, c.left), h = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) - Math.min(a.height, c.height) * .3; if (w > 2 && h > 2) area += w * h; }
      if (area > 12) say(y.quiet ? 'words over an object’s text' : 'words over words', `${x.t} / ${y.t}`, label(x.e), `${round(x.o)} and ${round(y.o)}`);
    }
    if (touch) for (const e of document.querySelectorAll('a[href], button, input, select, summary, [role="button"], [tabindex="0"]')) {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      if (!r.width || r.bottom < 22 || r.top > H - 22 || s.visibility !== 'visible' || s.pointerEvents === 'none' || (e.matches('p a, li a, dd a') && s.display === 'inline')) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, on = (x, y) => { const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h) || h.closest('label')?.control === e); };
      if (!on(cx, cy)) continue;
      const tall = r.height >= 43.5 || (on(cx, cy - 21) && on(cx, cy + 21)), wide = r.width >= 43.5 || (on(cx - 21, cy) && on(cx + 21, cy));
      if (!tall || !wide) say('small target', (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30), label(e), `${round(r.width)} × ${round(r.height)}`);
    }
    return found;
  }

  // What one must read, with its colour, so that the picture behind it can be weighed.
  const inks = () => seen().filter((x) => !x.quiet && x.o > .96).map((x) => { const c = x.s.color.match(/[\d.]+/g).map(Number); return { t: x.t, w: label(x.e), c: c.slice(0, 3), a: (c[3] ?? 1), big: parseFloat(x.s.fontSize) >= 24 || (parseFloat(x.s.fontSize) >= 18.6 && +x.s.fontWeight >= 700), rects: x.rects.map((r) => [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right), Math.min(innerHeight, r.bottom)]).filter((r) => r[2] - r[0] > 2 && r[3] - r[1] > 2) }; });

  // The same picture without its words (a sheet made by script: the site's policy allows no inline style).
  const naked = new CSSStyleSheet(); naked.replaceSync('*, *::before, *::after { transition: none !important } body * { color: transparent !important; text-shadow: none !important }');
  const bare = (on) => { document.adoptedStyleSheets = on ? [...document.adoptedStyleSheets, naked] : document.adoptedStyleSheets.filter((x) => x !== naked); };

  // Has the picture come to rest?
  const pose = () => { let h = 0; const add = (v) => { h = (h * 31 + Math.round(v * 20)) | 0; }; const all = document.body.querySelectorAll('*'), step = Math.max(1, Math.floor(all.length / 500)); for (let i = 0; i < all.length; i += step) { const r = all[i].getBoundingClientRect(); add(r.left); add(r.top); add(r.width); add(+getComputedStyle(all[i]).opacity * 10); } return h; };
  const rest = async (most = 2600) => { const t0 = performance.now(); let a = pose(), same = 0; while (performance.now() - t0 < most) { await new Promise((r) => setTimeout(r, 70)); const b = pose(); same = a === b ? same + 1 : 0; a = b; if (same >= 2) return Math.round(performance.now() - t0); } return -1; };
  window.__look = { look, inks, rest, bare };
})();
