/* ═══════════════════════════════════════════════════════════════
   HangarAI buy: hangarai.dev/buy/?product=<name>

   Asks the account server for the product's Stripe checkout and
   replaces itself with it (docs/native/accounts-v2.md): the checkout
   is the signed-in account's, by its session cookie. Signed out, it
   goes to the account area, which signs in by any of its ways and
   goes on to the checkout from there.

   Enterprise products (`enterprise_software_monthly`,
   `enterprise_software_yearly`, `enterprise_cloud_monthly`,
   `enterprise_cloud_yearly`) show an organization name & seat
   quantity (min 3) step before submitting `{ product, quantity,
   org_name, return: "account" }` to `POST /v1/billing/checkout`.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var A = window.HangarAccount;
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  var MOCK = params.get('mock') === '1' || params.get('mock') === 'enterprise';

  var ENTERPRISE_PRODUCTS = {
    enterprise_software_monthly: { mode: 'software', interval: 'month', perSeat: 1800, annualPerSeat: 17300, credits: 0 },
    enterprise_software_yearly: { mode: 'software', interval: 'year', perSeat: 1440, annualPerSeat: 17300, credits: 0 },
    enterprise_cloud_monthly: { mode: 'cloud', interval: 'month', perSeat: 3200, annualPerSeat: 30700, credits: 3000 },
    enterprise_cloud_yearly: { mode: 'cloud', interval: 'year', perSeat: 2560, annualPerSeat: 30700, credits: 3000 }
  };

  var ALL_PRODUCTS = A.PRODUCTS.concat(Object.keys(ENTERPRISE_PRODUCTS));

  var NAMES = A.PRODUCT_NAMES;

  var product = params.get('product');
  if (ALL_PRODUCTS.indexOf(product) < 0) product = null;
  var done = params.get('done');
  if (done !== null && ALL_PRODUCTS.indexOf(done) < 0) done = '';

  var isEnt = !!(product && ENTERPRISE_PRODUCTS[product]);
  var entOrgId = params.get('org_id') || null;
  var entState = {
    orgName: params.get('org_name') || '',
    seats: clampSeats(params.get('seats') || params.get('quantity') || 15)
  };

  var api = null;

  function $(id) {
    return document.getElementById(id);
  }

  function lang() {
    return root.dataset.lang === 'fr' ? 'fr' : 'en';
  }

  function nbsp(s) {
    return s.replace(/\u202f/g, '\u00a0');
  }

  function fmtMoney(cents) {
    var whole = Math.round(cents) % 100 === 0;
    return nbsp(new Intl.NumberFormat(lang(), {
      style: 'currency', currency: 'EUR',
      minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2
    }).format(Math.round(cents) / 100));
  }

  function fmtInt(n) {
    return nbsp(new Intl.NumberFormat(lang(), { maximumFractionDigits: 0 }).format(n));
  }

  function clampSeats(raw) {
    var n = parseInt(raw, 10);
    if (isNaN(n) || n < 3) return 3;
    if (n > 5000) return 5000;
    return n;
  }

  function show(id, focus) {
    Array.prototype.forEach.call(document.querySelectorAll('.buy__view'), function (view) {
      var was = root.dataset.buy ? view.id === 'v-' + root.dataset.buy : !view.hidden;
      view.hidden = view.id !== id;
      view.classList.toggle('enter', view.id === id && !was);
    });
    delete root.dataset.buy;
    var view = $(id);
    var title = view && view.querySelector('.buy__title');
    if (focus && title) title.focus({ preventScroll: true });
    var live = $('live');
    if (live && title) live.textContent = title.textContent.trim();
  }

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

  function updateEnterpriseSummary() {
    var meta = ENTERPRISE_PRODUCTS[product];
    if (!meta) return;
    var seats = entState.seats;
    var l = lang();
    var totalEl = $('ent-total');
    var metaEl = $('ent-meta');
    var dec = $('ent-seats-dec');
    if (dec) dec.disabled = seats <= 3;

    if (meta.interval === 'year') {
      var yr = meta.annualPerSeat * seats;
      var mo = meta.perSeat * seats;
      if (totalEl) totalEl.textContent = l === 'fr' ? fmtMoney(yr) + ' / an' : fmtMoney(yr) + ' / year';
      if (metaEl) {
        metaEl.textContent = l === 'fr'
          ? fmtInt(seats) + ' sièges · ' + fmtMoney(mo) + '/mois équivalent' + (meta.credits ? ' · ' + fmtInt(seats * meta.credits) + ' crédits/mois' : ' · 0 crédit')
          : fmtInt(seats) + ' seats · ' + fmtMoney(mo) + '/mo equivalent' + (meta.credits ? ' · ' + fmtInt(seats * meta.credits) + ' credits/mo' : ' · 0 credits');
      }
    } else {
      var mTot = meta.perSeat * seats;
      if (totalEl) totalEl.textContent = l === 'fr' ? fmtMoney(mTot) + ' / mois' : fmtMoney(mTot) + ' / month';
      if (metaEl) {
        metaEl.textContent = l === 'fr'
          ? fmtInt(seats) + ' sièges × ' + fmtMoney(meta.perSeat) + '/mois' + (meta.credits ? ' · ' + fmtInt(seats * meta.credits) + ' crédits/mois' : ' · 0 crédit')
          : fmtInt(seats) + ' seats × ' + fmtMoney(meta.perSeat) + '/mo' + (meta.credits ? ' · ' + fmtInt(seats * meta.credits) + ' credits/mo' : ' · 0 credits');
      }
    }
  }

  function showEnterpriseForm() {
    fillProduct(product);
    var nameInput = $('ent-org-name');
    var seatsInput = $('ent-seats');
    var orgField = $('ent-org-field');
    if (orgField) orgField.hidden = !!entOrgId;
    if (nameInput) nameInput.value = entState.orgName;
    if (seatsInput) seatsInput.value = String(entState.seats);
    updateEnterpriseSummary();
    show('v-enterprise', false);
  }

  function fail(err) {
    var code = err && err.code;
    if (code === 'unauthorized') return signIn();
    var known = ['billing_unavailable', 'network', 'already_subscribed', 'rate_limited', 'account_suspended'];
    var shown = known.indexOf(code) >= 0 ? code : 'other';
    Array.prototype.forEach.call(document.querySelectorAll('[data-error]'), function (p) {
      p.hidden = p.dataset.error !== shown;
    });
    $('error-account').hidden = shown !== 'already_subscribed';
    $('retry').hidden = shown === 'already_subscribed' || shown === 'account_suspended';
    show('v-error', true);
  }

  function checkoutBody() {
    if (!isEnt) return { product: product, 'return': 'buy' };
    var body = {
      product: product,
      quantity: entState.seats,
      'return': 'account'
    };
    if (entOrgId) body.org_id = entOrgId;
    else if (entState.orgName) body.org_name = entState.orgName;
    return body;
  }

  function go() {
    fillProduct(product);
    show('v-going', false);
    api.checkout(checkoutBody()).then(function (res) {
      if (api.mock) {
        $('mock-url').textContent = res.url;
        return show('v-mock', true);
      }
      if (!res || !A.isPaymentUrl(res.url)) return fail({ code: 'billing_unavailable' });
      location.replace(res.url);
    }, fail);
  }

  // Signed out: the account area's card has every way to sign in, says what
  // is being bought, and goes on to the checkout from there.
  function signIn() {
    var to = new URL('../account/', location.href);
    var q = to.searchParams;
    q.set('buy', product);
    if (isEnt) {
      q.set('seats', entState.seats);
      if (entOrgId) q.set('org_id', entOrgId);
      else if (entState.orgName) q.set('org_name', entState.orgName);
    } else {
      q.set('from', 'buy'); // Back from Stripe, this page says thank you
    }
    ['lang', 'mock', 'as', 'slow', 'signin', 'ways'].forEach(function (k) {
      if (params.get(k) !== null) q.set(k, params.get(k));
    });
    to.hash = isEnt ? 'organization' : 'plan';
    // Replaced: « back » leads to where the purchase was chosen, not here.
    location.replace(to.toString());
  }

  function wireEnterpriseForm() {
    var form = $('ent-form');
    var nameInput = $('ent-org-name');
    var seatsInput = $('ent-seats');
    var dec = $('ent-seats-dec');
    var inc = $('ent-seats-inc');
    var errEl = $('ent-error');

    if (nameInput) {
      nameInput.addEventListener('input', function () {
        entState.orgName = nameInput.value;
        if (errEl) errEl.hidden = true;
      });
    }
    if (seatsInput) {
      seatsInput.addEventListener('input', function () {
        var v = parseInt(seatsInput.value, 10);
        if (!isNaN(v) && v >= 3) {
          entState.seats = clampSeats(v);
          updateEnterpriseSummary();
        }
      });
      seatsInput.addEventListener('blur', function () {
        entState.seats = clampSeats(seatsInput.value);
        seatsInput.value = String(entState.seats);
        updateEnterpriseSummary();
      });
    }
    if (dec) {
      dec.addEventListener('click', function () {
        entState.seats = clampSeats(entState.seats - 1);
        if (seatsInput) seatsInput.value = String(entState.seats);
        updateEnterpriseSummary();
      });
    }
    if (inc) {
      inc.addEventListener('click', function () {
        entState.seats = clampSeats(entState.seats + 1);
        if (seatsInput) seatsInput.value = String(entState.seats);
        updateEnterpriseSummary();
      });
    }
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        entState.orgName = String(nameInput ? nameInput.value : entState.orgName).trim();
        entState.seats = clampSeats(seatsInput ? seatsInput.value : entState.seats);
        if (seatsInput) seatsInput.value = String(entState.seats);
        if (!entOrgId && !entState.orgName) {
          if (errEl) {
            errEl.textContent = lang() === 'fr'
              ? 'Indique le nom de ton organisation.'
              : 'Please enter your organization name.';
            errEl.hidden = false;
          }
          if (nameInput) nameInput.focus();
          return;
        }
        if (errEl) errEl.hidden = true;
        go();
      });
    }
    if (window.HangarLang && typeof window.HangarLang.on === 'function') {
      window.HangarLang.on(updateEnterpriseSummary);
    }
  }

  function start() {
    api = MOCK ? window.HangarMock.create({ as: params.get('as') || (params.get('mock') === 'enterprise' ? 'enterprise' : null), autoSignIn: params.get('mock') === 'enterprise', slow: params.get('slow') === '1' }) : A.create();
    if (MOCK) {
      $('mock').hidden = false;
      Array.prototype.forEach.call(document.querySelectorAll('.choose__item'), function (a) {
        var extra = /^enterprise_/.test(a.dataset.product) ? '&seats=15' : '';
        a.setAttribute('href', '?mock=1&product=' + a.dataset.product + extra);
      });
    }
    $('retry').addEventListener('click', go);
    wireEnterpriseForm();

    if (done !== null) {
      fillProduct(done);
      return show('v-done', true);
    }
    if (!product) return show('v-choose', false);
    if (isEnt) return showEnterpriseForm();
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
