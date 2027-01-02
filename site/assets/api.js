/* ═══════════════════════════════════════════════════════════════
   HangarAI site: the account server, as account/ and buy/ call it

   The contract is docs/native/portal.md and docs/native/accounts-v2.md.
   Every call is a fetch to https://account.hangarai.dev with the
   session cookie (credentials: "include"), JSON in and out,
   Content-Type the only header. A refusal comes back as an ApiError with the protocol's
   code (`unauthorized`, `invalid_code`…), a network failure as the
   code `network`. account/mock.js makes an object with the same
   methods for ?mock=1.

   It also keeps the referral code a visitor came with, once they said
   yes on r/ (60 days, the first one winning), and sends it with every
   checkout of the site as `referral_code` (portal.md, "The referral
   program"). Without that yes nothing is kept and nothing is sent.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var SERVER = 'https://account.hangarai.dev';
  var API_KEY = 'hangar.api';
  // What buy/ and the account sell. Pay as you go's checkout (`payg`, a
  // card saved on a 0 € subscription) is started from the account only.
  // What each is called where it is bought, prices with VAT.
  var PRODUCT_NAMES = {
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

  var PRODUCTS = ['pro_monthly', 'pro_yearly', 'max_monthly', 'max_yearly', 'credits_1000', 'credits_5000'];

  /* ── the referral code a visitor came with ─────────────────────
     In localStorage ({code, at, consent}) for the pages, and in a
     cookie on hangarai.dev for the account server, which reads it when
     the app starts a sign-in in this browser, for the account that
     makes; never at a checkout. Only after the visitor's
     "Accept" on r/: the CNIL counts a tracker of affiliation among
     those that need consent. 60 days; the first code wins. */

  var REF_KEY = 'hangar.ref';
  var REF_COOKIE = 'hangar_ref';
  var REF_DAYS = 60;
  var REF_CODE = /^[a-z0-9](?:[a-z0-9]|-(?!-)){1,18}[a-z0-9]$/;

  function cleanCode(raw) {
    var code = String(raw || '').trim().toLowerCase();
    return REF_CODE.test(code) ? code : null;
  }

  function readCookie() {
    var m = /(?:^|;\s*)hangar_ref=([a-z0-9-]{3,20})(?:;|$)/.exec(document.cookie || '');
    return m ? m[1] : null;
  }

  function writeCookie(code, days) {
    var parts = [REF_COOKIE + '=' + (code || ''), 'Path=/', 'Max-Age=' + Math.round(days * 86400), 'SameSite=Lax'];
    if (location.protocol === 'https:') parts.push('Secure');
    // On hangarai.dev the cookie is the account server's to read too;
    // anywhere else (a loopback address) it stays on the page's host.
    if (/(^|\.)hangarai\.dev$/.test(location.hostname)) parts.push('Domain=hangarai.dev');
    try { document.cookie = parts.join('; '); } catch (e) { /* cookies refused */ }
  }

  // The code remembered now, or null: {code, at, consent, days} with the
  // days left. Only a code kept with the visitor's yes on r/ counts
  // (`consent`, when it was given): one kept before r/ asked is removed.
  function remembered() {
    var raw = null;
    var storage = true;
    try { raw = localStorage.getItem(REF_KEY); } catch (e) { storage = false; }
    var kept = null;
    try { kept = JSON.parse(raw || 'null'); } catch (e) { kept = null; }
    if (kept && typeof kept.consent !== 'number') {
      forget();
      return null;
    }
    var now = Date.now();
    if (kept && cleanCode(kept.code) && typeof kept.at === 'number' && now - kept.at < REF_DAYS * 86400000 && kept.at <= now + 60000) {
      return { code: kept.code, at: kept.at, consent: kept.consent, days: Math.max(1, Math.ceil((kept.at + REF_DAYS * 86400000 - now) / 86400000)) };
    }
    if (kept) {
      // Past its days (or not a code): it goes.
      forget();
      return null;
    }
    var cookie = readCookie();
    if (!cookie) return null;
    // remember() writes both: a cookie alone, where the storage works, is
    // one kept before r/ asked (or past its days).
    if (storage) {
      writeCookie('', 0);
      return null;
    }
    // A browser that keeps cookies but not storage still has the cookie.
    return { code: cookie, at: null, consent: null, days: null };
  }

  // Keeps `code`, once the visitor said yes on r/ (and only then: it is
  // a tracker of affiliation), unless another one is still remembered
  // (the first one wins), or always with `replace` (the server said the
  // code of the one kept changed).
  function remember(raw, replace) {
    var code = cleanCode(raw);
    if (!code) return remembered();
    var kept = remembered();
    if (kept && kept.code !== code && !replace) return kept;
    var at = kept && kept.at && kept.code === code ? kept.at : replace && kept && kept.at ? kept.at : Date.now();
    var consent = (kept && kept.consent) || Date.now();
    try { localStorage.setItem(REF_KEY, JSON.stringify({ code: code, at: at, consent: consent })); } catch (e) { /* the cookie still has it */ }
    writeCookie(code, Math.max(1 / 24, (at + REF_DAYS * 86400000 - Date.now()) / 86400000));
    return remembered();
  }

  function forget() {
    try { localStorage.removeItem(REF_KEY); } catch (e) { /* nothing kept */ }
    writeCookie('', 0);
  }

  function ApiError(status, code, retryAfter) {
    this.status = status;
    this.code = code || 'unknown';
    this.retryAfter = retryAfter || null;
  }

  var LOOPBACK = /^(127\.0\.0\.1|localhost|\[::1\])$/;

  // A page served from a loopback address may name a local server
  // (?api=http://127.0.0.1:<port>, kept for the tab so that the sign-in's
  // return finds it); anywhere else it is always the real one.
  function server() {
    if (!LOOPBACK.test(location.hostname)) return SERVER;
    var asked = null;
    try { asked = new URLSearchParams(location.search).get('api'); } catch (e) { /* old browser */ }
    var ok = /^http:\/\/(127\.0\.0\.1|localhost|\[::1\]):\d{2,5}$/;
    try {
      if (asked && ok.test(asked)) sessionStorage.setItem(API_KEY, asked);
      var kept = sessionStorage.getItem(API_KEY);
      if (kept && ok.test(kept)) return kept;
    } catch (e) { /* storage refused */ }
    return SERVER;
  }

  function create() {
    var base = server();

    function call(method, path, body, anonymous) {
      var init = { method: method, mode: 'cors', credentials: anonymous ? 'omit' : 'include', cache: 'no-store', headers: {} };
      if (body !== undefined) {
        init.headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(body);
      }
      return fetch(base + path, init).then(function (res) {
        if (res.status === 204) return null;
        return res.json().then(null, function () { return null; }).then(function (data) {
          if (res.ok && data) return data;
          throw new ApiError(res.status, data && data.error, res.headers.get('Retry-After'));
        });
      }, function () {
        throw new ApiError(0, 'network');
      });
    }

    function q(value) {
      return encodeURIComponent(value);
    }

    return {
      mock: false,
      server: base,
      session: function (code, verifier) { return call('POST', '/v1/portal/session', { code: code, verifier: verifier }); },
      signOut: function () { return call('DELETE', '/v1/portal/session'); },
      // What the account area draws: the account, its plan, its credits, its
      // computers, what is on sale, and whether an old key can still be
      // typed (`can_claim_key`). Every route below is the session's account's:
      // none takes an id of a plan.
      account: function () { return call('GET', '/v1/portal/account'); },
      history: function (before, limit) {
        var path = '/v1/portal/credits/history?limit=' + (limit || 30);
        if (before) path += '&before=' + q(before);
        return call('GET', path);
      },
      setPayg: function (body) { return call('PUT', '/v1/portal/payg', body); },
      renameComputer: function (id, name) { return call('PATCH', '/v1/portal/computers/' + q(id), { name: name }); },
      signOutComputer: function (id) { return call('DELETE', '/v1/portal/computers/' + q(id)); },
      // A sign-in without a browser (`hangar-ai account sign-in`): the
      // computer that asks with this code, then « Connect ». Both answer
      // `400 invalid_code` for a code that is unknown, expired or used.
      asking: function (code) { return call('GET', '/v1/portal/computers/connect?code=' + q(code)); },
      connect: function (code) { return call('POST', '/v1/portal/computers/connect', { code: code }); },
      // The phones of the account: one signed out, cut at once; and the code
      // the iPhone app exchanges for its place there (`challenge`: its own).
      signOutPhone: function (id) { return call('DELETE', '/v1/portal/phones/' + q(id)); },
      phoneCode: function (challenge) { return call('POST', '/v1/portal/phones/code', { challenge: challenge }); },
      // An old HANGAR- key typed once more: `400 invalid_key`, `409
      // claimed_elsewhere`; the answer is the account, as `account()` says it.
      claimKey: function (key) { return call('POST', '/v1/portal/claim', { key: key }); },
      // The checkout is the signed-in account's: `401 unauthorized` otherwise.
      checkout: function (body) { return call('POST', '/v1/billing/checkout', withReferral(body)); },
      billingPortal: function () { return call('POST', '/v1/billing/portal', {}); },

      // The referral program (portal.md, "The referral program").
      referral: function () { return call('GET', '/v1/referral'); },
      setReferralCode: function (code) { return call('PUT', '/v1/referral/code', { code: code }); },
      setPayoutProfile: function (body) { return call('PUT', '/v1/referral/payout-profile', body); },
      statements: function () { return call('GET', '/v1/referral/statements'); },
      statement: function (id) { return call('GET', '/v1/referral/statements/' + q(id)); },
      referralVisit: function (code) { return call('POST', '/v1/referral/visits', { code: code }, true); }
    };
  }

  // Every checkout of the site carries the code the visitor came with,
  // unless the caller named one.
  function withReferral(body) {
    var kept = remembered();
    if (!kept || (body && body.referral_code)) return body;
    return Object.assign({}, body, { referral_code: kept.code });
  }

  /* ── PKCE and state for the web sign-in (RFC 7636) ───────────── */

  function base64url(bytes) {
    var text = '';
    for (var i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i]);
    return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function random(n) {
    var bytes = new Uint8Array(n);
    crypto.getRandomValues(bytes);
    return base64url(bytes);
  }

  function challengeOf(verifier) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(function (hash) {
      return base64url(new Uint8Array(hash));
    });
  }

  // 32 random bytes: a 43-character verifier, and a state of 22.
  function pkce() {
    var verifier = random(32);
    return challengeOf(verifier).then(function (challenge) {
      return { state: random(16), verifier: verifier, challenge: challenge };
    });
  }

  // Where a checkout or the customer portal may send the browser: Stripe's
  // Checkout and customer portal (those exact hosts: other subdomains of
  // stripe.com serve what accounts upload), or Polar for a subscription
  // bought there before Stripe, over HTTPS, and nowhere else.
  var STRIPE_HOSTS = ['checkout.stripe.com', 'billing.stripe.com'];
  function isPaymentUrl(url) {
    try {
      var u = new URL(url);
      if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
      var host = u.hostname;
      return STRIPE_HOSTS.indexOf(host) >= 0 || host === 'polar.sh' || /\.polar\.sh$/.test(host);
    } catch (e) {
      return false;
    }
  }

  window.HangarAccount = {
    create: create,
    server: server,
    ApiError: ApiError,
    PRODUCTS: PRODUCTS,
    PRODUCT_NAMES: PRODUCT_NAMES,
    pkce: pkce,
    challengeOf: challengeOf,
    random: random,
    isPaymentUrl: isPaymentUrl,
    withReferral: withReferral,
    referral: { clean: cleanCode, remembered: remembered, remember: remember, forget: forget, days: REF_DAYS }
  };
})();
