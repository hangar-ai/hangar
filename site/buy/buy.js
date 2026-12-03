/* ═══════════════════════════════════════════════════════════════
   HangarAI buy: hangarai.dev/buy/?product=<name>

   Asks the account server for the product's Stripe checkout and
   replaces itself with it (docs/native/accounts-v2.md): the checkout
   is the signed-in account's, by its session cookie. Signed out, it
   asks to sign in first (Continue with GitHub), which comes back to
   the account area and goes on to the checkout from there.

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

  var NAMES = {
    pro_monthly: { en: 'HangarAI Pro, monthly · €20 a month', fr: 'HangarAI Pro, mensuel · 20\u00a0€ par mois' },
    pro_yearly: { en: 'HangarAI Pro, yearly · €192 a year', fr: 'HangarAI Pro, annuel · 192\u00a0€ par an' },
    max_monthly: { en: 'HangarAI Max, monthly · €39 a month', fr: 'HangarAI Max, mensuel · 39\u00a0€ par mois' },
    max_yearly: { en: 'HangarAI Max, yearly · €374 a year', fr: 'HangarAI Max, annuel · 374\u00a0€ par an' },
    credits_1000: { en: '1,000 credits · €3', fr: '1\u00a0000 crédits · 3\u00a0€' },
    credits_5000: { en: '5,000 credits · €10', fr: '5\u00a0000 crédits · 10\u00a0€' },
    enterprise_software_monthly: { en: 'HangarAI Enterprise · Software only (monthly · €18/seat/mo)', fr: 'HangarAI Enterprise · Logiciel seul (mensuel · 18\u00a0€/siège/mois)' },
    enterprise_software_yearly: { en: 'HangarAI Enterprise · Software only (yearly · €14.40/seat/mo)', fr: 'HangarAI Enterprise · Logiciel seul (annuel · 14,40\u00a0€/siège/mois)' },
    enterprise_cloud_monthly: { en: 'HangarAI Enterprise · Team credit pool (monthly · €32/seat/mo)', fr: 'HangarAI Enterprise · Cagnotte d’équipe (mensuel · 32\u00a0€/siège/mois)' },
    enterprise_cloud_yearly: { en: 'HangarAI Enterprise · Team credit pool (yearly · €25.60/seat/mo)', fr: 'HangarAI Enterprise · Cagnotte d’équipe (annuel · 25,60\u00a0€/siège/mois)' }
  };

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

  function signIn() {
    var button = $('signin-go');
    button.setAttribute('aria-busy', 'true');
    A.pkce().then(function (p) {
      try {
        sessionStorage.setItem('hangar.signin', JSON.stringify({
          state: p.state,
          verifier: p.verifier,
          at: Date.now(),
          buy: product,
          buyQty: isEnt ? entState.seats : null,
          buyOrgName: isEnt && !entOrgId ? entState.orgName : null,
          buyOrgId: isEnt ? entOrgId : null,
          back: isEnt ? 'account' : 'buy',
          connect: null,
          tab: isEnt ? 'organization' : 'plan'
        }));
      } catch (e) { /* without storage the return is refused as expired, and says so */ }
      location.assign(api.startUrl(p.state, p.challenge));
    }, function () {
      button.removeAttribute('aria-busy');
      var line = $('signin-error');
      line.hidden = false;
      line.textContent = lang() === 'fr' ? 'Ça n’a pas marché. Réessaie dans un instant.' : 'That didn’t work. Try again in a moment.';
    });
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
    api = MOCK ? window.HangarMock.create({ as: params.get('as') || (params.get('mock') === 'enterprise' ? 'enterprise' : null), autoSignIn: params.get('mock') === 'enterprise', slow: params.get('slow') === '1', signin: params.get('signin') }) : A.create();
    if (MOCK) {
      $('mock').hidden = false;
      Array.prototype.forEach.call(document.querySelectorAll('.choose__item'), function (a) {
        var extra = /^enterprise_/.test(a.dataset.product) ? '&seats=15' : '';
        a.setAttribute('href', '?mock=1&product=' + a.dataset.product + extra);
      });
    }
    $('retry').addEventListener('click', go);
    $('signin-go').addEventListener('click', signIn);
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
