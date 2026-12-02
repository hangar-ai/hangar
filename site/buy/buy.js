/* ═══════════════════════════════════════════════════════════════
   HangarAI buy: hangarai.dev/buy/?product=<name>

   Asks the account server for the product's Stripe checkout and
   replaces itself with it (docs/native/accounts-v2.md): the checkout
   is the signed-in account's, by its session cookie. Signed out, it
   asks to sign in first (Continue with GitHub), which comes back to
   the account area and goes on to the checkout from there. What an
   old link said of a plan or a computer is ignored: nothing is bought
   for anything but the account. ?done=<product> is Stripe's way back:
   « C'est sur ton compte. Ouvre HangarAI. », with no key to copy.
   ?mock=1 asks account/mock.js instead, and shows where it would go.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var A = window.HangarAccount;
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  var MOCK = params.get('mock') === '1';

  var NAMES = {
    pro_monthly: { en: 'HangarAI Pro, monthly · €20 a month', fr: 'HangarAI Pro, mensuel · 20 € par mois' },
    pro_yearly: { en: 'HangarAI Pro, yearly · €192 a year', fr: 'HangarAI Pro, annuel · 192 € par an' },
    max_monthly: { en: 'HangarAI Max, monthly · €39 a month', fr: 'HangarAI Max, mensuel · 39 € par mois' },
    max_yearly: { en: 'HangarAI Max, yearly · €374 a year', fr: 'HangarAI Max, annuel · 374 € par an' },
    credits_1000: { en: '1,000 credits · €3', fr: '1 000 crédits · 3 €' },
    credits_5000: { en: '5,000 credits · €10', fr: '5 000 crédits · 10 €' }
  };

  var product = params.get('product');
  if (A.PRODUCTS.indexOf(product) < 0) product = null;
  var done = params.get('done');
  if (done !== null && A.PRODUCTS.indexOf(done) < 0) done = '';

  var api = null;

  function $(id) {
    return document.getElementById(id);
  }

  function show(id, focus) {
    Array.prototype.forEach.call(document.querySelectorAll('.buy__view'), function (view) {
      // (The one <head> showed by data-buy is already on screen.)
      var was = root.dataset.buy ? view.id === 'v-' + root.dataset.buy : !view.hidden;
      view.hidden = view.id !== id;
      // A view that comes in rises; the one that was already there stays.
      view.classList.toggle('enter', view.id === id && !was);
    });
    delete root.dataset.buy;
    var view = $(id);
    var title = view && view.querySelector('.buy__title');
    if (focus && title) title.focus({ preventScroll: true });
    var live = $('live');
    if (live && title) live.textContent = title.textContent.trim();
  }

  // The product's name in both languages; pages.css shows the page's.
  function fillProduct(name) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-slot="product"]'), function (slot) {
      slot.textContent = '';
      if (!name || !NAMES[name]) return;
      ['en', 'fr'].forEach(function (l) {
        var span = document.createElement('span');
        span.dataset.l = l;
        span.textContent = NAMES[name][l];
        slot.appendChild(span);
      });
    });
  }

  function fail(err) {
    var code = err && err.code;
    // The checkout is the account's: signed out, sign in first.
    if (code === 'unauthorized') {
      fillProduct(product);
      return show('v-signin', true);
    }
    var known = ['billing_unavailable', 'network', 'already_subscribed', 'rate_limited', 'account_suspended'];
    var shown = known.indexOf(code) >= 0 ? code : 'other';
    Array.prototype.forEach.call(document.querySelectorAll('[data-error]'), function (p) {
      p.hidden = p.dataset.error !== shown;
    });
    $('error-account').hidden = shown !== 'already_subscribed';
    $('retry').hidden = shown === 'already_subscribed' || shown === 'account_suspended';
    show('v-error', true);
  }

  function go() {
    fillProduct(product);
    show('v-going', false);
    api.checkout({ product: product, 'return': 'buy' }).then(function (res) {
      if (api.mock) {
        $('mock-url').textContent = res.url;
        return show('v-mock', true);
      }
      if (!res || !A.isPaymentUrl(res.url)) return fail({ code: 'billing_unavailable' });
      // Replaced, not pushed: back from Stripe returns where the person
      // came from, not to a page that sends them on again.
      location.replace(res.url);
    }, fail);
  }

  // Continue with GitHub: the sign-in the account area finishes (the
  // account server sends the browser back to it), with the product to
  // buy and where to come back to, so that the checkout follows.
  function signIn() {
    var button = $('signin-go');
    button.setAttribute('aria-busy', 'true');
    A.pkce().then(function (p) {
      try {
        sessionStorage.setItem('hangar.signin', JSON.stringify({
          state: p.state, verifier: p.verifier, at: Date.now(), buy: product, back: 'buy', connect: null, tab: 'plan'
        }));
      } catch (e) { /* without storage the return is refused as expired, and says so */ }
      location.assign(api.startUrl(p.state, p.challenge));
    }, function () {
      button.removeAttribute('aria-busy');
      var line = $('signin-error');
      line.hidden = false;
      line.textContent = root.lang === 'fr' ? 'Ça n’a pas marché. Réessaie dans un instant.' : 'That didn’t work. Try again in a moment.';
    });
  }

  function start() {
    api = MOCK ? window.HangarMock.create({ as: params.get('as'), slow: params.get('slow') === '1', signin: params.get('signin') }) : A.create();
    if (MOCK) {
      $('mock').hidden = false;
      // The list keeps the mock on.
      Array.prototype.forEach.call(document.querySelectorAll('.choose__item'), function (a) {
        a.setAttribute('href', '?mock=1&product=' + a.dataset.product);
      });
    }
    $('retry').addEventListener('click', go);
    $('signin-go').addEventListener('click', signIn);

    if (done !== null) {
      fillProduct(done);
      return show('v-done', true);
    }
    if (!product) return show('v-choose', false);
    go();
  }

  function loadMock() {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = '../account/mock.js';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  (MOCK ? loadMock() : Promise.resolve()).then(start, function () { fail({ code: 'other' }); });
})();
