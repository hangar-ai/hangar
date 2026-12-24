// The story, from the mess to the calm.
//
// One number holds everything: x, the screens scrolled since its top. Every picture is a function of x alone;
// `story.at(1.4)` in the console shows one, `story.free()` gives the page back to the scroll.
//
// Between two moments x follows the hand. A moment itself is a beat: once entered it plays to its end, in its own
// time, whatever the hand does; scroll back and it plays backwards. So wherever one stops, the picture is whole.
'use strict';
(() => {
  const root = document.getElementById('story'); if (!root) return;
  const $ = (s, from = root) => from.querySelector(s), $$ = (s, from = root) => [...from.querySelectorAll(s)];
  const film = $('#st-film'), stage = $('#st-stage'), first = $('#st-first'), wall = $('#st-wall'), shade = $('#st-shade'), mess = $('#st-mess'), hush = $('#st-hush'), title = $('#st-title'), strip = $('#st-top'), desk = $('#st-desk');
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- the moments: [from, to, seconds] ----------------------------------
  const B = { leave: [.08, .4, 1.3], turn: [.8, 1.3, 2.8], say: [1.3, 1.42, .95], aside: [1.5, 1.72, 1.35], part: [2.2, 2.42, 1.2], asks: [2.92, 3.16, 1.4], yes: [3.34, 3.62, 2.1], night: [3.86, 4.1, 1.35], dawn: [4.3, 4.62, 2.4], pay: [4.8, 5, 1.15], end: [5.44, 5.64, .95] };
  const LAST = 5.7;
  // The noise goes out one thing after the other, what shouts first, while the four go on closing in; the hour
  // stays until the light.
  const OUT = [['n7', .5], ['n8', .53], ['n6', .562], ['n5', .596], ['n3', .632], ['n2', .672], ['n4', .716], ['n1', .764]], GO = .014;
  const BEATS = [...Object.values(B), ...OUT.map(([, a]) => [a, a + GO, .11])].sort((p, q) => p[0] - q[0]);
  // Beats that follow one another without a pause are one for whoever stops.
  const WHOLE = BEATS.reduce((l, [a, b]) => { const p = l[l.length - 1]; if (p && a - p[1] < 1e-6) p[1] = b; else l.push([a, b]); return l; }, []);
  // Less motion: the same story in still pictures.
  const STILLS = [0, 2, 2.7, 3.26, 4.2, 5.2, LAST];

  // ---- curves -------------------------------------------------------------
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, span = (v, a, b) => clamp((v - a) / (b - a));
  function bezier(x1, y1, x2, y2) {
    const f = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
    return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 18; i++) { const v = f(x1, x2, t); if (Math.abs(v - x) < 1e-4) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } return f(y1, y2, t); };
  }
  const carry = bezier(.6, 0, .14, 1), lift = bezier(.48, 0, .2, 1), settle = bezier(.16, .84, .24, 1), soft = (t) => t * t * (3 - 2 * t);

  // ---- what stands on the stage --------------------------------------------
  const chat = $('.st-chat'), bubble = $('.st-talk > .st-bubble'), answer = $('.st-answer'), ready = $('.st-ready'), list = $('.st-mates'), head = $('.st-head'), bar = $('.st-bar'), stop = $('.st-stop'), veil = $('.st-veil');
  const phone = $('.st-ask-phone'), q = $('.st-q'), yes = $('.st-yes'), reply = $('.st-reply'), thanks = $('.st-thanks'), [waits, works] = $$('.st-p-wait');
  const shop = $('.st-shop'), pay = $('.st-pay'), slip = $('.st-slip'), clock = $('#st-clock');
  const plate = document.createElement('div'); plate.id = 'st-plate'; desk.prepend(plate);
  const cut = document.createElement('div'); Object.assign(cut.style, { position: 'absolute', inset: '0', zIndex: 9, background: 'var(--night)', opacity: 0, pointerEvents: 'none', transition: 'opacity .16s' }); stage.append(cut);
  const probe = document.createElement('i'); Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', width: 'calc(1000 * var(--u))', height: '0' }); stage.append(probe);
  const rule = document.createElement('i'); Object.assign(rule.style, { position: 'absolute', visibility: 'hidden', width: 'var(--side, max(clamp(20px, 4.2vw, 60px), calc(50% - 720px)))', height: '0' }); stage.append(rule);
  const mates = $$('.st-mate').map((row) => ({ row, busy: $('.st-busy', row), ok: $('.st-ok', row), state: $('.st-state', row), asks: $('.st-asks', row), part: $('.st-part', row), says: $('.st-says', row), brand: $('[class*="st-brand-"]', row), load: $('.st-load', row) }));
  const movers = [bubble, stop, ...mates.flatMap((m) => [m.says, m.brand])];
  const words = ['once', 'part', 'asks', 'night', 'ready', 'end'].map((k) => { const n = $(`#st-w-${k}`); return { n, kids: [...n.children], echo: $('.st-echo', n) }; });
  const noise = [...OUT, ['n9', 0]].map(([k, off]) => ({ n: $(`.st-${k}`), off })), ais = [1, 2, 3, 4].map((i) => ({ n: $(`.st-ai${i}`) })), tabs = $$('.st-tab');
  for (const [j, w] of ais.entries()) {
    w.name = $('.st-w-bar', w.n); w.body = $('.st-w-body', w.n); w.lead = $('.st-w-lead', w.n);
    w.as = mates[j].row.cloneNode(true); w.as.classList.add('st-as'); w.n.insertBefore(w.as, w.lead);
  }
  for (const w of [...noise, ...ais]) w.dim = $('.st-w-dim', w.n);

  // Written only when it changes.
  const put = (n, k, v) => { const o = n.__ || (n.__ = {}); if (o[k] !== v) { o[k] = v; n.style[k] = v; } };
  const see = (n, o) => put(n, 'opacity', String(Math.round(o * 1000) / 1000));
  const seen = (n, o) => { see(n, o); put(n, 'visibility', o < .002 ? 'hidden' : 'visible'); };
  // What will come into the light is there from the start, too faint for any screen, so that nothing is drawn in a hurry.
  // Firefox draws everything again at each image, the faint like the rest: there, what is not lit yet is not there.
  const gecko = CSS.supports('-moz-orient', 'block'), rise = (n, o) => (gecko ? seen(n, o) : see(n, Math.max(.002, o)));
  const N = (v) => Math.round(v * 100) / 100;
  let u = 1; // the drawing unit, in pixels
  const place = (n, x, y, more = '') => put(n, 'transform', `translate(${N(x * u)}px,${N(y * u)}px)${more}`);

  // A box w by h, enlarged k times with its corner at x y, turned about its own middle and seen from d away. As one
  // matrix.
  // WebKit, where it paints without the graphics card, forgets the division by the depth and shows a sheet pushed
  // askew: there everything stands straight.
  const upright = navigator.vendor.startsWith('Apple');
  function tilt(n, x, y, w, h, lean, k = 1, d = 1600, sx = 1, sy = 1) {
    const deg = upright ? 0 : lean, a = deg * Math.PI / 180, g = Math.sin(a) / (d * u), X = (x + w * k / 2) * u, Y = (y + h * k / 2) * u, c = Math.cos(a) + X * g, half = w * k / 2 * u, F = (v) => Math.round(v * 1e6) / 1e6;
    put(n, 'transform', deg ? `matrix3d(${F(c * k * sx)},${F(Y * g * k * sx)},0,${(g * k * sx).toFixed(10)},0,${F(k * sy)},0,0,0,0,1,0,${N(X - half * c)},${N(Y - half * Y * g - h * k / 2 * u)},0,${(1 - half * g).toFixed(8)})` : `translate(${N(x * u)}px,${N(y * u)}px)${k * sx === 1 && k * sy === 1 ? '' : ` scale(${F(k * sx)},${F(k * sy)})`}`);
  }

  // ---- where everything stands, for each family of screens -------------------
  let lay = '', hand = false, W = 0, H = 0, L = null;
  function layout() {
    const css = getComputedStyle(root); lay = css.getPropertyValue('--lay').replace(/["'\s]/g, ''); hand = lay === 'phone' || lay === 'flat';
    u = probe.offsetWidth / 1000 || 1; W = stage.clientWidth / u; H = first.clientHeight / u;
    root.classList.toggle('st-tall', lay === 'phone' && H >= 780);
    // What the header takes, and the page's own side: the words start under the name in the header.
    const name = innerWidth > 700 && document.querySelector('.bar .brand')?.getBoundingClientRect().left, hb = 64 / u, edge = (name || rule.offsetWidth) / u, right = W - edge;
    // A narrow column on a very wide screen: the words give way a little, the conversation stays the larger.
    const col = lay === 'flat' ? clamp(right - edge - 376, 290, 372) : right - edge < 1290 ? 456 : 520; if (lay === 'wide' || lay === 'flat') root.style.setProperty('--words', `${col * u}px`); else root.style.removeProperty('--words');
    const c = parseFloat(css.getPropertyValue('--k')), cw = { wide: Math.min(600 * c, right - edge - col - 44), mid: 500 * c, stand: right - edge, phone: 358, flat: Math.min(350, right - edge - 312) }[lay];
    for (const n of [chat, plate, shade]) n.style.width = `${cw * u}px`;
    const left = edge, sideX = lay === 'stand' ? edge : lay === 'phone' ? 16 : right - cw;
    const lean = lay === 'wide' ? Math.min(0, left + col + 26 - sideX) : lay === 'mid' ? left + 438 - sideX : 0, deg = lay === 'wide' ? -5 : lay === 'mid' ? -3 : 0;
    // A phone stands over the conversation's edge; what is said there keeps to what stays in sight.
    const beyond = (k) => right - 272 * k, K = { wide: 1.12, mid: .92, stand: 1.06 }[lay], seenW = hand ? 0 : beyond(K * 1.03) - sideX - lean - 22 * c - 16;
    chat.style.setProperty('--ready', hand ? 'none' : `${seenW * u}px`); chat.style.setProperty('--bubble', hand ? '92%' : `${Math.min(seenW, cw * .74) * u}px`);
    chat.style.height = 'auto'; const ch = chat.offsetHeight / u + (hand && !(lay === 'phone' && H >= 780) ? 0 : (hand ? 102 : 88) * c);
    for (const n of [chat, shade]) n.style.height = `${ch * u}px`;
    const centre = (H - ch) / 2 + ({ wide: 12, mid: hb / 2 - 28 }[lay] ?? hb / 2 - 4), middle = hand || lay === 'stand' ? centre : Math.max(hb + 8, Math.min(centre, H - ch - 112)), mid = [(W - cw) / 2, middle], side = [sideX, lay === 'stand' ? H - ch - 114 : lay === 'phone' ? H - ch - 16 : middle];
    // The rows, read inside the conversation.
    const old = chat.style.transform; chat.style.transform = 'none'; const base = chat.getBoundingClientRect();
    const rows = mates.map((m) => { const r = m.row.getBoundingClientRect(); return { x: (r.left - base.left) / u, y: (r.top - base.top) / u, w: r.width / u, h: r.height / u }; }); chat.style.transform = old;
    // The question: a phone beside the conversation; in the hand, the visitor's own screen.
    let ask;
    if (hand) { phone.style.width = `${cw * u}px`; const h = phone.offsetHeight / u; ask = { x: side[0], y: lay === 'phone' ? H - 16 - h : hb + (H - hb - h) / 2, k: 1 }; } else {
      phone.style.width = ''; const k = K; ask = { k, x: beyond(k), y: side[1] + ch / 2 - 280 * k };
    }
    const tight = !hand && seenW < 345 * c; // no room for « checked » beside the tick
    // The words.
    const at = words.map(({ n }) => { const h = n.offsetHeight / u; return { h, x: left, y: lay === 'phone' ? hb + Math.max(4, ((n.id === 'st-w-asks' ? Math.min(ask.y, side[1]) : side[1]) - hb - h) * .5) : lay === 'stand' ? hb + (side[1] - hb - h) / 2 : middle + (ch - h) / 2 }; });
    // The shop, and its receipt.
    let sale, bill;
    if (lay === 'phone') {
      const k = .74, top = at[3].y + at[4].h + 22, room = H - 16 - top, h = Math.min(560, room / k); shop.style.height = `${h * u}px`;
      sale = { k, x: W - 272 * k - 16, alone: (W - 272 * k) / 2, y: top + (room - h * k) / 2, h }; at[5].y = hb + Math.max(6, (sale.y - hb - at[5].h) / 2); bill = { x: 16, y: sale.y + h * k - 170, r: -3 };
    } else if (lay === 'flat') {
      const k = .66, room = H - hb - 18, h = Math.min(560, room / k); shop.style.height = `${h * u}px`;
      sale = { k, x: right - 272 * k, y: hb + (room - h * k) / 2, h }; bill = { x: sale.x - 153, y: H - 128, r: -3 };
    } else {
      const k = ask.k * 1.03; shop.style.height = '';
      sale = { k, x: beyond(k), y: side[1] + ch / 2 - 280 * k - 4, h: 560 };
      bill = { x: sale.x - 214, y: Math.min(side[1] + ch - 12, H - 124), r: -3 };
    }
    at[4].y = at[3].y;
    L = { c, pad: Math.min(16, rows[0].x), hb, cw, ch, mid, side, rows, lean, deg, ask, at, sale, bill, tight, askH: hand ? phone.offsetHeight / u : 560, askW: hand ? cw : 272 };
    // The windows, as written in the stylesheet.
    for (const w of [...noise, ...ais]) { const s = getComputedStyle(w.n), g = (k) => parseFloat(s.getPropertyValue(k)); Object.assign(w, { x: g('--x'), y: g('--y'), r: g('--r'), w: g('--w'), h: g('--h'), d: g('--d') / 100, gx: g('--gx'), gy: g('--gy'), gr: g('--gr') }); }
    leadAt = lay === 'phone' ? [12, 7.5] : lay === 'flat' ? [11, 6] : [13, 10.5];
    draw(cur);
  }
  let leadAt = [13, 10.5];

  // ---- the picture at x ------------------------------------------------------
  let mx = 0, my = 0, px = 0, py = 0, been = false;
  const LAND = (j) => 1.06 + j * .14; // when each of the four clicks into line
  function draw(x) {
    if (!L) return;
    const { cw, ch, mid, side, rows } = L;
    const sec = ([a, b, d]) => span(x, a, b) * d, during = (beat, from, to) => span(sec(beat), from, to);

    // ---- the first words leave, and the crowd is already on its way in
    const gone = during(B.leave, 0, .3); seen(title, 1 - soft(gone)); place(title, 0, -30 * soft(gone));
    const near = lift(during(B.leave, 0, 1.3)), creep = 1 - .12 * span(x, B.leave[1], B.turn[0]); seen(hush, 1 - soft(during(B.leave, .16, .62)));

    // ---- the mess
    const s = sec(B.turn), JOIN = [1.74, 2.08], over = s >= JOIN[1];
    put(mess, 'display', over ? 'none' : ''); seen(strip, 1 - soft(span(s, .3, 1)));
    if (!over) {
      const pxl = 1 - near, spread = (w) => [mix(w.x, w.gx, near) * creep * W / 2 + px * (24 - 26 * w.d) * pxl, mix(w.y, w.gy, near) * creep * H / 2 + py * (16 - 18 * w.d) * pxl];
      for (const w of noise) {
        const [dx, dy] = spread(w), off = w.off ? span(x, w.off, w.off + GO) : soft(span(s, .9, 1.4));
        put(w.n, 'transform', `translate(-50%,-50%) translate(${N(dx * u)}px,${N(dy * u)}px) rotate(${N(mix(w.r, w.gr, near))}deg) scale(${N(1 - .02 * off)})`);
        see(w.dim, mix(w.d, (w.d - .3) * .7 + .02, near)); if (near) seen(w.n, 1 - off); else { put(w.n, 'opacity', ''); put(w.n, 'visibility', ''); }
      }
      for (const [i, t] of tabs.entries()) put(t, 'display', x > .5 + i * .024 && i < 9 ? 'none' : '');
      // ---- four windows straighten, fold and take their line
      const join = lift(span(s, ...JOIN)), GAP = 12, pad = L.pad;
      for (const [j, w] of ais.entries()) {
        const R = rows[j], p = span(s, .1 + j * .14, 1.2 + j * .14), click = LAND(j), flash = span(s, click - .12, click) * (1 - soft(span(s, click, click + .5))), a = carry(p), b = lift(p), fold = lift(span(p, .3, .98)), round = N(mix(10, 0, join) * u), top = j ? round : N(10 * u), foot = j < 3 ? round : N(10 * u);
        const [dx, dy] = spread(w), cx = mix(W / 2 + dx, mid[0] + R.x + R.w / 2, a), endY = mid[1] + R.y + R.h / 2 + (j - 1.5) * GAP * (1 - join), cy = mix(H / 2 + dy, endY, b), ww = mix(w.w, R.w + 2 * pad, a), hh = mix(w.h, R.h, fold);
        put(w.n, 'width', `${N(ww * u)}px`); put(w.n, 'height', `${N(hh * u)}px`); put(w.n, 'borderRadius', `${top}px ${top}px ${foot}px ${foot}px`); put(w.n, 'borderImageSource', join > .6 ? 'none' : ''); put(w.n, 'outlineColor', p > 0 ? `rgba(255,255,255,${N((.1 + .3 * flash) * (1 - join))})` : '');
        put(w.n, 'transform', `translate(-50%,-50%) translate(${N((cx - W / 2) * u)}px,${N((cy - H / 2) * u)}px) rotate(${N(mix(w.r, w.gr, near) * (1 - lift(span(p, 0, .7))))}deg)`);
        see(w.dim, mix(w.d, .02, near) * (1 - a)); if (!near) put(w.n, 'opacity', '');
        see(w.body, 1 - soft(span(p, .12, .46))); see(w.name, 1 - soft(span(p, .26, .42))); see(w.as, soft(span(p, .64, .9))); put(w.as, 'padding', `0 ${N(pad * u)}px`);
        const f = carry(span(p, .34, 1)), size = leadAt; place(w.lead, mix(size[0], R.w + pad - 15 * L.c, f), mix(size[1], (R.h - 15 * L.c) / 2, f), ` scale(${N(mix(1, L.c, f))})`);
      }
    }

    // ---- the light; the night; the morning
    const dark = soft(during(B.night, .15, 1.05)), dawn = soft(during(B.dawn, 1, 1.9)), on = [.2, .22, .26, .32].reduce((a, v, j) => a + v * lift(span(s, LAND(j) - .22, LAND(j) + .34)), 0); // the light comes with the four: one step up as each clicks into line
    see(wall, on * mix(1, .06, dark * (1 - dawn)));

    // ---- the conversation: its plate opens around the four, then its words come
    const open = carry(during(B.turn, 2.08, 2.62)), aside = carry(during(B.aside, 0, .8));
    const inAsk = soft(during(B.asks, .28, .95)) * (1 - soft(during(B.night, 0, .45))), inShop = soft(during(B.dawn, 1.3, 2.1)), beside = inAsk + inShop;
    const cx = mix(mid[0], side[0], aside) + L.lean * beside, cy = mix(mid[1], side[1], aside), deg = L.deg * aside;
    const away = hand ? Math.max(soft(during(B.asks, .1, .4)) * (1 - soft(during(B.yes, 1.7, 2.1))), soft(during(B.dawn, .95, 1.3))) : 0, here = (over ? 1 : 0) * (1 - away);
    const box = { x: (rows[0].x - L.pad) * (1 - open), y: rows[0].y * (1 - open), w: mix(rows[0].w + 2 * L.pad, cw, open), h: mix(rows[3].y + rows[3].h - rows[0].y, ch, open) };
    put(plate, 'width', `${N(cw * u)}px`); put(plate, 'height', `${N(ch * u)}px`);
    put(plate, 'clipPath', open < 1 ? `inset(${N(box.y * u)}px ${N((cw - box.x - box.w) * u)}px ${N((ch - box.y - box.h) * u)}px ${N(box.x * u)}px round ${N(mix(10, 18, open) * u)}px)` : 'none');
    for (const n of [plate, chat]) tilt(n, cx, cy, cw, ch, deg, 1, 2200);
    if (open < 1) tilt(shade, cx + box.x, cy + box.y, cw, ch, 0, 1, 1, box.w / cw, box.h / ch); else tilt(shade, cx, cy, cw, ch, deg, 1, 2200);
    rise(plate, here); rise(chat, here); rise(shade, soft(during(B.turn, 1.76, 2.1)) * (1 - away));
    const furnish = during(B.turn, 2.44, 2.8); rise(head, soft(furnish)); rise(bar, soft(furnish)); place(bar, 0, 12 * (1 - settle(furnish)));
    see(veil, hand ? 0 : mix(0, .3, dark * (1 - dawn)) + .26 * inAsk);
    const s1 = during(B.say, 0, .4), s2 = during(B.say, .5, .9), move = L.deg || lay === 'stand' ? -Math.max(0, side[0] + L.lean + cw - (inShop > inAsk ? L.sale.x : L.ask.x) + 8) * beside : 0;
    rise(bubble, soft(s1)); rise(answer, soft(s2)); place(answer, 0, 10 * (1 - settle(s2)));
    for (const n of movers) place(n, move, n === bubble ? 12 * (1 - settle(s1)) : 0);

    // ---- the work: four lines that fill, each checked in its turn
    const w1 = span(x, 1.38, 2.2), done = [during(B.part, .42, .56), during(B.dawn, .72, .86), during(B.part, .72, .86), during(B.dawn, 1, 1.14)];
    const fill = [mix(.08, .84, w1) + .16 * soft(during(B.part, .1, .42)), mix(.05, .54, span(x, 1.38, 2.92)) + .3 * span(x, 3.55, 4.3) + .16 * soft(during(B.dawn, .3, .72)), mix(.06, .74, w1) + .26 * soft(during(B.part, .3, .72)), mix(.02, .7, span(x, 1.38, 4.3)) + .3 * soft(during(B.dawn, .4, 1))];
    const waiting = soft(during(B.asks, 0, .22)) * (1 - soft(during(B.yes, 1, 1.15)));
    mates.forEach((m, j) => {
      const ok = soft(done[j]), wait = j === 1 ? waiting : 0;
      put(m.load, 'transform', `scaleX(${Math.round(fill[j] * 1e4) / 1e4})`); see(m.load, (1 - ok) * open); see(m.ok, ok); see(m.busy, 1 - ok); put(m.busy, 'background', wait > .5 ? 'var(--warm)' : ''); see(m.state, L.tight ? ok * (1 - beside) : ok); if (m.asks) { see(m.asks, wait); see(m.part, L.tight ? 1 - wait : 1); }
    });
    const told_ = during(B.dawn, 1.2, 1.55); see(ready, soft(told_)); place(ready, 0, 8 * (1 - settle(told_))); see(stop, (1 - soft(told_)) * ((lay === 'wide' && !L.tight) || hand ? 1 : 1 - inAsk));

    // ---- the words: one set leaves, the next comes, never two at once
    const IN = [[B.aside, .42], [B.part, .2], [B.asks, .2], [B.night, .4], [B.dawn, 1.2], [B.end, .22]], EXIT = [B.part, B.asks, B.night, B.end, B.end], slept = 1 - soft(during(B.dawn, .92, 1.12));
    words.forEach((w, i) => {
      const [beat, t0] = IN[i], t = sec(beat), off = EXIT[i] ? soft(during(EXIT[i], 0, .19)) : 0, a = L.at[i], live = t > t0 && off < 1;
      see(w.n, live ? 1 - off : 0); place(w.n, a.x, a.y - 8 * off); if (w.live !== (live && off < .5)) { w.live = live && off < .5; w.n.classList.toggle('st-here', w.live); }
      w.kids.forEach((k, m) => { const p = span(t, t0 + m * .07, t0 + m * .07 + .5); see(k, soft(clamp(p * 1.5)) * (i === 3 && k !== clock ? slept : 1)); place(k, 0, 18 * (1 - settle(p))); });
      if (w.echo) { const c = `${N(100 * lift(span(t, t0 + .5, t0 + .92)))}%`; if (w.cut !== c) { w.cut = c; w.echo.style.setProperty('--cut', c); } }
    });
    const late = Math.round(mix(134, 422, lift(during(B.dawn, 0, 1.2)))), hour = `${String(Math.floor(late / 60)).padStart(2, '0')}:${String(late % 60).padStart(2, '0')}`; if (clock.textContent !== hour) clock.textContent = hour;

    // ---- the question, and the answer
    const up = during(B.asks, .28, 1.1), down = hand ? soft(during(B.yes, 1.6, 1.9)) : soft(during(B.night, 0, .4)), far = hand ? 34 : 120;
    rise(phone, soft(span(up, 0, .4)) * (1 - down)); tilt(phone, L.ask.x, L.ask.y + far * (1 - settle(up)) + far * .4 * down, L.askW, L.askH, hand ? 0 : -11 + 5 * settle(up), L.ask.k);
    const y = sec(B.yes), chosen = y > .16, said = soft(span(y, .86, 1)); if (yes.on !== chosen) { yes.on = chosen; yes.classList.toggle('st-on', chosen); }
    put(reply, 'transform', `scale(${N(1 - .06 * soft(span(y, .62, .7)) * (1 - soft(span(y, .72, .84))))})`);
    see(q, 1 - said); see(thanks, soft(span(y, 1.02, 1.3))); see(waits, 1 - said); see(works, said);

    // ---- the result: one tap, and the receipt
    const come = during(B.dawn, 1.3, 2.3), t = sec(B.pay), paid = soft(span(t, .34, .44)), out = settle(span(t, .5, 1.1));
    rise(shop, soft(span(come, 0, .35))); tilt(shop, mix(L.sale.alone ?? L.sale.x, L.sale.x, carry(span(t, .3, .95))), L.sale.y + (hand ? 60 : 130) * (1 - settle(come)), 272, L.sale.h, hand ? 0 : -11 + 5 * settle(come), L.sale.k);
    see(pay.firstElementChild, 1 - paid); see(pay.lastElementChild, paid); put(pay, 'transform', `scale(${N(1 - .045 * soft(span(t, .12, .2)) * (1 - soft(span(t, .24, .36))))})`);
    rise(slip, soft(span(t, .5, .72))); place(slip, L.bill.x + 26 * (1 - out), L.bill.y + 22 * (1 - out), ` rotate(${N(L.bill.r * out)}deg)`);
    if (x > .75 && !been) { been = true; root.classList.add('st-been'); }
    const idle = x > .8; if (root.idle !== idle) { root.idle = idle; root.classList.toggle('st-quiet', idle || !shown); }
  }

  // ---- the clock ----------------------------------------------------------------
  let cur = 0, goal = 0, raw = 0, way = 1, last = 0, frame = 0, shown = true, forced = null, touched = false, cutting = 0;
  const range = () => Math.max(1, film.offsetHeight - stage.offsetHeight);
  const where = () => clamp(-film.getBoundingClientRect().top / range()) * LAST;
  const beatAt = (x) => WHOLE.find(([a, b]) => x > a + 1e-6 && x < b - 1e-6);
  // Where the picture should come to rest for a hand at x.
  function rest(x) {
    if (still.matches) return STILLS[Math.round(x / LAST * (STILLS.length - 1))];
    const b = beatAt(x); return b ? (way > 0 ? b[1] : b[0]) : x;
  }
  // A hand chooses the end of the moment it stops in by the way it was going. Whatever is not a hand (a link, a
  // reload, a screen that turns) takes the nearest end: one place, one picture.
  let handAt = -1e9, movedAt = -1e9, turnedAt = -1e9, pinned = null;
  function read(now) {
    const t = performance.now(), x = where(), d = x - raw, jump = t - handAt > 400 && t - movedAt > 200; if (!now) movedAt = t;
    if (Math.abs(d) > .004) { const b = jump && beatAt(x); way = b ? (2 * x >= b[0] + b[1] ? 1 : -1) : d > 0 ? 1 : -1; raw = x; } if (x <= 0 || x >= LAST) raw = x;
    goal = forced ?? rest(raw);
    if (now || !touched) { cur = goal; draw(cur); return; }
    // A leap (a link, the End key): cut to it, never the whole film in a second.
    if (Math.abs(goal - cur) > 2.3 || (still.matches && goal !== cur)) leap(); wake();
  }
  function leap() {
    if (cutting) return; cut.style.opacity = 1;
    cutting = setTimeout(() => { cur = goal; draw(cur); cut.style.opacity = 0; cutting = 0; wake(); }, 170);
  }
  // Seconds of moments still to play between here and there.
  const owed = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); let s = 0; for (const [p, r, d] of BEATS) if (r > lo && p < hi) s += (Math.min(r, hi) - Math.max(p, lo)) / (r - p) * d; return s; };
  function step(dt) {
    const dir = Math.sign(goal - cur); if (!dir) return;
    // In time with the hand: a little late is a rhythm, very late is a queue.
    const due = owed(cur, goal), rate = Math.max(dir < 0 ? 1.5 : 1, due / 1.1 * (raw >= LAST ? 1.6 : 1), (due / 2) ** 2);
    for (let left = dt, i = 0; left > 1e-5 && cur !== goal && i < 8; i++) {
      const b = BEATS.find(([a, z]) => (dir > 0 ? cur >= a - 1e-9 && cur < z - 1e-9 : cur > a + 1e-9 && cur <= z + 1e-9));
      if (b) { const edge = dir > 0 ? Math.min(b[1], goal) : Math.max(b[0], goal), v = (b[1] - b[0]) / b[2] * rate, need = Math.abs(edge - cur) / v; if (need <= left) { cur = edge; left -= need; } else { cur += dir * v * left; left = 0; } } else {
        const next = dir > 0 ? BEATS.find(([a]) => a > cur + 1e-9)?.[0] ?? Infinity : [...BEATS].reverse().find(([, z]) => z < cur - 1e-9)?.[1] ?? -Infinity;
        const edge = dir > 0 ? Math.min(next, goal) : Math.max(next, goal), move = Math.max(Math.abs(goal - cur) * (1 - Math.exp(-11 * left)), .12 * left * rate); if (move >= Math.abs(edge - cur)) { const used = left * Math.abs(edge - cur) / move; cur = edge; left -= used; } else { cur += dir * move; left = 0; }
      }
    }
    if (Math.abs(goal - cur) < 2e-4) cur = goal;
  }
  function tick(ms) {
    frame = 0; const dt = last ? Math.min(.05, (ms - last) / 1000) : 1 / 60; last = ms;
    const lag = Math.abs(mx - px) + Math.abs(my - py), drift = cur < .4 && lag > .002; if (drift) { px += (mx - px) * Math.min(1, dt * 4); py += (my - py) * Math.min(1, dt * 4); }
    if (!cutting && cur !== goal) { if (still.matches) cur = goal; else step(dt); }
    draw(cur); if (shown && ((cur !== goal && !cutting) || drift)) wake(); else last = 0;
  }
  function wake() { if (!frame && shown) frame = requestAnimationFrame(tick); }

  // ---- the hand, the window, the language ----------------------------------------
  const hands = () => { touched = true; }; for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, hands, { passive: true, once: true });
  for (const e of ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown']) addEventListener(e, () => { handAt = performance.now(); }, { passive: true });
  // While the screen turns the browser moves the page by itself: that is not the hand.
  addEventListener('scroll', () => { if (sized() !== size) fit(); else if (pinned !== null && performance.now() - turnedAt < 500 && handAt < turnedAt && Math.abs(where() - pinned) > .004) hold(pinned); else read(false); }, { passive: true });
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { if (still.matches || cur > .5) return; mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; wake(); }, { passive: true });
  let size = ''; const sized = () => `${stage.clientWidth} ${first.clientHeight} ${probe.offsetWidth}`, hold = (x) => scrollTo({ top: scrollY + film.getBoundingClientRect().top + x / LAST * range(), behavior: 'instant' });
  const fit = () => { const now = sized(); if (now === size) return; const kept = size && raw > 0 && raw < LAST ? raw : null; size = now; pinned = kept; turnedAt = performance.now(); layout();
    // Turned or resized in the middle: the same moment stays under the hand.
    if (kept !== null && Math.abs(where() - kept) > .002) hold(kept);
    read(true); };
  const watch = new ResizeObserver(fit); watch.observe(first); watch.observe(probe);
  new IntersectionObserver(([e]) => { shown = e.isIntersecting; root.classList.toggle('st-quiet', !shown || cur > .8); if (shown) wake(); }).observe(film);
  still.addEventListener('change', () => read(true)); window.HangarLang?.on(layout); document.fonts?.ready.then(layout);
  // The keyboard reaches a link of a later moment, or an address ends with its name: go there.
  // Safari goes back to the named element once more after that, so the place is held as when the screen turns.
  const moment = (n) => { const i = words.findIndex((w) => w.n.contains(n)); return i < 0 ? (title.contains(n) ? 0 : null) : [2, 2.7, 3.26, 4.2, 5.2, LAST][i]; };
  root.addEventListener('focusin', (e) => { const x = moment(e.target); if (x === null || Math.abs(raw - x) < .3) return; touched = true; hold(x); });
  const named = () => { const n = location.hash.startsWith('#st-') && document.getElementById(location.hash.slice(1)); if (!n || !root.contains(n)) return; pinned = moment(n) ?? 0; turnedAt = performance.now(); hold(pinned); };
  addEventListener('hashchange', named); addEventListener('load', () => requestAnimationFrame(named));
  // The yes nobody saw goes on waiting.
  let minutes = 43; const count = $$('.st-minutes'); setInterval(() => { if (shown && cur < .5 && !document.hidden && minutes < 59) { minutes++; for (const n of count) n.textContent = minutes; } }, 12000);

  window.story = { at: (x) => { forced = x; goal = cur = x; draw(x); }, free: () => { forced = null; read(true); }, B, LAST, get x() { return cur; } };
  fit();
})();
